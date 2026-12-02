const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

async function sendMail({ to, subject, html }) {
  try {
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.warn('⚠️  SMTP credentials not configured — skipping actual email send. Would have sent:', { to, subject });
      return { skipped: true };
    }
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || '"Internship Tracker" <no-reply@internshiptracker.edu>',
      to,
      subject,
      html
    });
    return info;
  } catch (err) {
    console.error('Email send failed:', err.message);
    // Do not throw — email failures should not break the main request flow
    return { error: err.message };
  }
}

const wrapper = (title, bodyHtml) => `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background:#0f172a; padding: 32px; border-radius: 12px;">
    <h2 style="color:#38bdf8; margin-bottom: 8px;">${title}</h2>
    <div style="color:#e2e8f0; line-height:1.6; font-size: 15px;">${bodyHtml}</div>
    <hr style="border-color:#1e293b; margin: 24px 0;"/>
    <p style="color:#64748b; font-size:12px;">Internship Tracker &mdash; Automated Notification. Please do not reply to this email.</p>
  </div>
`;

exports.sendOtpEmail = (to, name, otp) =>
  sendMail({
    to,
    subject: 'Your OTP for Password Reset - Internship Tracker',
    html: wrapper('Password Reset OTP', `
      <p>Hi ${name},</p>
      <p>Your One-Time Password (OTP) to reset your account password is:</p>
      <p style="font-size:28px; font-weight:bold; letter-spacing:4px; color:#38bdf8;">${otp}</p>
      <p>This OTP is valid for 10 minutes. If you did not request this, please ignore this email.</p>
    `)
  });

exports.sendRegistrationEmail = (to, name) =>
  sendMail({
    to,
    subject: 'Welcome to Internship Tracker',
    html: wrapper('Registration Successful', `
      <p>Hi ${name},</p>
      <p>Your student account has been created successfully. You can now log in and start applying for internships.</p>
    `)
  });

exports.sendApprovalEmail = (to, name, companyName, roleTitle) =>
  sendMail({
    to,
    subject: 'Internship Approved',
    html: wrapper('Internship Approved 🎉', `
      <p>Hi ${name},</p>
      <p>Congratulations! Your internship application for <strong>${roleTitle}</strong> at <strong>${companyName}</strong> has been approved.</p>
    `)
  });

exports.sendRejectionEmail = (to, name, companyName, roleTitle, reason) =>
  sendMail({
    to,
    subject: 'Internship Application Update',
    html: wrapper('Internship Application Rejected', `
      <p>Hi ${name},</p>
      <p>Your internship application for <strong>${roleTitle}</strong> at <strong>${companyName}</strong> was not approved.</p>
      ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
      <p>Please contact your faculty guide for further details.</p>
    `)
  });

exports.sendCompletionEmail = (to, name, companyName) =>
  sendMail({
    to,
    subject: 'Internship Marked Complete',
    html: wrapper('Internship Completed', `
      <p>Hi ${name},</p>
      <p>Your internship at <strong>${companyName}</strong> has been marked as completed. Please ensure your final report and completion certificate are uploaded.</p>
    `)
  });

exports.sendGenericNotification = (to, name, title, message) =>
  sendMail({
    to,
    subject: title,
    html: wrapper(title, `<p>Hi ${name},</p><p>${message}</p>`)
  });
