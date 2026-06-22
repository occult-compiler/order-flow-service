const TrackView = {
  render(container, params = {}) {
    const prefill = params.tracking || '';
    container.innerHTML = `
      <div class="container py-5">
        <div class="sf-page-head">
          <h1><i class="fa-solid fa-magnifying-glass-location sf-red-text"></i> Track Shipment</h1>
          <p class="sub">Got a tracking number from a SyedFreight merchant? Enter it for live status & map.</p>
        </div>
        <div class="sf-card mb-4">
          <div class="sf-card-body">
            <form id="trackForm" class="d-flex gap-2 flex-wrap">
              <input type="text" class="form-control sf-mono" id="trackInput" placeholder="SF…" value="${UI.escapeHtml(prefill)}" style="flex:1;min-width:240px;">
              <button class="btn btn-red" type="submit"><i class="fa-solid fa-arrow-right"></i> Track</button>
            </form>
            <small class="text-muted d-block mt-2">Try the demo: <span class="sf-mono">SFPK000001</span>, <span class="sf-mono">SFPK000002</span>, or <span class="sf-mono">SFPK000003</span></small>
          </div>
        </div>
        <div id="trackResult"></div>
      </div>
    `;
    const form = document.getElementById('trackForm');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = document.getElementById('trackInput').value.trim();
      if (v) this.lookup(v);
    });
    if (prefill) this.lookup(prefill);
  },

  async lookup(tracking) {
    const out = document.getElementById('trackResult');
    UI.loading(out);
    try {
      const r = await API.get('shipments/track/' + encodeURIComponent(tracking));
      const s = r.shipment;
      const checkpoints = r.checkpoints || [];
      out.innerHTML = `
        <div class="row g-4">
          <div class="col-lg-7">
            <div class="sf-card">
              <div class="sf-card-head">
                <h5><i class="fa-solid fa-map"></i> Live map</h5>
                <span class="sf-status sf-status-${s.status}">${UI.statusLabel(s.status)}</span>
              </div>
              <div class="sf-card-body p-0">
                <div id="trackMap" class="sf-map sf-map-tall" style="border-radius:0;border:0;border-top:1px solid var(--line);"></div>
              </div>
            </div>
          </div>
          <div class="col-lg-5">
            <div class="sf-card mb-4">
              <div class="sf-card-head"><h5><i class="fa-solid fa-circle-info"></i> Shipment</h5></div>
              <div class="sf-card-body">
                <div class="mb-3">
                  <small class="text-muted text-uppercase" style="font-size:.75rem;font-weight:600;letter-spacing:.06em;">Tracking #</small>
                  <div class="sf-mono fw-bold">${UI.escapeHtml(s.tracking_number)}</div>
                </div>
                <div class="mb-3">
                  <small class="text-muted text-uppercase" style="font-size:.75rem;font-weight:600;letter-spacing:.06em;">From (merchant)</small>
                  <div>${UI.escapeHtml(s.merchant_business || s.merchant_name)}</div>
                  <small class="text-muted">${UI.escapeHtml(s.pickup_address)}</small>
                </div>
                <div class="mb-3">
                  <small class="text-muted text-uppercase" style="font-size:.75rem;font-weight:600;letter-spacing:.06em;">To (consignee)</small>
                  <div>${UI.escapeHtml(s.consignee_name || '—')}</div>
                  <small class="text-muted">${UI.escapeHtml(s.drop_address)}</small>
                </div>
                <div class="d-flex gap-4 pt-2" style="border-top:1px solid var(--line-soft);">
                  <div><small class="text-muted">Weight</small><div class="fw-bold">${s.weight_kg} kg</div></div>
                  <div><small class="text-muted">Distance</small><div class="fw-bold">${s.distance_km} km</div></div>
                </div>
              </div>
            </div>
            <div class="sf-card">
              <div class="sf-card-head"><h5><i class="fa-solid fa-route"></i> Journey</h5></div>
              <div class="sf-card-body">
                ${this.renderTimeline(checkpoints, s)}
              </div>
            </div>
          </div>
        </div>
      `;
      Maps.trackingMap('trackMap', {
        pickup: { lat: s.pickup_lat, lng: s.pickup_lng, address: s.pickup_address },
        drop:   { lat: s.drop_lat, lng: s.drop_lng, address: s.drop_address },
        current: s.current_lat != null ? { lat: s.current_lat, lng: s.current_lng } : null,
        checkpoints,
      });
    } catch (err) {
      if (err.status === 404) {
        UI.empty(out, {
          icon: 'fa-circle-question',
          title: 'Tracking number not found',
          message: 'Double-check the number and try again.',
        });
      } else {
        UI.toast(err.message || 'Could not look up shipment', 'err');
      }
    }
  },

  renderTimeline(checkpoints, _shipment) {
    if (!checkpoints.length) {
      return '<p class="text-muted mb-0">No checkpoints yet.</p>';
    }
    return '<ul class="sf-timeline list-unstyled">' +
      checkpoints.map((c) => `
        <li class="sf-tl-item sf-tl-done">
          <div class="sf-tl-dot"></div>
          <div class="sf-tl-status">${UI.statusLabel(c.status)}</div>
          ${c.location_name ? `<div class="sf-tl-location"><i class="fa-solid fa-location-dot sf-red-text"></i> ${UI.escapeHtml(c.location_name)}</div>` : ''}
          ${c.note ? `<div class="sf-tl-note">${UI.escapeHtml(c.note)}</div>` : ''}
          <div class="sf-tl-time">${UI.fmtDate(c.created_at)}</div>
        </li>
      `).join('') + '</ul>';
  },
};
