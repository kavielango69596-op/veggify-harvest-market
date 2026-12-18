import { SignJWT, jwtVerify } from 'jose';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/helpers.js';

const secret = new TextEncoder().encode(env.jwtSecret);

/** Session token (HS256). `v` is the user's tokenVersion — bumping it signs out every existing session. */
export const signToken = (user) =>
  new SignJWT({ id: String(user._id), role: user.role, v: user.tokenVersion ?? 0 })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(env.jwtExpiresIn)
    .sign(secret);

/** Requires a valid JWT and an active account; attaches req.user. */
export async function protect(req, _res, next) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new ApiError(401, 'Please sign in to continue');
  let payload;
  try { ({ payload } = await jwtVerify(token, secret, { algorithms: ['HS256'] })); } catch { throw new ApiError(401, 'Your session has expired. Please sign in again.'); }
  const user = await User.findById(payload.id);
  if (!user || (payload.v ?? 0) !== (user.tokenVersion ?? 0)) throw new ApiError(401, 'Your session has expired. Please sign in again.');
  if (!user.isActive) throw new ApiError(403, 'Your account has been deactivated. Contact support.');
  req.user = user;
  next();
}

export const authorize = (...roles) => (req, _res, next) => {
  if (!roles.includes(req.user.role)) throw new ApiError(403, 'You do not have permission to do this');
  next();
};

/** Admin with access to at least one of the given panel sections (checked live, so changes apply immediately). */
export const requirePermission = (...permissions) => (req, _res, next) => {
  if (!permissions.some((p) => req.user.can(p))) throw new ApiError(403, 'Your admin role does not include access to this section');
  next();
};

export const requireSuperAdmin = (req, _res, next) => {
  if (!req.user.isSuperAdmin) throw new ApiError(403, 'Only the super admin can manage the admin team');
  next();
};
