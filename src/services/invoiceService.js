const PDFDocument = require('pdfkit');

function pkr(paisa) {
  return 'Rs. ' + (paisa / 100).toLocaleString('en-PK', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  });
}

function streamInvoice(res, { shipment, customer }) {
  const doc = new PDFDocument({ size: 'A4', margin: 50 });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `inline; filename="freight-invoice-${shipment.tracking_number}.pdf"`
  );
  doc.pipe(res);

  // ===== Header — Freight company branding =====
  doc.fillColor('#dc2626').fontSize(26).font('Helvetica-Bold').text('SyedFreight', 50, 50);
  doc.fillColor('#6b7280').fontSize(9).font('Helvetica').text('Freight & Logistics — Pakistan', 50, 80);
  doc.text('NTN: 1234567-8  |  hello@syedfreight.pk  |  +92-21-99000000', 50, 92);

  // Invoice header (right)
  doc.fillColor('#111827').fontSize(20).font('Helvetica-Bold').text('FREIGHT INVOICE', 350, 50, { width: 200, align: 'right' });
  doc.fontSize(9).font('Helvetica').fillColor('#6b7280');
  doc.text(`Invoice #: ${shipment.tracking_number}`, 350, 78, { width: 200, align: 'right' });
  doc.text(`Date: ${new Date(shipment.created_at).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' })}`, 350, 92, { width: 200, align: 'right' });

  // Divider
  doc.moveTo(50, 120).lineTo(545, 120).strokeColor('#e5e7eb').lineWidth(1).stroke();

  // ===== Billed to (Merchant) =====
  let y = 140;
  doc.fillColor('#dc2626').fontSize(10).font('Helvetica-Bold').text('BILL TO (MERCHANT)', 50, y);
  doc.fillColor('#111827').fontSize(12).font('Helvetica-Bold').text(customer.business_name || customer.name, 50, y + 14);
  doc.fontSize(9).font('Helvetica').fillColor('#374151');
  doc.text(customer.name, 50, y + 32);
  doc.text(customer.email, 50, y + 44);
  if (customer.phone) doc.text(customer.phone, 50, y + 56);

  // Consignee (right column)
  doc.fillColor('#dc2626').fontSize(10).font('Helvetica-Bold').text('SHIP TO (CONSIGNEE)', 300, y);
  doc.fillColor('#111827').fontSize(12).font('Helvetica-Bold').text(shipment.consignee_name || '—', 300, y + 14, { width: 245 });
  doc.fontSize(9).font('Helvetica').fillColor('#374151');
  if (shipment.consignee_phone) doc.text(shipment.consignee_phone, 300, y + 32);
  if (shipment.consignee_email) doc.text(shipment.consignee_email, 300, y + 44);

  // ===== Route =====
  y = 230;
  doc.fillColor('#dc2626').fontSize(10).font('Helvetica-Bold').text('ROUTE', 50, y);
  doc.fillColor('#111827').fontSize(9).font('Helvetica');
  doc.text('Pickup:', 50, y + 18, { continued: true }).font('Helvetica-Bold').text('  ' + shipment.pickup_address);
  doc.font('Helvetica').text('Delivery:', 50, y + 34, { continued: true }).font('Helvetica-Bold').text('  ' + shipment.drop_address);

  // ===== Charges table =====
  y = 300;
  doc.rect(50, y, 495, 24).fill('#fef2f2');
  doc.fillColor('#dc2626').fontSize(10).font('Helvetica-Bold');
  doc.text('DESCRIPTION', 60, y + 8);
  doc.text('DISTANCE', 290, y + 8, { width: 80, align: 'right' });
  doc.text('WEIGHT', 380, y + 8, { width: 60, align: 'right' });
  doc.text('AMOUNT', 450, y + 8, { width: 85, align: 'right' });

  y += 30;
  doc.fillColor('#111827').font('Helvetica').fontSize(10);
  doc.text('Intercity freight service', 60, y);
  if (shipment.package_description) {
    doc.fontSize(8).fillColor('#6b7280').text(shipment.package_description, 60, y + 14, { width: 220 });
  }
  doc.fontSize(10).fillColor('#111827');
  doc.text(`${shipment.distance_km} km`, 290, y, { width: 80, align: 'right' });
  doc.text(`${shipment.weight_kg} kg`, 380, y, { width: 60, align: 'right' });
  doc.text(pkr(shipment.price_paise), 450, y, { width: 85, align: 'right' });

  // ===== Totals =====
  y += 60;
  doc.moveTo(50, y).lineTo(545, y).strokeColor('#e5e7eb').stroke();
  y += 14;
  doc.fontSize(10).fillColor('#6b7280').font('Helvetica').text('Subtotal', 380, y, { width: 80, align: 'right' });
  doc.fillColor('#111827').text(pkr(shipment.price_paise), 470, y, { width: 75, align: 'right' });
  y += 16;
  doc.fillColor('#6b7280').text('Tax (incl.)', 380, y, { width: 80, align: 'right' });
  doc.fillColor('#111827').text('Rs. 0.00', 470, y, { width: 75, align: 'right' });
  y += 22;
  doc.rect(370, y - 4, 175, 28).fill('#dc2626');
  doc.fillColor('#ffffff').fontSize(11).font('Helvetica-Bold').text('TOTAL DUE', 380, y + 4, { width: 80, align: 'right' });
  doc.fontSize(13).text(pkr(shipment.price_paise), 460, y + 3, { width: 85, align: 'right' });

  // ===== Footer =====
  doc.fillColor('#374151').fontSize(8).font('Helvetica');
  doc.text('Payment terms: due on booking. This invoice covers freight services rendered by SyedFreight Logistics for the shipment described above. The merchant is the bill payer; the consignee is the receiving party at destination.', 50, 700, { width: 495, align: 'justify' });
  doc.fillColor('#9ca3af').fontSize(8).text('Thank you for trusting SyedFreight to move your inventory across Pakistan.', 50, 750, { width: 495, align: 'center' });
  doc.text('Computer-generated invoice — no signature required.', 50, 762, { width: 495, align: 'center' });

  doc.end();
}

module.exports = { streamInvoice };
