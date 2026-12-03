// utils/sendEmail.js
const nodemailer = require('nodemailer');

let cachedTransporter = null;

const getTransporter = () => {
  if (cachedTransporter) return cachedTransporter;

  cachedTransporter = nodemailer.createTransport({
    service: 'gmail', // Gmail App Password flow — service preset handles host/port/TLS
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_APP_PASSWORD,
    },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 8000,
  });

  return cachedTransporter;
};

const buildHtml = (otp) => `
  <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;background:#FAFAF9;padding:40px 20px;">
    <div style="max-width:440px;margin:0 auto;background:#FFFFFF;border-radius:16px;padding:32px;border:1px solid #F5F5F4;text-align:center;">
      <div style="width:48px;height:48px;background:linear-gradient(135deg,#B45309 0%,#7C2D12 100%);border-radius:12px;margin:0 auto 20px auto;"></div>
      <h1 style="font-size:22px;color:#111827;margin:0 0 8px 0;">African Collection</h1>
      <p style="color:#6B7280;font-size:15px;margin:0 0 28px 0;">Use the code below to verify your sign-in.</p>
      <div style="font-size:34px;font-weight:700;letter-spacing:8px;color:#7C2D12;background:#FEF3C7;padding:16px;border-radius:12px;margin:0 0 24px 0;">${otp}</div>
      <p style="color:#9CA3AF;font-size:13px;margin:0;">This code expires in 10 minutes.<br/>If you did not request this, you can ignore this email.</p>
    </div>
  </div>
`;

/**
 * Sends an OTP email.
 * NEVER throws — a failed send must not crash the auth flow.
 * In development the OTP is printed to the terminal as a fallback.
 * Returns { sent: boolean, error?: string }.
 */
const sendOTPEmail = async (to, otp) => {
  // Always log in non-production so devs can see the code even if SMTP fails
  if (process.env.NODE_ENV !== 'production') {
    console.log(`\n[OTP] ${to} → ${otp}\n`);
  }

  if (process.env.NODE_ENV === 'test') return { sent: false };

  if (!process.env.EMAIL_USER || !process.env.EMAIL_APP_PASSWORD) {
    console.warn('[Email] EMAIL_USER / EMAIL_APP_PASSWORD not set — skipping send.');
    return { sent: false, error: 'Email credentials not configured' };
  }

  try {
    await getTransporter().sendMail({
      from:
        process.env.EMAIL_FROM ||
        `"African Collection" <${process.env.EMAIL_USER}>`,
      to,
      subject: 'Your African Collection verification code',
      html: buildHtml(otp),
    });
    return { sent: true };
  } catch (error) {
    console.error('[Email] Failed to send OTP:', error.code || error.message);
    return { sent: false, error: error.code || error.message };
  }
};

module.exports = sendOTPEmail;