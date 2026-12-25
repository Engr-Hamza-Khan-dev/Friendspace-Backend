import nodemailer from 'nodemailer';
import env from '../config/env.js';

let transporter = null;

function getTransporter() {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    return null;
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }
  return transporter;
}

export const emailService = {
  /**
   * Sends a transactional email via SMTP (Brevo).
   * Silently skips if SMTP_HOST / SMTP_USER / SMTP_PASS are not configured.
   * @param {{ toEmail: string, toName?: string, subject: string, htmlContent: string }} params
   */
  async sendEmail({ toEmail, toName, subject, htmlContent }) {
    const mailer = getTransporter();
    if (!mailer || !toEmail) {
      return { skipped: true };
    }

    return mailer.sendMail({
      from: env.SMTP_FROM,
      to: toName ? `"${toName}" <${toEmail}>` : toEmail,
      subject,
      html: htmlContent,
    });
  },

  async sendFriendInvitation({ toEmail, toName, fromName }) {
    const appUrl = env.CLIENT_URL || 'http://localhost:3000';
    return this.sendEmail({
      toEmail,
      toName,
      subject: `${fromName} sent you a friend request on FriendSpace`,
      htmlContent: `
        <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto; padding: 24px;">
          <h2 style="color: #16A34A;">FriendSpace Invitation</h2>
          <p>Hi ${toName || 'there'},</p>
          <p><strong>${fromName}</strong> sent you a friend request on FriendSpace.</p>
          <p style="margin: 24px 0;">
            <a href="${appUrl}/friends" style="background: #16A34A; color: #fff; padding: 10px 18px; border-radius: 8px; text-decoration: none; font-weight: 600;">
              View Friend Request
            </a>
          </p>
          <p style="color: #64748B; font-size: 12px;">If you weren't expecting this, you can safely ignore this email.</p>
        </div>
      `,
    });
  },

  async sendGroupInvitation({ toEmail, toName, fromName, groupName }) {
    const appUrl = env.CLIENT_URL || 'http://localhost:3000';
    return this.sendEmail({
      toEmail,
      toName,
      subject: `${fromName} added you to "${groupName}" on FriendSpace`,
      htmlContent: `
        <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto; padding: 24px;">
          <h2 style="color: #16A34A;">You've been added to ${groupName}</h2>
          <p>Hi ${toName || 'there'},</p>
          <p><strong>${fromName}</strong> added you to the group <strong>${groupName}</strong> on FriendSpace.</p>
          <p style="margin: 24px 0;">
            <a href="${appUrl}/groups" style="background: #16A34A; color: #fff; padding: 10px 18px; border-radius: 8px; text-decoration: none; font-weight: 600;">
              Open Group Chat
            </a>
          </p>
        </div>
      `,
    });
  },
};
