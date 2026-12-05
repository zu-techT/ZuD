const nodemailer = require('nodemailer');
const Settings = require('../models/Settings');

const sendEmail = async (options) => {
  let settings = options.customSettings || null;
  if (!settings) {
    try {
      settings = await Settings.findOne();
    } catch (err) {}
  }

  const isSendmail = settings?.emailDriver === 'sendmail';

  let transporter;
  if (isSendmail) {
    transporter = nodemailer.createTransport({
      sendmail: true,
      newline: 'unix',
      path: '/usr/sbin/sendmail',
    });
  } else {
    const smtpPort = Number(settings?.smtpPort) || 587;
    const hasAuth = !!(settings?.smtpUser || process.env.SMTP_EMAIL);

    transporter = nodemailer.createTransport({
      host: settings?.smtpHost || process.env.SMTP_HOST || 'smtp.mailtrap.io',
      port: smtpPort,
      secure: smtpPort === 465,
      auth: hasAuth
        ? {
            user: settings?.smtpUser || process.env.SMTP_EMAIL,
            pass: settings?.smtpPass || process.env.SMTP_PASSWORD,
          }
        : undefined,
    });
  }

  const fromName = settings?.smtpFromName || process.env.FROM_NAME || 'Dramora VIP Streaming';
  const fromEmail = settings?.smtpFromEmail || process.env.FROM_EMAIL || 'no-reply@dramora.stream';

  const message = {
    from: `"${fromName}" <${fromEmail}>`,
    to: options.email,
    subject: options.subject,
    text: options.message,
    html: options.html,
  };

  const info = await transporter.sendMail(message);

  console.log('Message sent: %s', info.messageId);
  return info;
};

module.exports = sendEmail;
