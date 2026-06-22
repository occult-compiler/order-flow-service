const AdminView = {
  STATUSES: ['pending_payment','paid','picked_up','in_transit','out_for_delivery','delivered','cancelled'],
  TRANSITIONS: {
    pending_payment: ['cancelled'],
    paid: ['picked_up', 'cancelled'],
    picked_up: ['in_transit', 'cancelled'],
    in_transit: ['out_for_delivery', 'cancelled'],
    out_for_delivery: ['delivered', 'cancelled'],
    delivered: [],
    cancelled: [],
  },

  async render(container) {
    UI.loading(container);
    try {
      const [stats, list] = await Promise.all([
        API.get('admin/stats'),
        API.get('admin/shipments'),
      ]);
      const counts = {};
      (stats.counts || []).forEach((r) => { counts[r.status] = Number(r.c); });
      const totals = stats.totals || { shipments: 0, revenue_paise: 0 };

      container.innerHTML = `
        <div class="container py-4">
          <div class="sf-page-head">
            <h1><i class="fa-solid fa-user-shield sf-red-text"></i> Admin Console</h1>
            <p class="sub">SyedFreight operations: dispatch merchant inventory, advance status, record checkpoints.</p>
          </div>

          <div class="row g-3 mb-4">
            <div class="col-6 col-md-3">
              <div class="sf-stat">
                <div class="sf-stat-icon"><i class="fa-solid fa-boxes-stacked"></i></div>
                <div class="sf-stat-label">Paid shipments</div>
                <div class="sf-stat-value">${totals.shipments}</div>
              </div>
            </div>
            <div class="col-6 col-md-3">
              <div class="sf-stat">
                <div class="sf-stat-icon"><i class="fa-solid fa-money-bill-wave"></i></div>
                <div class="sf-stat-label">Revenue</div>
                <div class="sf-stat-value">${UI.money(totals.revenue_paise)}</div>
              </div>
            </div>
            <div class="col-6 col-md-3">
              <div class="sf-stat">
                <div class="sf-stat-icon"><i class="fa-solid fa-truck-fast"></i></div>
                <div class="sf-stat-label">In transit</div>
                <div class="sf-stat-value">${(counts.in_transit || 0) + (counts.picked_up || 0) + (counts.out_for_delivery || 0)}</div>
              </div>
            </div>
            <div class="col-6 col-md-3">
              <div class="sf-stat">
                <div class="sf-stat-icon"><i class="fa-solid fa-circle-check"></i></div>
                <div class="sf-stat-label">Delivered</div>
                <div class="sf-stat-value">${counts.delivered || 0}</div>
              </div>
            </div>
          </div>

          <div class="sf-card">
            <div class="sf-card-head">
              <h5><i class="fa-solid fa-list"></i> All shipments</h5>
              <select class="form-select form-select-sm" id="adminFilter" style="max-width:200px;">
                <option value="">All statuses</option>
                ${this.STATUSES.map((s) => `<option value="${s}">${UI.statusLabel(s)}</option>`).join('')}
              </select>
            </div>
            <div class="sf-card-body p-0" id="adminList"></div>
          </div>
        </div>
      `;

      const renderList = (shipments) => {
        const listEl = document.getElementById('adminList');
        if (!shipments.length) {
          UI.empty(listEl, { icon: 'fa-inbox', title: 'No shipments', message: 'Nothing matches that filter.' });
          return;
        }
        listEl.innerHTML = '<div class="sf-table-scroll" style="border:0;border-radius:0;"><table class="sf-table"><thead><tr>' +
          '<th>Tracking</th><th>Merchant</th><th>Consignee</th><th>Route</th><th>Status</th><th>Freight</th><th>When</th><th></th>' +
          '</tr></thead><tbody>' +
          shipments.map((s) => `
            <tr>
              <td><span class="sf-mono">${UI.escapeHtml(s.tracking_number)}</span></td>
              <td><strong>${UI.escapeHtml(s.merchant_business || s.customer_name)}</strong><br><small class="text-muted">${UI.escapeHtml(s.customer_email)}</small></td>
              <td>${UI.escapeHtml(s.consignee_name || '—')}<br><small class="text-muted">${UI.escapeHtml(s.consignee_phone || '')}</small></td>
              <td style="max-width:260px;"><small>${UI.escapeHtml(s.pickup_address)}<br>→ ${UI.escapeHtml(s.drop_address)}</small></td>
              <td><span class="sf-status sf-status-${s.status}">${UI.statusLabel(s.status)}</span></td>
              <td>${UI.money(s.price_paise)}</td>
              <td><small>${UI.relTime(s.created_at)}</small></td>
              <td>
                <div class="d-flex gap-2">
                  <a href="#/shipment/${s.id}" class="btn btn-sm btn-ghost" title="View"><i class="fa-solid fa-eye"></i></a>
                  <button class="btn btn-sm btn-light-red" data-act="advance" data-id="${s.id}" data-status="${s.status}" title="Advance status"><i class="fa-solid fa-forward"></i></button>
                  <button class="btn btn-sm btn-light-red" data-act="checkpoint" data-id="${s.id}" title="Add checkpoint"><i class="fa-solid fa-flag"></i></button>
                </div>
              </td>
            </tr>
          `).join('') + '</tbody></table></div>';

        listEl.querySelectorAll('button[data-act="advance"]').forEach((btn) => {
          btn.addEventListener('click', () => this.openAdvanceModal(btn.dataset.id, btn.dataset.status));
        });
        listEl.querySelectorAll('button[data-act="checkpoint"]').forEach((btn) => {
          btn.addEventListener('click', () => this.openCheckpointModal(btn.dataset.id));
        });
      };

      renderList(list.shipments || []);

      document.getElementById('adminFilter').addEventListener('change', async (e) => {
        const v = e.target.value;
        const r = await API.get('admin/shipments' + (v ? '?status=' + v : ''));
        renderList(r.shipments || []);
      });
    } catch (err) {
      UI.toast(err.message || 'Could not load admin', 'err');
    }
  },

  openAdvanceModal(id, currentStatus) {
    const allowed = this.TRANSITIONS[currentStatus] || [];
    if (!allowed.length) {
      UI.toast('No further status changes allowed from "' + UI.statusLabel(currentStatus) + '"', 'info');
      return;
    }
    const modalHtml = `
      <div class="modal fade" id="advanceModal" tabindex="-1">
        <div class="modal-dialog">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title"><i class="fa-solid fa-forward sf-red-text"></i> Advance status</h5>
              <button class="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <div class="modal-body">
              <p class="text-muted">Currently: <span class="sf-status sf-status-${currentStatus}">${UI.statusLabel(currentStatus)}</span></p>
              <form id="advanceForm">
                <div class="mb-3">
                  <label class="form-label">New status</label>
                  <select class="form-select" id="advStatus" required>
                    ${allowed.map((s) => `<option value="${s}">${UI.statusLabel(s)}</option>`).join('')}
                  </select>
                </div>
                <div class="mb-3">
                  <label class="form-label">Location name (optional)</label>
                  <input type="text" class="form-control" id="advLoc" placeholder="e.g. Lahore hub">
                </div>
                <div class="row g-2 mb-3">
                  <div class="col-6">
                    <label class="form-label">Latitude (optional)</label>
                    <input type="number" step="any" class="form-control" id="advLat" placeholder="auto">
                  </div>
                  <div class="col-6">
                    <label class="form-label">Longitude (optional)</label>
                    <input type="number" step="any" class="form-control" id="advLng" placeholder="auto">
                  </div>
                </div>
                <div class="mb-3">
                  <label class="form-label">Note (optional)</label>
                  <input type="text" class="form-control" id="advNote" placeholder="Anything to add to the timeline">
                </div>
              </form>
            </div>
            <div class="modal-footer">
              <button class="btn btn-ghost" data-bs-dismiss="modal">Cancel</button>
              <button class="btn btn-red" id="advSubmit"><i class="fa-solid fa-check"></i> Confirm</button>
            </div>
          </div>
        </div>
      </div>
    `;
    this.openModal(modalHtml, 'advanceModal', async () => {
      const newStatus = document.getElementById('advStatus').value;
      const locationName = document.getElementById('advLoc').value.trim();
      const lat = document.getElementById('advLat').value.trim();
      const lng = document.getElementById('advLng').value.trim();
      const note = document.getElementById('advNote').value.trim();
      try {
        await API.post('admin/shipments/' + id + '/advance', { newStatus, locationName, lat, lng, note });
        UI.toast('Status updated', 'ok');
        this.render(document.getElementById('app'));
      } catch (e) {
        UI.toast(e.message || 'Update failed', 'err');
      }
    });
  },

  openCheckpointModal(id) {
    const modalHtml = `
      <div class="modal fade" id="cpModal" tabindex="-1">
        <div class="modal-dialog">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title"><i class="fa-solid fa-flag sf-red-text"></i> Add checkpoint</h5>
              <button class="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <div class="modal-body">
              <p class="text-muted">Adds an entry to the journey without changing status.</p>
              <form>
                <div class="mb-3">
                  <label class="form-label">Location name</label>
                  <input type="text" class="form-control" id="cpLoc" placeholder="e.g. Arrived at Lahore hub" required>
                </div>
                <div class="row g-2 mb-3">
                  <div class="col-6">
                    <label class="form-label">Latitude (optional)</label>
                    <input type="number" step="any" class="form-control" id="cpLat">
                  </div>
                  <div class="col-6">
                    <label class="form-label">Longitude (optional)</label>
                    <input type="number" step="any" class="form-control" id="cpLng">
                  </div>
                </div>
                <div class="mb-3">
                  <label class="form-label">Note (optional)</label>
                  <input type="text" class="form-control" id="cpNote">
                </div>
              </form>
            </div>
            <div class="modal-footer">
              <button class="btn btn-ghost" data-bs-dismiss="modal">Cancel</button>
              <button class="btn btn-red" id="cpSubmit"><i class="fa-solid fa-check"></i> Add</button>
            </div>
          </div>
        </div>
      </div>
    `;
    this.openModal(modalHtml, 'cpModal', async () => {
      const locationName = document.getElementById('cpLoc').value.trim();
      const lat = document.getElementById('cpLat').value.trim();
      const lng = document.getElementById('cpLng').value.trim();
      const note = document.getElementById('cpNote').value.trim();
      if (!locationName) { UI.toast('Location name is required', 'err'); return; }
      try {
        await API.post('admin/shipments/' + id + '/checkpoint', { locationName, lat, lng, note });
        UI.toast('Checkpoint added', 'ok');
        this.render(document.getElementById('app'));
      } catch (e) {
        UI.toast(e.message || 'Failed', 'err');
      }
    }, 'cpSubmit');
  },

  openModal(html, modalId, onSubmit, submitBtnId) {
    document.querySelectorAll('#' + modalId).forEach((el) => el.remove());
    const wrap = document.createElement('div');
    wrap.innerHTML = html;
    document.body.appendChild(wrap.firstElementChild);
    const modalEl = document.getElementById(modalId);
    const modal = new bootstrap.Modal(modalEl);
    modal.show();
    const submitId = submitBtnId || (modalId === 'advanceModal' ? 'advSubmit' : 'cpSubmit');
    document.getElementById(submitId).addEventListener('click', async () => {
      await onSubmit();
      modal.hide();
    });
    modalEl.addEventListener('hidden.bs.modal', () => modalEl.remove());
  },
};
