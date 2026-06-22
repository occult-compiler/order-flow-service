const express = require('express');
const router = express.Router();
const { query, tx } = require('../../config/db');
const { requireAuth } = require('../middleware/auth');
const { haversineKm, generateTrackingNumber } = require('../utils/geo');
const { quotePaise } = require('../utils/pricing');
const { createOrder, verifySignature, publicKeyId, isMock } = require('../services/paymentService');
const { sendStatusUpdate } = require('../services/emailService');

function formatPkr(paisa) {
  return (paisa / 100).toLocaleString('en-PK', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  });
}

// Public quote endpoint — no auth required.
router.post('/quote', (req, res) => {
  const { pickupLat, pickupLng, dropLat, dropLng, weightKg } = req.body || {};
  const plat = parseFloat(pickupLat);
  const plng = parseFloat(pickupLng);
  const dlat = parseFloat(dropLat);
  const dlng = parseFloat(dropLng);
  const wkg = parseFloat(weightKg);
  if ([plat, plng, dlat, dlng, wkg].some((v) => isNaN(v))) {
    return res.status(400).json({ error: 'invalid_input' });
  }
  const distanceKm = haversineKm(plat, plng, dlat, dlng);
  const pricePaise = quotePaise({ distanceKm, weightKg: wkg });
  res.json({
    distanceKm: Number(distanceKm.toFixed(2)),
    weightKg: wkg,
    pricePaise,
    priceFormatted: formatPkr(pricePaise),
    currency: 'PKR',
  });
});

// Public tracking — anyone with a tracking number.
router.get('/track/:tracking', async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT s.id, s.tracking_number, s.pickup_address, s.pickup_lat, s.pickup_lng,
              s.drop_address, s.drop_lat, s.drop_lng,
              s.consignee_name, s.consignee_phone,
              s.current_lat, s.current_lng,
              s.weight_kg, s.distance_km, s.status, s.created_at, s.updated_at,
              u.name AS merchant_name, u.business_name AS merchant_business
         FROM shipments s
         JOIN users u ON u.id = s.customer_id
        WHERE s.tracking_number = ? LIMIT 1`,
      [req.params.tracking]
    );
    if (!rows.length) return res.status(404).json({ error: 'not_found' });
    const shipment = rows[0];
    const checkpoints = await query(
      `SELECT id, status, location_name, lat, lng, note, created_at
         FROM shipment_checkpoints
        WHERE shipment_id = ?
        ORDER BY created_at ASC`,
      [shipment.id]
    );
    res.json({ shipment, checkpoints });
  } catch (e) {
    next(e);
  }
});

// All endpoints below require auth.
router.use(requireAuth);

// List my shipments (merchant)
router.get('/mine', async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT id, tracking_number, pickup_address, drop_address,
              consignee_name, weight_kg,
              distance_km, price_paise, status, created_at
         FROM shipments
        WHERE customer_id = ?
        ORDER BY created_at DESC`,
      [req.user.id]
    );
    res.json({ shipments: rows });
  } catch (e) {
    next(e);
  }
});

// Get one of my shipments (or any if admin) + checkpoints + payment
router.get('/:id', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const rows = await query(
      `SELECT s.*, u.name AS customer_name, u.business_name AS customer_business,
              u.email AS customer_email, u.phone AS customer_phone
         FROM shipments s
         JOIN users u ON u.id = s.customer_id
        WHERE s.id = ? LIMIT 1`,
      [id]
    );
    if (!rows.length) return res.status(404).json({ error: 'not_found' });
    const shipment = rows[0];
    if (req.user.role !== 'admin' && shipment.customer_id !== req.user.id) {
      return res.status(403).json({ error: 'forbidden' });
    }
    const checkpoints = await query(
      `SELECT c.id, c.status, c.location_name, c.lat, c.lng, c.note, c.created_at, u.name AS created_by_name
         FROM shipment_checkpoints c
         LEFT JOIN users u ON u.id = c.created_by
        WHERE c.shipment_id = ?
        ORDER BY c.created_at ASC`,
      [id]
    );
    const payments = await query(
      `SELECT id, razorpay_order_id, razorpay_payment_id, amount_paise, status, created_at, paid_at
         FROM payments WHERE shipment_id = ? ORDER BY created_at DESC`,
      [id]
    );
    res.json({ shipment, checkpoints, payments });
  } catch (e) {
    next(e);
  }
});

// Create a new shipment (merchant books freight)
router.post('/', async (req, res, next) => {
  try {
    const {
      pickupAddress,
      pickupLat,
      pickupLng,
      dropAddress,
      dropLat,
      dropLng,
      weightKg,
      packageDescription,
      consigneeName,
      consigneePhone,
      consigneeEmail,
    } = req.body || {};

    const plat = parseFloat(pickupLat);
    const plng = parseFloat(pickupLng);
    const dlat = parseFloat(dropLat);
    const dlng = parseFloat(dropLng);
    const wkg = parseFloat(weightKg);

    if (
      !pickupAddress ||
      !dropAddress ||
      !consigneeName ||
      [plat, plng, dlat, dlng, wkg].some((v) => isNaN(v)) ||
      wkg <= 0
    ) {
      return res.status(400).json({ error: 'invalid_input', message: 'Pickup, drop, consignee name and weight are required.' });
    }

    const distanceKm = Number(haversineKm(plat, plng, dlat, dlng).toFixed(2));
    const pricePaise = quotePaise({ distanceKm, weightKg: wkg });
    const trackingNumber = generateTrackingNumber();

    const shipmentId = await tx(async (conn) => {
      const [result] = await conn.execute(
        `INSERT INTO shipments
         (tracking_number, customer_id, pickup_address, pickup_lat, pickup_lng,
          drop_address, drop_lat, drop_lng,
          consignee_name, consignee_phone, consignee_email,
          weight_kg, distance_km, price_paise,
          package_description, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_payment')`,
        [
          trackingNumber,
          req.user.id,
          pickupAddress,
          plat,
          plng,
          dropAddress,
          dlat,
          dlng,
          consigneeName,
          consigneePhone || null,
          consigneeEmail || null,
          wkg,
          distanceKm,
          pricePaise,
          packageDescription || null,
        ]
      );
      const sid = result.insertId;
      await conn.execute(
        `INSERT INTO shipment_checkpoints (shipment_id, status, location_name, lat, lng, note, created_by)
         VALUES (?, 'pending_payment', ?, ?, ?, 'Shipment booked — awaiting freight payment', ?)`,
        [sid, pickupAddress, plat, plng, req.user.id]
      );
      return sid;
    });

    res.json({ id: shipmentId, trackingNumber, pricePaise, distanceKm });
  } catch (e) {
    next(e);
  }
});

// Create a payment order (merchant pays SyedFreight for freight service)
router.post('/:id/pay', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const rows = await query('SELECT * FROM shipments WHERE id = ? LIMIT 1', [id]);
    const shipment = rows[0];
    if (!shipment) return res.status(404).json({ error: 'not_found' });
    if (shipment.customer_id !== req.user.id) return res.status(403).json({ error: 'forbidden' });
    if (shipment.status !== 'pending_payment') {
      return res.status(400).json({ error: 'already_paid' });
    }

    const order = await createOrder({
      amountPaise: shipment.price_paise,
      receipt: shipment.tracking_number,
    });

    await query(
      `INSERT INTO payments (shipment_id, razorpay_order_id, amount_paise, status)
       VALUES (?, ?, ?, 'created')`,
      [shipment.id, order.id, shipment.price_paise]
    );

    res.json({
      orderId: order.id,
      amountPaise: shipment.price_paise,
      currency: 'PKR',
      keyId: publicKeyId(),
      mock: isMock(),
      customerName: req.user.name,
      customerEmail: req.user.email,
      customerPhone: req.user.phone,
      trackingNumber: shipment.tracking_number,
    });
  } catch (e) {
    next(e);
  }
});

// Verify payment (merchant has paid freight charges)
router.post('/:id/verify', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body || {};
    if (!razorpayOrderId || !razorpayPaymentId) {
      return res.status(400).json({ error: 'missing_fields' });
    }
    const ok = verifySignature({
      orderId: razorpayOrderId,
      paymentId: razorpayPaymentId,
      signature: razorpaySignature,
    });
    if (!ok) return res.status(400).json({ error: 'invalid_signature' });

    const rows = await query('SELECT * FROM shipments WHERE id = ? LIMIT 1', [id]);
    const shipment = rows[0];
    if (!shipment) return res.status(404).json({ error: 'not_found' });
    if (shipment.customer_id !== req.user.id) return res.status(403).json({ error: 'forbidden' });

    await tx(async (conn) => {
      await conn.execute(
        `UPDATE payments
            SET razorpay_payment_id = ?, razorpay_signature = ?, status = 'paid', paid_at = NOW()
          WHERE shipment_id = ? AND razorpay_order_id = ?`,
        [razorpayPaymentId, razorpaySignature || null, shipment.id, razorpayOrderId]
      );
      await conn.execute(
        `UPDATE shipments SET status = 'paid' WHERE id = ?`,
        [shipment.id]
      );
      await conn.execute(
        `INSERT INTO shipment_checkpoints (shipment_id, status, location_name, lat, lng, note, created_by)
         VALUES (?, 'paid', ?, ?, ?, 'Freight charges received — pickup will be scheduled', ?)`,
        [shipment.id, shipment.pickup_address, shipment.pickup_lat, shipment.pickup_lng, req.user.id]
      );
    });

    // Notify merchant
    sendStatusUpdate({
      to: req.user.email,
      name: req.user.name,
      trackingNumber: shipment.tracking_number,
      status: 'paid',
      note: 'Payment confirmed. We will pick up your inventory shortly.',
    });

    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
