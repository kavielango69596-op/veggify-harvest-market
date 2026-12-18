import { env } from '../config/env.js';

/*
 * Branded, table-based HTML emails (inline styles for Gmail/Outlook compatibility).
 * Every template returns { subject, html } and is built from the same layout + blocks.
 */

const C = { forest: '#0f3d2e', forestSoft: '#17523a', lime: '#a3e635', limeSoft: '#ecfccb', cream: '#f7f5ee', sand: '#ece6d6', text: '#1c2b24', muted: '#5f6f66', amber: '#fbbf24', red: '#dc2626' };
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "'Segoe UI', Helvetica, Arial, sans-serif";

const inr = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(n ?? 0);
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const link = (path) => `${env.clientUrl}${path}`;
const firstName = (name = '') => esc(name.split(' ')[0] || 'there');

const button = (label, href) => `
  <table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 8px"><tr><td style="border-radius:999px;background:${C.lime}">
    <a href="${href}" style="display:inline-block;padding:14px 30px;font:700 15px ${SANS};color:${C.forest};text-decoration:none;border-radius:999px">${label} &rarr;</a>
  </td></tr></table>`;

const callout = (html, tone = 'lime') => {
  const bg = { lime: C.limeSoft, amber: '#fef3c7', red: '#fee2e2' }[tone];
  return `<div style="margin:22px 0;padding:16px 18px;border-radius:16px;background:${bg};font:14px/1.6 ${SANS};color:${C.text}">${html}</div>`;
};

const orderTable = (order) => {
  const rows = order.items.map((i) => `
    <tr>
      <td style="padding:12px 0;border-bottom:1px solid ${C.sand};font:600 14px ${SANS};color:${C.text}">${esc(i.name)}
        <div style="font:400 12px ${SANS};color:${C.muted}">${i.quantity} ${esc(i.unit)} &times; ${inr(i.price)}</div></td>
      <td align="right" style="padding:12px 0;border-bottom:1px solid ${C.sand};font:700 14px ${SANS};color:${C.text}">${inr(i.price * i.quantity)}</td>
    </tr>`).join('');
  const line = (label, value, bold) => `<tr><td style="padding:4px 0;font:${bold ? 700 : 400} ${bold ? 16 : 14}px ${SANS};color:${bold ? C.text : C.muted}">${label}</td><td align="right" style="padding:4px 0;font:${bold ? 700 : 400} ${bold ? 16 : 14}px ${SANS};color:${C.text}">${value}</td></tr>`;
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0;padding:6px 20px 14px;background:${C.cream};border-radius:18px">
      <tr><td colspan="2" style="padding:14px 0 4px;font:700 11px ${SANS};letter-spacing:1.5px;text-transform:uppercase;color:${C.forestSoft}">Order #${esc(order.orderNumber)}</td></tr>
      ${rows}
      <tr><td colspan="2" style="height:10px"></td></tr>
      ${line('Subtotal', inr(order.subtotal))}
      ${order.discount > 0 ? line('Farm discount', `&minus;${inr(order.discount)}`) : ''}
      ${line('Delivery', 'Free')}
      ${line('Total', inr(order.total), true)}
    </table>`;
};

const addressBlock = (a) => `
  <p style="margin:0 0 4px;font:700 11px ${SANS};letter-spacing:1.5px;text-transform:uppercase;color:${C.forestSoft}">Delivering to</p>
  <p style="margin:0;font:14px/1.6 ${SANS};color:${C.text}">${esc(a.fullName)} &middot; ${esc(a.phone)}<br>${esc(a.line1)}${a.line2 ? `, ${esc(a.line2)}` : ''}<br>${esc(a.city)}, ${esc(a.state)} &ndash; ${esc(a.pincode)}</p>`;

function layout({ preheader, emoji, title, intro, body = '', footerNote = 'You received this email because you have an account on Veggify.' }) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:${C.cream}">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.cream}"><tr><td align="center" style="padding:32px 14px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
      <tr><td style="background:${C.forest};border-radius:28px 28px 0 0;padding:28px 36px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
          <td><span style="display:inline-block;width:38px;height:38px;border-radius:12px;background:${C.lime};text-align:center;font:22px/38px ${SANS};vertical-align:middle">🌱</span>
            <span style="font:600 26px ${SERIF};color:#ffffff;vertical-align:middle;margin-left:10px">veggify<span style="color:${C.lime}">.</span></span></td>
          <td align="right" style="font:600 11px ${SANS};letter-spacing:1.5px;text-transform:uppercase;color:${C.lime}">Farm fresh &middot; Farmer direct</td>
        </tr></table>
      </td></tr>
      <tr><td style="background:#ffffff;padding:40px 36px 34px;border-radius:0 0 28px 28px">
        ${emoji ? `<div style="width:60px;height:60px;border-radius:20px;background:${C.limeSoft};text-align:center;font:30px/60px ${SANS};margin-bottom:22px">${emoji}</div>` : ''}
        <h1 style="margin:0 0 14px;font:600 28px/1.25 ${SERIF};color:${C.forest}">${title}</h1>
        <p style="margin:0;font:15px/1.7 ${SANS};color:${C.muted}">${intro}</p>
        ${body}
        <p style="margin:30px 0 0;font:14px/1.6 ${SANS};color:${C.muted}">With care,<br><strong style="color:${C.forest}">Team Veggify</strong></p>
      </td></tr>
      <tr><td align="center" style="padding:26px 20px 0;font:12px/1.7 ${SANS};color:${C.muted}">
        ${footerNote}<br>
        <a href="${link('/')}" style="color:${C.forestSoft};font-weight:700;text-decoration:none">Visit Veggify</a> &nbsp;&middot;&nbsp;
        <a href="${link('/account/support')}" style="color:${C.forestSoft};font-weight:700;text-decoration:none">Help &amp; support</a><br>
        &copy; ${new Date().getFullYear()} Veggify &mdash; connecting farmers directly with families.
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;
}

export const templates = {
  welcome: (user) => ({
    subject: user.role === 'farmer' ? 'Welcome to Veggify — let’s get your farm online 🌾' : 'Welcome to Veggify 🌱 Fresh food, straight from farmers',
    html: layout({
      preheader: 'Your Veggify account is ready.',
      emoji: user.role === 'farmer' ? '🚜' : '🥕',
      title: `Welcome to Veggify, ${firstName(user.name)}!`,
      intro: user.role === 'farmer'
        ? 'You’ve joined a marketplace where farmers set their own prices and sell directly to families — no middlemen.'
        : 'You can now buy fresh produce directly from verified local farmers — fairer prices for them, fresher food for you.',
      body: user.role === 'farmer'
        ? callout('<strong>Next step:</strong> add your farm details so our team can verify your farm. Once verified, you can list products and start receiving orders.')
          + button('Complete farm profile', link('/farmer/profile'))
        : button('Start shopping', link('/products')),
    }),
  }),

  passwordReset: (user, url) => ({
    subject: 'Reset your Veggify password',
    html: layout({
      preheader: 'Use this link to set a new password. It expires in 30 minutes.',
      emoji: '🔐',
      title: 'Reset your password',
      intro: `Hi ${firstName(user.name)}, we received a request to reset the password for your Veggify account.`,
      body: button('Set a new password', url)
        + callout('This link expires in <strong>30 minutes</strong>. If you didn’t request a reset, you can safely ignore this email — your password won’t change.', 'amber'),
      footerNote: 'For your security, never share this link with anyone.',
    }),
  }),

  orderPlaced: (customer, order) => ({
    subject: `Order confirmed #${order.orderNumber} 🌱`,
    html: layout({
      preheader: `We’ve sent your order to ${order.farmer.farm?.farmName ?? 'the farm'}.`,
      emoji: '🧺',
      title: 'Thank you — your order is confirmed!',
      intro: `Hi ${firstName(customer.name)}, your order from <strong>${esc(order.farmer.farm?.farmName)}</strong> has been placed${order.paymentStatus === 'paid' ? ' and your payment was received' : ' (Cash on Delivery)'}. The farmer has been notified.`,
      body: orderTable(order) + addressBlock(order.address) + button('Track your order', link(`/account/orders/${order._id}`)),
    }),
  }),

  newOrder: (farmer, order) => ({
    subject: `New order #${order.orderNumber} — ${inr(order.total)}`,
    html: layout({
      preheader: 'A customer just ordered from your farm. Accept it to get started.',
      emoji: '🔔',
      title: 'You have a new order!',
      intro: `Hi ${firstName(farmer.name)}, <strong>${esc(order.customer.name)}</strong> just placed an order with your farm. Please accept or reject it as soon as possible.`,
      body: orderTable(order) + addressBlock(order.address) + button('Review order', link(`/farmer/orders/${order._id}`)),
      footerNote: 'You received this email because you sell on Veggify.',
    }),
  }),

  /** Sent to the customer on any cancellation, and to the farmer when the customer cancels. */
  orderCancelled: (recipient, order, { forFarmer = false } = {}) => ({
    subject: `Order #${order.orderNumber} was cancelled`,
    html: layout({
      preheader: forFarmer ? `${order.customer.name} cancelled order #${order.orderNumber}.` : `Your order #${order.orderNumber} has been cancelled.`,
      emoji: '🛑',
      title: forFarmer ? 'An order was cancelled' : 'Your order was cancelled',
      intro: forFarmer
        ? `Hi ${firstName(recipient.name)}, <strong>${esc(order.customer.name)}</strong> cancelled order #${esc(order.orderNumber)}. The stock has been returned to your listings.`
        : `Hi ${firstName(recipient.name)}, your order #${esc(order.orderNumber)} from <strong>${esc(order.farmer.farm?.farmName ?? 'the farm')}</strong> has been cancelled.`,
      body: (order.cancelReason ? callout(`<strong>Reason:</strong> ${esc(order.cancelReason)}`, 'red') : '')
        + (!forFarmer && ['refund_requested', 'refunded'].includes(order.paymentStatus) ? callout('Your online payment will be refunded to the original payment method within 5–7 business days.') : '')
        + orderTable(order)
        + button('View order', link(forFarmer ? `/farmer/orders/${order._id}` : `/account/orders/${order._id}`)),
      ...(forFarmer && { footerNote: 'You received this email because you sell on Veggify.' }),
    }),
  }),

  farmerVerification: (farmer) => {
    const approved = farmer.farm.verificationStatus === 'approved';
    return {
      subject: approved ? 'Your farm is verified — start selling on Veggify! ✅' : 'Update needed for your Veggify farm verification',
      html: layout({
        preheader: approved ? 'You can now list products.' : 'Your verification request needs changes.',
        emoji: approved ? '🏅' : '📝',
        title: approved ? `${esc(farmer.farm.farmName)} is verified!` : 'We couldn’t verify your farm yet',
        intro: approved
          ? `Congratulations ${firstName(farmer.name)}! Your farm passed verification. You can now list your produce and receive orders from customers.`
          : `Hi ${firstName(farmer.name)}, our team reviewed your farm details but couldn’t approve them yet.`,
        body: (approved ? '' : callout(`<strong>Reason:</strong> ${esc(farmer.farm.rejectionReason ?? 'Details incomplete')}`, 'amber'))
          + button(approved ? 'Add your first product' : 'Update farm details', link(approved ? '/farmer/products/new' : '/farmer/profile')),
        footerNote: 'You received this email because you sell on Veggify.',
      }),
    };
  },

  /** Sent to the original address just before its personal data is erased. */
  accountDeleted: (user) => ({
    subject: 'Your Veggify account has been deleted',
    html: layout({
      preheader: 'Your account and personal details have been removed.',
      emoji: '👋',
      title: 'Sorry to see you go',
      intro: `Hi ${firstName(user.name)}, your Veggify ${user.role} account has been deleted as you requested. Your profile, contact details and saved addresses have been erased.`,
      body: callout('Order and payment records are kept without your personal details, as required for accounting. If you didn’t request this, reply to this email right away.', 'amber')
        + button('Create a new account', link('/register')),
      footerNote: 'This is a one-time confirmation. You won’t receive further emails from Veggify.',
    }),
  }),

  adminInvite: (admin, invitedBy) => ({
    subject: 'You’ve been added to the Veggify admin team',
    html: layout({
      preheader: `${invitedBy.name} gave you admin access.`,
      emoji: '🛡️',
      title: 'Welcome to the admin team',
      intro: `Hi ${firstName(admin.name)}, ${esc(invitedBy.name)} has given you admin access to Veggify. Sign in with this email address and the password they shared with you.`,
      body: callout('For your security, change that password from <strong>Profile → Password</strong> after your first sign-in.')
        + button('Open the admin panel', link('/login')),
      footerNote: 'You received this email because an administrator added you to Veggify.',
    }),
  }),

  refundUpdate: (customer, txn, approved) => ({
    subject: approved ? `Refund processed for order #${txn.order.orderNumber}` : `Refund update for order #${txn.order.orderNumber}`,
    html: layout({
      preheader: approved ? `${inr(txn.amount)} is on its way back to you.` : 'Your refund request was reviewed.',
      emoji: approved ? '💸' : 'ℹ️',
      title: approved ? 'Your refund is on its way' : 'Refund request declined',
      intro: approved
        ? `Hi ${firstName(customer.name)}, we’ve refunded <strong>${inr(txn.amount)}</strong> for order #${esc(txn.order.orderNumber)}. It usually reaches your account within 5–7 business days.`
        : `Hi ${firstName(customer.name)}, after review, the refund for order #${esc(txn.order.orderNumber)} could not be approved. Reply via Help & support if you have questions.`,
      body: button('View order', link(`/account/orders/${txn.order._id}`)),
    }),
  }),
};
