const ShipmentDetailView = {
  async render(container, params) {
    const id = params.id;
    UI.loading(container);
    try {
      const r = await API.get('shipments/' + id);
      const s = r.shipment;
      const checkpoints = r.checkpoints || [];
      const payments = r.payments || [];

      container.innerHTML = `
        <div class="container py-4">
          <div class="sf-page-head d-flex flex-wrap align-items-end justify-content-between gap-3">
            <div>
              <h1><span class="sf-mono">${UI.escapeHtml(s.tracking_number)}</span></h1>
              <p class="sub"><i class="fa-solid fa-warehouse sf-red-text"></i> ${UI.escapeHtml(s.pickup_address)} <i class="fa-solid fa-arrow-right text-muted"></i> <i class="fa-solid fa-flag-checkered sf-red-text"></i> ${UI.escapeHtml(s.drop_address)}</p>
            </div>
            <div class="d-flex gap-2 flex-wrap align-items-center">
              <span class="sf-status sf-status-${s.status}">${UI.statusLabel(s.status)}</span>
              ${s.status === 'pending_payment' ? `<button class="btn btn-red" id="payBtn"><i class="fa-solid fa-money-bill-wave"></i> Pay freight</button>` : ''}
              ${s.status !== 'pending_payment' ? `<a href="api/shipments/${s.id}/invoice" target="_blank" class="btn btn-outline-red"><i class="fa-solid fa-file-pdf"></i> Invoice</a>` : ''}
            </div>
          </div>

          <div class="row g-4">
            <div class="col-lg-7">
              <div class="sf-card mb-4">
                <div class="sf-card-head"><h5><i class="fa-solid fa-map"></i> Live tracking</h5></div>
                <div class="sf-card-body p-0">
                  <div id="detailMap" class="sf-map sf-map-tall" style="border-radius:0;border:0;border-top:1px solid var(--line);"></div>
                </div>
              </div>
              <div class="sf-card">
                <div class="sf-card-head"><h5><i class="fa-solid fa-receipt"></i> Freight payments</h5></div>
                <div class="sf-card-body">
                  ${payments.length ? this.renderPayments(payments) : '<p class="text-muted mb-0">No payments yet.</p>'}
                </div>
              </div>
            </div>
            <div class="col-lg-5">
              <div class="sf-card mb-4">
                <div class="sf-card-head"><h5><i class="fa-solid fa-house-chimney-user"></i> Consignee</h5></div>
                <div class="sf-card-body">
                  <div class="fw-bold" style="font-size:1.05rem;">${UI.escapeHtml(s.consignee_name || '—')}</div>
                  ${s.consignee_phone ? `<div class="mt-1"><i class="fa-solid fa-phone sf-red-text"></i> <span class="sf-mono">${UI.escapeHtml(s.consignee_phone)}</span></div>` : ''}
                  ${s.consignee_email ? `<div class="mt-1"><i class="fa-solid fa-envelope sf-red-text"></i> ${UI.escapeHtml(s.consignee_email)}</div>` : ''}
                  <hr>
                  <small class="text-muted">The consignee is the person receiving the package at the drop address. They didn't pay SyedFreight — you did.</small>
                </div>
              </div>
              <div class="sf-card mb-4">
                <div class="sf-card-head"><h5><i class="fa-solid fa-circle-info"></i> Shipment details</h5></div>
                <div class="sf-card-body">
                  <div class="row g-3">
                    <div class="col-6"><small class="text-muted">Weight</small><div class="fw-bold">${s.weight_kg} kg</div></div>
                    <div class="col-6"><small class="text-muted">Distance</small><div class="fw-bold">${s.distance_km} km</div></div>
                    <div class="col-6"><small class="text-muted">Freight</small><div class="fw-bold">${UI.money(s.price_paise)}</div></div>
                    <div class="col-6"><small class="text-muted">Booked</small><div class="fw-bold">${UI.relTime(s.created_at)}</div></div>
                  </div>
                  ${s.package_description ? `<hr><small class="text-muted">Package</small><div>${UI.escapeHtml(s.package_description)}</div>` : ''}
                </div>
              </div>
              <div class="sf-card">
                <div class="sf-card-head"><h5><i class="fa-solid fa-route"></i> Journey</h5></div>
                <div class="sf-card-body">
                  ${this.renderTimeline(checkpoints)}
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      Maps.trackingMap('detailMap', {
        pickup: { lat: s.pickup_lat, lng: s.pickup_lng, address: s.pickup_address },
        drop:   { lat: s.drop_lat, lng: s.drop_lng, address: s.drop_address },
        current: s.current_lat != null ? { lat: s.current_lat, lng: s.current_lng } : null,
        checkpoints,
      });

      const payBtn = document.getElementById('payBtn');
      if (payBtn) payBtn.addEventListener('click', () => this.pay(s.id, s.tracking_number));
    } catch (err) {
      if (err.status === 403) {
        UI.empty(container, { icon: 'fa-lock', title: 'Forbidden', message: 'You don\'t have access to this shipment.' });
      } else if (err.status === 404) {
        UI.empty(container, { icon: 'fa-circle-question', title: 'Not found', message: 'This shipment does not exist.' });
      } else {
        UI.toast(err.message || 'Could not load', 'err');
      }
    }
  },

  renderPayments(payments) {
    return '<div class="sf-table-scroll"><table class="sf-table"><thead><tr><th>Order ID</th><th>Amount</th><th>Status</th><th>When</th></tr></thead><tbody>' +
      payments.map((p) => `
        <tr>
          <td class="sf-mono" style="font-size:.78rem;">${UI.escapeHtml(p.razorpay_order_id || '—')}</td>
          <td>${UI.money(p.amount_paise)}</td>
          <td><span class="sf-status sf-status-${p.status === 'paid' ? 'delivered' : 'cancelled'}">${p.status}</span></td>
          <td>${UI.relTime(p.paid_at || p.created_at)}</td>
        </tr>
      `).join('') + '</tbody></table></div>';
  },

  renderTimeline(checkpoints) {
    if (!checkpoints.length) return '<p class="text-muted mb-0">No checkpoints yet.</p>';
    return '<ul class="sf-timeline list-unstyled">' +
      checkpoints.map((c) => `
        <li class="sf-tl-item sf-tl-done">
          <div class="sf-tl-dot"></div>
          <div class="sf-tl-status">${UI.statusLabel(c.status)}</div>
          ${c.location_name ? `<div class="sf-tl-location"><i class="fa-solid fa-location-dot sf-red-text"></i> ${UI.escapeHtml(c.location_name)}</div>` : ''}
          ${c.note ? `<div class="sf-tl-note">${UI.escapeHtml(c.note)}</div>` : ''}
          <div class="sf-tl-time">${UI.fmtDate(c.created_at)}${c.created_by_name ? ' · ' + UI.escapeHtml(c.created_by_name) : ''}</div>
        </li>
      `).join('') + '</ul>';
  },

  async pay(shipmentId, trackingNumber) {
    try {
      const p = await API.post('shipments/' + shipmentId + '/pay');
      if (p.mock) {
        UI.toast('Test mode: simulating payment…', 'info');
        await new Promise((r) => setTimeout(r, 1200));
        await API.post('shipments/' + shipmentId + '/verify', {
          razorpayOrderId: p.orderId,
          razorpayPaymentId: 'pay_mock_' + Date.now(),
          razorpaySignature: 'mock_sig',
        });
        UI.toast('Payment confirmed!', 'ok');
        this.render(document.getElementById('app'), { id: shipmentId });
        return;
      }
      const rzp = new Razorpay({
        key: p.keyId,
        amount: p.amountPaise,
        currency: p.currency,
        name: 'SyedFreight',
        description: 'Freight for ' + (trackingNumber || p.trackingNumber),
        order_id: p.orderId,
        prefill: { name: p.customerName, email: p.customerEmail, contact: p.customerPhone || '' },
        theme: { color: '#dc2626' },
        handler: async (resp) => {
          try {
            await API.post('shipments/' + shipmentId + '/verify', {
              razorpayOrderId: resp.razorpay_order_id,
              razorpayPaymentId: resp.razorpay_payment_id,
              razorpaySignature: resp.razorpay_signature,
            });
            UI.toast('Payment confirmed!', 'ok');
            this.render(document.getElementById('app'), { id: shipmentId });
          } catch (e) {
            UI.toast(e.message || 'Verification failed', 'err');
          }
        },
      });
      rzp.open();
    } catch (e) {
      UI.toast(e.message || 'Payment failed to start', 'err');
    }
  },
};
