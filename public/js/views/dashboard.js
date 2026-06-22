const DashboardView = {
  async render(container) {
    UI.loading(container);
    try {
      const r = await API.get('shipments/mine');
      const ships = r.shipments || [];

      const stats = {
        total: ships.length,
        active: ships.filter((s) => !['delivered', 'cancelled', 'pending_payment'].includes(s.status)).length,
        delivered: ships.filter((s) => s.status === 'delivered').length,
        spent: ships.filter((s) => !['pending_payment', 'cancelled'].includes(s.status))
                     .reduce((sum, s) => sum + s.price_paise, 0),
      };

      const greeting = App.user.business_name || App.user.name.split(' ')[0];

      container.innerHTML = `
        <div class="container py-4">
          <div class="sf-page-head d-flex flex-wrap align-items-end justify-content-between gap-3">
            <div>
              <h1>Welcome, ${UI.escapeHtml(greeting)} 👋</h1>
              <p class="sub">Dispatch your inventory across Pakistan — track every consignee delivery from one place.</p>
            </div>
            <a href="#/new-shipment" class="btn btn-red"><i class="fa-solid fa-plus"></i> Book Shipment</a>
          </div>

          <div class="row g-3 mb-4">
            <div class="col-6 col-md-3">
              <div class="sf-stat">
                <div class="sf-stat-icon"><i class="fa-solid fa-boxes-stacked"></i></div>
                <div class="sf-stat-label">Total shipments</div>
                <div class="sf-stat-value">${stats.total}</div>
              </div>
            </div>
            <div class="col-6 col-md-3">
              <div class="sf-stat">
                <div class="sf-stat-icon"><i class="fa-solid fa-truck-fast"></i></div>
                <div class="sf-stat-label">In transit</div>
                <div class="sf-stat-value">${stats.active}</div>
              </div>
            </div>
            <div class="col-6 col-md-3">
              <div class="sf-stat">
                <div class="sf-stat-icon"><i class="fa-solid fa-circle-check"></i></div>
                <div class="sf-stat-label">Delivered</div>
                <div class="sf-stat-value">${stats.delivered}</div>
              </div>
            </div>
            <div class="col-6 col-md-3">
              <div class="sf-stat">
                <div class="sf-stat-icon"><i class="fa-solid fa-money-bill-wave"></i></div>
                <div class="sf-stat-label">Freight spent</div>
                <div class="sf-stat-value">${UI.money(stats.spent)}</div>
              </div>
            </div>
          </div>

          <div class="sf-card">
            <div class="sf-card-head"><h5><i class="fa-solid fa-list"></i> Your shipments</h5></div>
            <div class="sf-card-body" id="myShipmentsList"></div>
          </div>
        </div>
      `;

      const listEl = document.getElementById('myShipmentsList');
      if (!ships.length) {
        UI.empty(listEl, {
          icon: 'fa-boxes-stacked',
          title: 'No shipments yet',
          message: 'Book your first pickup and we\'ll move your inventory to your consignee.',
          action: '<a href="#/new-shipment" class="btn btn-red"><i class="fa-solid fa-plus"></i> Book Shipment</a>',
        });
        return;
      }
      listEl.innerHTML = ships.map((s) => `
        <div class="sf-shipment mb-3" data-id="${s.id}">
          <div class="sf-shipment-top">
            <span class="sf-tracking-no">${UI.escapeHtml(s.tracking_number)}</span>
            <span class="sf-status sf-status-${s.status}">${UI.statusLabel(s.status)}</span>
          </div>
          ${s.consignee_name ? `
          <div class="sf-shipment-consignee">
            <i class="fa-solid fa-house-chimney-user"></i> <strong>To:</strong> ${UI.escapeHtml(s.consignee_name)}
          </div>` : ''}
          <div class="sf-shipment-route">
            <i class="fa-solid fa-warehouse"></i>
            <span>${UI.escapeHtml(s.pickup_address)}</span>
            <i class="fa-solid fa-arrow-right text-muted"></i>
            <span>${UI.escapeHtml(s.drop_address)}</span>
          </div>
          <div class="sf-shipment-meta">
            <span><i class="fa-solid fa-weight-hanging"></i> ${s.weight_kg} kg</span>
            <span><i class="fa-solid fa-route"></i> ${s.distance_km} km</span>
            <span><i class="fa-solid fa-money-bill-wave"></i> ${UI.money(s.price_paise)}</span>
            <span><i class="fa-solid fa-clock"></i> ${UI.relTime(s.created_at)}</span>
          </div>
        </div>
      `).join('');
      listEl.querySelectorAll('.sf-shipment').forEach((el) => {
        el.addEventListener('click', () => {
          location.hash = '#/shipment/' + el.dataset.id;
        });
      });
    } catch (err) {
      UI.toast(err.message || 'Could not load shipments', 'err');
    }
  },
};
