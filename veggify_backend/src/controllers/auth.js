import crypto from 'node:crypto';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { env } from '../config/env.js';
import { signToken } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { canReceiveMail, sendEmail } from '../services/email.js';
import { templates } from '../services/emailTemplates.js';
import { importImage } from '../services/storage.js';
import { ApiError } from '../utils/helpers.js';

const GOOGLE_JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

const hashToken = (t) => crypto.createHash('sha256').update(t).digest('hex');
const send = async (res, user, status = 200) => res.status(status).json({ token: await signToken(user), user });
const SECRET_FIELDS = '+password +loginAttempts +lockUntil';

async function createUser(data) {
  const user = await User.create({ ...data, farm: data.role === 'farmer' ? {} : undefined });
  void sendEmail(user, templates.welcome(user));
  return user;
}

/** Customers and farmers must use their own sign-in tab; admins may sign in from either. */
function assertRole(user, role) {
  if (!user.isActive) throw new ApiError(403, 'Your account has been deactivated. Contact support.');
  if (user.role !== 'admin' && user.role !== role) {
    throw new ApiError(403, `This email is registered as a ${user.role}. Please sign in on the ${user.role === 'farmer' ? 'Farmer' : 'Customer'} tab.`);
  }
}

export async function register(req, res) {
  if (await User.exists({ email: req.body.email })) throw new ApiError(409, 'An account with this email already exists. Please sign in.');
  if (!(await canReceiveMail(req.body.email))) throw new ApiError(400, 'This email address can’t receive mail. Please check it and try again.');
  await send(res, await createUser(req.body), 201);
}

export async function login(req, res) {
  const { email, password, role } = req.body;
  const user = await User.findOne({ email }).select(SECRET_FIELDS);
  if (user?.lockUntil > new Date()) {
    const mins = Math.ceil((user.lockUntil - Date.now()) / 60000);
    throw new ApiError(423, `Too many failed attempts. Try again in ${mins} minute${mins > 1 ? 's' : ''} or reset your password.`);
  }
  if (user && !user.password && user.firebaseUid) throw new ApiError(400, 'This account uses Google sign-in. Continue with Google instead.');

  if (!user || !(await user.matchPassword(password))) {
    if (user) {
      user.loginAttempts += 1;
      if (user.loginAttempts >= MAX_ATTEMPTS) { user.lockUntil = new Date(Date.now() + LOCK_MINUTES * 60000); user.loginAttempts = 0; }
      await user.save();
    }
    throw new ApiError(401, 'Invalid email or password');
  }
  assertRole(user, role);
  if (user.loginAttempts || user.lockUntil) { user.loginAttempts = 0; user.lockUntil = undefined; await user.save(); }
  await send(res, user);
}

/**
 * Google sign-in via a Firebase ID token.
 * mode=login: the account must already exist (and match the chosen role).
 * mode=register: creates a new account with the chosen role; fails if the email is taken.
 */
export async function googleAuth(req, res) {
  if (!env.firebaseProjectId) throw new ApiError(503, 'Google sign-in is not configured');
  const { idToken, role, mode } = req.body;
  let payload;
  try {
    ({ payload } = await jwtVerify(idToken, GOOGLE_JWKS, {
      issuer: `https://securetoken.google.com/${env.firebaseProjectId}`,
      audience: env.firebaseProjectId,
    }));
  } catch {
    throw new ApiError(401, 'Google sign-in failed. Please try again.');
  }
  if (!payload.email || !payload.email_verified) throw new ApiError(400, 'Your Google account email is not verified');

  const email = payload.email.toLowerCase();
  const user = await User.findOne({ email });

  if (mode === 'register') {
    if (user) throw new ApiError(409, 'An account with this Google email already exists. Please sign in instead.');
    return send(res, await createUser({ name: payload.name || email.split('@')[0], email, avatar: await importImage(payload.picture, 'avatars'), firebaseUid: payload.sub, role }), 201);
  }

  if (!user) throw new ApiError(404, 'No Veggify account found for this Google email. Please sign up first.');
  assertRole(user, role);
  if (!user.firebaseUid) { user.firebaseUid = payload.sub; user.avatar ??= await importImage(payload.picture, 'avatars'); await user.save(); }
  await send(res, user);
}

export const me = (req, res) => res.json(req.user);

export async function forgotPassword(req, res) {
  const user = await User.findOne({ email: req.body.email, isActive: true });
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = hashToken(token);
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();
    void sendEmail(user, templates.passwordReset(user, `${env.clientUrl}/reset-password/${token}`));
  }
  res.json({ message: 'If an account exists for this email, a reset link has been sent.' });
}

/** Resetting signs the user out everywhere and clears any lockout. */
export async function resetPassword(req, res) {
  const user = await User.findOne({ resetPasswordToken: hashToken(req.params.token), resetPasswordExpires: { $gt: new Date() } });
  if (!user) throw new ApiError(400, 'This reset link is invalid or has expired');
  Object.assign(user, { password: req.body.password, resetPasswordToken: undefined, resetPasswordExpires: undefined, loginAttempts: 0, lockUntil: undefined });
  user.tokenVersion += 1;
  await user.save();
  res.json({ message: 'Password updated. You can now sign in.' });
}

/** Loads the signed-in user and checks their current password (shared by verify + change). */
async function withCurrentPassword(req) {
  const user = await User.findById(req.user._id).select('+password');
  if (user.password && !(await user.matchPassword(req.body.currentPassword ?? ''))) throw new ApiError(400, 'Current password is incorrect');
  return user;
}

export async function verifyPassword(req, res) {
  await withCurrentPassword(req);
  res.status(204).end();
}

/** Changing the password signs out other sessions; the current one receives a fresh token. */
export async function changePassword(req, res) {
  const user = await withCurrentPassword(req);
  const hadPassword = user.hasPassword;
  if (hadPassword && await user.matchPassword(req.body.newPassword)) throw new ApiError(400, 'New password must be different from the current one');
  user.password = req.body.newPassword;
  user.tokenVersion += 1;
  await user.save();
  res.json({ message: hadPassword ? 'Password changed successfully' : 'Password set successfully', token: await signToken(user), user });
}
