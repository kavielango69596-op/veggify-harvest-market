import { Notification } from '../models/Order.js';
import { User } from '../models/User.js';
import { sendEmail } from './email.js';

/**
 * Creates an in-app notification and (optionally) sends the matching email.
 * `user` must be a document/object with _id (and email/name when emailing).
 */
export async function notify(user, { title, message, type = 'system', link }, email) {
  await Notification.create({ user: user._id, title, message, type, link });
  if (email) void sendEmail(user, email);
}

/** Notifies every active admin who can act on it (super admin + sub-admins holding `permission`). */
export async function notifyAdmins(payload, permission) {
  const admins = await User.find({ role: 'admin', isActive: true, $or: [{ isSuperAdmin: true }, { permissions: permission }] }).select('_id');
  await Notification.insertMany(admins.map((a) => ({ user: a._id, type: 'system', ...payload })));
}
