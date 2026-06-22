const express = require('express');
const router = express.Router();
const { query, tx } = require('../../config/db');
const { requireAdmin } = require('../middleware/auth');
const { sendStatusUpdate } = require('../services/emailService');
const { interpolate } = require('../utils/geo');

router.use(requireAdmin);

const ALLOWED_STATUSES = [
  'pending_payment',
  'paid',
  'picked_up',
  'in_transit',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

// Allowed forward transitions (admin-only workflow).
const TRANSITIONS = {
  pending_payment: ['cancelled'],
  paid: ['picked_up', 'cancelled'],
  picked_up: ['in_transit', 'cancelled'],
  in_transit: ['out_for_delivery', 'cancelled'],
  out_for_delivery: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

// Dashboard stats
router.get('/stats', async (_req, res, next) => {
  try {
    const [counts] = await Promise.all([
      query(`SELECT status, COUNT(*) AS c FROM shipments GROUP BY status`),
    ]);
    const totals = await query(
      `SELECT COUNT(*) AS shipments, COALESCE(SUM(price_paise),0) AS revenue_paise
         FROM shipments WHERE status NOT IN ('pending_payment','cancelled')`
    );
    res.json({ counts, totals: totals[0] });
  } catch (e) {
    next(e);
  }
});

// List all shipments
router.get('/shipments', async (req, res, next) => {
  try {
    const status = req.query.status;
    const params = [];
    let where = '';
    if (status && ALLOWED_STATUSES.includes(status)) {
      where = 'WHERE s.status = ?';
      params.push(status);
    }
    const rows = await query(
      `SELECT s.id, s.tracking_number, s.status, s.pickup_address, s.drop_address,
              s.consignee_name, s.consignee_phone,
              s.weight_kg, s.distance_km, s.price_paise, s.created_at,
              u.name AS customer_name, u.email AS customer_email,
              u.business_name AS merchant_business
         FROM shipments s
         JOIN users u ON u.id = s.customer_id
         ${where}
        ORDER BY s.created_at DESC
        LIMIT 200`,
      params
    );
    res.json({ shipments: rows });
  } catch (e) {
    next(e);
  }
});

// Advance shipment status + add checkpoint
router.post('/shipments/:id/advance', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { newStatus, locationName, lat, lng, note } = req.body || {};
    if (!ALLOWED_STATUSES.includes(newStatus)) {
      return res.status(400).json({ error: 'invalid_status' });
    }
    const rows = await query(
      `SELECT s.*, u.email AS customer_email, u.name AS customer_name
         FROM shipments s JOIN users u ON u.id = s.customer_id
        WHERE s.id = ? LIMIT 1`,
      [id]
    );
    const shipment = rows[0];
    if (!shipment) return res.status(404).json({ error: 'not_found' });

    const allowed = TRANSITIONS[shipment.status] || [];
    if (!allowed.includes(newStatus)) {
      return res.status(400).json({
        error: 'illegal_transition',
        message: `Cannot move from ${shipment.status} to ${newStatus}`,
        allowed,
      });
    }

    // Where is the package now?
    let newLat = shipment.current_lat;
    let newLng = shipment.current_lng;
    const hasCoords = lat !== undefined && lat !== '' && lng !== undefined && lng !== '';
    if (hasCoords) {
      newLat = parseFloat(lat);
      newLng = parseFloat(lng);
    } else {
      // Estimate based on status progress.
      const progress = {
        paid: 0,
        picked_up: 0.05,
        in_transit: 0.5,
        out_for_delivery: 0.9,
        delivered: 1,
        cancelled: null,
      }[newStatus];
      if (progress !== null && progress !== undefined) {
        const p = interpolate(
          parseFloat(shipment.pickup_lat),
          parseFloat(shipment.pickup_lng),
          parseFloat(shipment.drop_lat),
          parseFloat(shipment.drop_lng),
          progress
        );
        newLat = p.lat;
        newLng = p.lng;
      }
    }

    await tx(async (conn) => {
      await conn.execute(
        `UPDATE shipments SET status = ?, current_lat = ?, current_lng = ? WHERE id = ?`,
        [newStatus, newLat, newLng, id]
      );
      await conn.execute(
        `INSERT INTO shipment_checkpoints (shipment_id, status, location_name, lat, lng, note, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          newStatus,
          locationName || null,
          newLat,
          newLng,
          note || null,
          req.user.id,
        ]
      );
    });

    // Email notification
    sendStatusUpdate({
      to: shipment.customer_email,
      name: shipment.customer_name,
      trackingNumber: shipment.tracking_number,
      status: newStatus,
      note: note || locationName,
    });

    res.json({ ok: true, status: newStatus, lat: newLat, lng: newLng });
  } catch (e) {
    next(e);
  }
});

// Add a checkpoint without changing status (e.g. "Arrived at hub Mumbai")
router.post('/shipments/:id/checkpoint', async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { locationName, lat, lng, note } = req.body || {};
    const rows = await query('SELECT * FROM shipments WHERE id = ? LIMIT 1', [id]);
    const shipment = rows[0];
    if (!shipment) return res.status(404).json({ error: 'not_found' });

    const useLat = lat !== undefined && lat !== '' ? parseFloat(lat) : shipment.current_lat;
    const useLng = lng !== undefined && lng !== '' ? parseFloat(lng) : shipment.current_lng;

    await query(
      `INSERT INTO shipment_checkpoints (shipment_id, status, location_name, lat, lng, note, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, shipment.status, locationName || null, useLat, useLng, note || null, req.user.id]
    );

    if (useLat !== null && useLng !== null) {
      await query('UPDATE shipments SET current_lat = ?, current_lng = ? WHERE id = ?', [
        useLat,
        useLng,
        id,
      ]);
    }

    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
