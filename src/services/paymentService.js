// Razorpay integration with a safe mock fallback if keys aren't configured.
// In test mode without keys, we generate fake order IDs so the flow can be
// demoed end-to-end without real Razorpay credentials.

let Razorpay = null;
try {
  Razorpay = require('razorpay');
} catch (e) {
  Razorpay = null;
}
const crypto = require('crypto');

const KEY_ID = process.env.RAZORPAY_KEY_ID || '';
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';

let client = null;
function getClient() {
  if (client) return client;
  if (Razorpay && KEY_ID && KEY_SECRET) {
    client = new Razorpay({ key_id: KEY_ID, key_secret: KEY_SECRET });
  }
  return client;
}

function isMock() {
  return !getClient();
}

function publicKeyId() {
  return KEY_ID || 'rzp_test_mock';
}

async function createOrder({ amountPaise, receipt }) {
  const c = getClient();
  if (c) {
    return c.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt,
      payment_capture: 1,
    });
  }
  // Mock order
  return {
    id: 'order_mock_' + crypto.randomBytes(8).toString('hex'),
    amount: amountPaise,
    currency: 'INR',
    receipt,
    status: 'created',
    mock: true,
  };
}

function verifySignature({ orderId, paymentId, signature }) {
  if (isMock()) {
    // Accept anything in mock mode
    return true;
  }
  const expected = crypto
    .createHmac('sha256', KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return expected === signature;
}

module.exports = {
  createOrder,
  verifySignature,
  publicKeyId,
  isMock,
};
