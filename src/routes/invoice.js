const express = require('express');
const router = express.Router();
const { query } = require('../../config/db');
const { requireAuth } = require('../middleware/auth');
const { streamInvoice } = require('../services/invoiceService');

router.get('/:id/invoice', requireAuth, async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const rows = await query(
      `SELECT s.*, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone
         FROM shipments s JOIN users u ON u.id = s.customer_id
        WHERE s.id = ? LIMIT 1`,
      [id]
    );
    const shipment = rows[0];
    if (!shipment) return res.status(404).json({ error: 'not_found' });
    if (req.user.role !== 'admin' && shipment.customer_id !== req.user.id) {
      return res.status(403).json({ error: 'forbidden' });
    }
    streamInvoice(res, {
      shipment,
      customer: {
        name: shipment.customer_name,
        email: shipment.customer_email,
        phone: shipment.customer_phone,
      },
    });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
