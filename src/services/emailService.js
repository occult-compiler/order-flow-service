// Email notifications. Uses nodemailer if SMTP env vars are present,
// otherwise logs to console — safe for dev/test.
const nodemailer = require('nodemailer');

let transporter = null;
function getTransporter() {
  if (transporter) return transporter;
  if (process.env.SMTP_HOST && process.env.SMTP_USER) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    });
  } else {
    transporter = {
      sendMail: async (msg) => {
        console.log('[email:stub]', msg.to, '|', msg.subject);
        return { messageId: 'stub-' + Date.now() };
      },
    };
  }
  return transporter;
}

async function sendStatusUpdate({ to, name, trackingNumber, status, note }) {
  const subject = `[SyedFreight] Shipment ${trackingNumber} — ${status.replace(/_/g, ' ')}`;
  const body = [
    `Hi ${name || 'Customer'},`,
    '',
    `Your shipment ${trackingNumber} is now: ${status.replace(/_/g, ' ').toUpperCase()}.`,
    note ? `Note: ${note}` : '',
    '',
    'Track it any time at our site.',
    '',
    '— SyedFreight',
  ]
    .filter(Boolean)
    .join('\n');
  try {
    await getTransporter().sendMail({
      from: process.env.SMTP_FROM || 'no-reply@syedfreight.com',
      to,
      subject,
      text: body,
    });
  } catch (err) {
    console.error('[email] send failed:', err.message);
  }
}

module.exports = { sendStatusUpdate };
