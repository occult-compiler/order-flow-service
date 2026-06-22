const NewShipmentView = {
  render(container) {
    container.innerHTML = `
      <div class="container py-4">
        <div class="sf-page-head">
          <h1><i class="fa-solid fa-plus sf-red-text"></i> Book a Shipment</h1>
          <p class="sub">Send your inventory to your customer. We collect from your warehouse and deliver to the consignee.</p>
        </div>

        <div class="row g-4">
          <div class="col-lg-5">
            <div class="sf-card">
              <div class="sf-card-head"><h5><i class="fa-solid fa-warehouse"></i> Pickup (your warehouse)</h5></div>
              <div class="sf-card-body">
                <div class="mb-3 position-relative">
                  <label class="form-label">Pickup address in Pakistan</label>
                  <input type="text" class="form-control" id="nPickup" placeholder="e.g. Karachi, SITE Area" autocomplete="off">
                  <div id="nPickupSugs" class="sf-sug"></div>
                  <small class="form-text" id="nPickupCoords"></small>
                </div>
              </div>
            </div>

            <div class="sf-card mt-4">
              <div class="sf-card-head"><h5><i class="fa-solid fa-house-chimney-user"></i> Drop (consignee)</h5></div>
              <div class="sf-card-body">
                <div class="mb-3 position-relative">
                  <label class="form-label">Delivery address in Pakistan</label>
                  <input type="text" class="form-control" id="nDrop" placeholder="e.g. Lahore, Anarkali Bazaar" autocomplete="off">
                  <div id="nDropSugs" class="sf-sug"></div>
                  <small class="form-text" id="nDropCoords"></small>
                </div>
                <div class="mb-3">
                  <label class="form-label">Consignee name <span class="text-danger">*</span></label>
                  <input type="text" class="form-control" id="nConsigneeName" placeholder="Who receives the package">
                </div>
                <div class="row g-2">
                  <div class="col-7">
                    <label class="form-label">Consignee phone</label>
                    <input type="tel" class="form-control" id="nConsigneePhone" placeholder="+92-3XX-XXXXXXX">
                  </div>
                  <div class="col-5">
                    <label class="form-label">Email <small class="text-muted">(opt.)</small></label>
                    <input type="email" class="form-control" id="nConsigneeEmail" placeholder="optional">
                  </div>
                </div>
              </div>
            </div>

            <div class="sf-card mt-4">
              <div class="sf-card-head"><h5><i class="fa-solid fa-box"></i> Package</h5></div>
              <div class="sf-card-body">
                <div class="row g-2 mb-3">
                  <div class="col-5">
                    <label class="form-label">Weight (kg) <span class="text-danger">*</span></label>
                    <input type="number" class="form-control" id="nWeight" min="0.1" step="0.1" value="1">
                  </div>
                  <div class="col-7">
                    <label class="form-label">Description</label>
                    <input type="text" class="form-control" id="nDesc" placeholder="e.g. Order #INV-1023">
                  </div>
                </div>
                <div id="nQuote"></div>
                <button class="btn btn-red w-100 mt-3" id="nBtnBook" disabled>
                  <i class="fa-solid fa-money-bill-wave"></i> Book & Pay Freight
                </button>
                <small class="form-text d-block mt-2">Tip: click anywhere on the map to drop a pin, then switch with the buttons above the map.</small>
              </div>
            </div>
          </div>

          <div class="col-lg-7">
            <div class="sf-card" style="position:sticky;top:80px;">
              <div class="sf-card-head">
                <h5><i class="fa-solid fa-map"></i> Map (Pakistan)</h5>
                <div class="btn-group btn-group-sm">
                  <button class="btn btn-light-red" id="modePickup" type="button"><i class="fa-solid fa-warehouse"></i> Pickup</button>
                  <button class="btn btn-ghost" id="modeDrop" type="button"><i class="fa-solid fa-flag-checkered"></i> Drop</button>
                </div>
              </div>
              <div class="sf-card-body p-0">
                <div id="nMap" class="sf-map sf-map-tall" style="border-radius:0;border:0;border-top:1px solid var(--line);"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <style>
        .sf-sug { background:#fff; border:1px solid var(--line); border-radius:10px; margin-top:4px; max-height:260px; overflow:auto; display:none; position:absolute; left:0; right:0; z-index:1000; box-shadow:var(--shadow-lg); }
        .sf-sug.open { display:block; }
        .sf-sug-item { padding:10px 12px; cursor:pointer; font-size:.88rem; border-bottom:1px solid var(--line-soft); user-select:none; }
        .sf-sug-item:hover, .sf-sug-item.sf-sug-active { background:var(--red-light); color:var(--red); }
        .sf-sug-item:last-child { border-bottom:0; }
        .sf-sug-empty { padding:14px; color:var(--mute); font-size:.85rem; text-align:center; }
      </style>
    `;

    const map = Maps.init('nMap', { center: Maps.PK_CENTER, zoom: Maps.PK_ZOOM });
    setTimeout(() => map.invalidateSize(), 100);

    let pickupMarker = null, dropMarker = null, line = null;
    const state = { pickup: null, drop: null, mode: 'pickup' };

    const modePickupBtn = document.getElementById('modePickup');
    const modeDropBtn = document.getElementById('modeDrop');
    modePickupBtn.addEventListener('click', () => setMode('pickup'));
    modeDropBtn.addEventListener('click', () => setMode('drop'));
    function setMode(m) {
      state.mode = m;
      if (m === 'pickup') {
        modePickupBtn.className = 'btn btn-light-red';
        modeDropBtn.className = 'btn btn-ghost';
      } else {
        modePickupBtn.className = 'btn btn-ghost';
        modeDropBtn.className = 'btn btn-light-red';
      }
    }

    function refreshLine() {
      if (line) map.removeLayer(line);
      if (state.pickup && state.drop) {
        line = L.polyline(
          [[state.pickup.lat, state.pickup.lng], [state.drop.lat, state.drop.lng]],
          { color: '#dc2626', weight: 3, dashArray: '8 8' }
        ).addTo(map);
        map.fitBounds(line.getBounds().pad(0.3));
      }
      tryQuote();
    }

    // Set a pickup/drop point AND sync the corresponding input field
    async function setPoint(key, lat, lng, addressOverride) {
      const inputId = key === 'pickup' ? 'nPickup' : 'nDrop';
      const coordsId = key === 'pickup' ? 'nPickupCoords' : 'nDropCoords';
      const input = document.getElementById(inputId);
      const coordsEl = document.getElementById(coordsId);

      // Show "looking up..." immediately if we don't have an override
      let address = addressOverride;
      if (!address) {
        input.value = 'Looking up address…';
        coordsEl.textContent = '';
        address = await Maps.reverseGeocode(lat, lng);
      }

      state[key] = { lat, lng, address };
      // CRITICAL: set the input value synchronously, no awaits between
      input.value = address;
      coordsEl.innerHTML = `<i class="fa-solid fa-location-crosshairs sf-red-text"></i> <span class="sf-mono">${lat.toFixed(4)}, ${lng.toFixed(4)}</span>`;

      if (key === 'pickup') {
        if (pickupMarker) map.removeLayer(pickupMarker);
        pickupMarker = L.marker([lat, lng], { icon: Maps.pin('pickup'), draggable: true }).addTo(map);
        pickupMarker.on('dragend', async (e) => {
          const ll = e.target.getLatLng();
          await setPoint('pickup', ll.lat, ll.lng);
        });
      } else {
        if (dropMarker) map.removeLayer(dropMarker);
        dropMarker = L.marker([lat, lng], { icon: Maps.pin('drop'), draggable: true }).addTo(map);
        dropMarker.on('dragend', async (e) => {
          const ll = e.target.getLatLng();
          await setPoint('drop', ll.lat, ll.lng);
        });
      }
      refreshLine();
    }

    map.on('click', async (e) => {
      await setPoint(state.mode, e.latlng.lat, e.latlng.lng);
      // Auto-switch to drop after picking pickup
      if (state.mode === 'pickup' && !state.drop) setMode('drop');
    });

    // === Search box wiring — robust against blur race ===
    function wireSearch(inputId, sugId, key) {
      const input = document.getElementById(inputId);
      const sugBox = document.getElementById(sugId);
      let debounce = null;
      let currentResults = [];
      let activeIdx = -1;
      // Suppress flag: when true, the next 'input' event won't re-trigger search.
      let suppressNextInput = false;

      function closeSug() {
        sugBox.classList.remove('open');
        sugBox.innerHTML = '';
        activeIdx = -1;
      }

      function renderSugs(results) {
        currentResults = results;
        if (!results.length) {
          sugBox.innerHTML = '<div class="sf-sug-empty">No matches in Pakistan. Try a city name.</div>';
          sugBox.classList.add('open');
          return;
        }
        sugBox.innerHTML = results.map((r, i) =>
          `<div class="sf-sug-item" data-i="${i}">${UI.escapeHtml(r.label)}</div>`
        ).join('');
        sugBox.classList.add('open');

        // Use MOUSEDOWN (fires BEFORE blur) and preventDefault so the input
        // keeps focus and the click is never "lost" to a blur-triggered close.
        sugBox.querySelectorAll('.sf-sug-item').forEach((el) => {
          el.addEventListener('mousedown', (ev) => {
            ev.preventDefault(); // KEEP focus on input
            const i = parseInt(el.dataset.i, 10);
            const r = currentResults[i];
            if (!r) return;
            // Synchronously commit the address text to the input BEFORE the
            // async reverse-geocode would otherwise overwrite anything.
            suppressNextInput = true;
            input.value = r.label;
            closeSug();
            // Pass the chosen label as the address override → no reverse-geocode race.
            setPoint(key, r.lat, r.lng, r.label);
          });
        });
      }

      input.addEventListener('input', () => {
        if (suppressNextInput) {
          suppressNextInput = false;
          return;
        }
        clearTimeout(debounce);
        const q = input.value.trim();
        if (q.length < 3) { closeSug(); return; }
        debounce = setTimeout(async () => {
          const results = await Maps.geocode(q);
          // If user has typed more / cleared in the meantime, abort
          if (input.value.trim() !== q) return;
          renderSugs(results);
        }, 350);
      });

      // Close when clicking outside (but mousedown on suggestions has already fired)
      document.addEventListener('mousedown', (ev) => {
        if (!sugBox.contains(ev.target) && ev.target !== input) {
          closeSug();
        }
      });

      // Keyboard navigation
      input.addEventListener('keydown', (ev) => {
        if (!sugBox.classList.contains('open') || !currentResults.length) return;
        const items = sugBox.querySelectorAll('.sf-sug-item');
        if (ev.key === 'ArrowDown') {
          ev.preventDefault();
          activeIdx = Math.min(activeIdx + 1, items.length - 1);
          items.forEach((el, i) => el.classList.toggle('sf-sug-active', i === activeIdx));
        } else if (ev.key === 'ArrowUp') {
          ev.preventDefault();
          activeIdx = Math.max(activeIdx - 1, 0);
          items.forEach((el, i) => el.classList.toggle('sf-sug-active', i === activeIdx));
        } else if (ev.key === 'Enter') {
          if (activeIdx >= 0 && currentResults[activeIdx]) {
            ev.preventDefault();
            const r = currentResults[activeIdx];
            suppressNextInput = true;
            input.value = r.label;
            closeSug();
            setPoint(key, r.lat, r.lng, r.label);
          }
        } else if (ev.key === 'Escape') {
          closeSug();
        }
      });
    }
    wireSearch('nPickup', 'nPickupSugs', 'pickup');
    wireSearch('nDrop', 'nDropSugs', 'drop');

    document.getElementById('nWeight').addEventListener('input', tryQuote);

    let lastQuote = null;
    async function tryQuote() {
      const w = parseFloat(document.getElementById('nWeight').value);
      const quoteBox = document.getElementById('nQuote');
      const btn = document.getElementById('nBtnBook');
      if (!state.pickup || !state.drop || !w || w <= 0) {
        quoteBox.innerHTML = '';
        btn.disabled = true;
        return;
      }
      try {
        const r = await API.post('shipments/quote', {
          pickupLat: state.pickup.lat,
          pickupLng: state.pickup.lng,
          dropLat: state.drop.lat,
          dropLng: state.drop.lng,
          weightKg: w,
        });
        lastQuote = r;
        quoteBox.innerHTML = `
          <div class="p-3" style="background:var(--red-light);border:1px solid var(--red-tint);border-radius:12px;">
            <div class="d-flex justify-content-between align-items-center">
              <div>
                <small style="color:var(--mute);text-transform:uppercase;font-weight:600;letter-spacing:.06em;">Freight charges</small>
                <div style="font-size:1.7rem;font-weight:800;color:var(--red);">Rs. ${r.priceFormatted}</div>
              </div>
              <div style="text-align:right;font-size:.85rem;color:var(--ink-soft);">
                <div><i class="fa-solid fa-route"></i> ${r.distanceKm} km</div>
                <div><i class="fa-solid fa-weight-hanging"></i> ${r.weightKg} kg</div>
              </div>
            </div>
            <small class="d-block mt-2" style="color:var(--ink-soft);">You pay SyedFreight to move your inventory to the consignee.</small>
          </div>
        `;
        btn.disabled = false;
      } catch (err) {
        quoteBox.innerHTML = '';
        btn.disabled = true;
      }
    }

    document.getElementById('nBtnBook').addEventListener('click', async () => {
      if (!state.pickup || !state.drop || !lastQuote) return;
      const w = parseFloat(document.getElementById('nWeight').value);
      const desc = document.getElementById('nDesc').value.trim();
      const cName = document.getElementById('nConsigneeName').value.trim();
      const cPhone = document.getElementById('nConsigneePhone').value.trim();
      const cEmail = document.getElementById('nConsigneeEmail').value.trim();

      if (!cName) {
        UI.toast('Please enter the consignee name (who is receiving the package).', 'err');
        document.getElementById('nConsigneeName').focus();
        return;
      }

      const btn = document.getElementById('nBtnBook');
      btn.disabled = true;
      btn.innerHTML = '<span class="sf-spinner"></span> Booking…';
      try {
        const r = await API.post('shipments', {
          pickupAddress: state.pickup.address,
          pickupLat: state.pickup.lat,
          pickupLng: state.pickup.lng,
          dropAddress: state.drop.address,
          dropLat: state.drop.lat,
          dropLng: state.drop.lng,
          weightKg: w,
          packageDescription: desc,
          consigneeName: cName,
          consigneePhone: cPhone,
          consigneeEmail: cEmail,
        });
        UI.toast('Shipment booked. Starting payment…', 'ok');
        await startPayment(r.id);
      } catch (err) {
        UI.toast(err.message || 'Could not book', 'err');
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-money-bill-wave"></i> Book & Pay Freight';
      }
    });

    async function startPayment(shipmentId) {
      try {
        const p = await API.post('shipments/' + shipmentId + '/pay');
        if (p.mock) {
          // Mock checkout flow — test mode
          UI.toast('Test mode: simulating payment success…', 'info');
          await new Promise((r) => setTimeout(r, 1200));
          await API.post('shipments/' + shipmentId + '/verify', {
            razorpayOrderId: p.orderId,
            razorpayPaymentId: 'pay_mock_' + Date.now(),
            razorpaySignature: 'mock_sig',
          });
          UI.toast('Payment confirmed!', 'ok');
          location.hash = '#/shipment/' + shipmentId;
          return;
        }
        // Real checkout
        const rzp = new Razorpay({
          key: p.keyId,
          amount: p.amountPaise,
          currency: p.currency,
          name: 'SyedFreight',
          description: 'Freight for ' + p.trackingNumber,
          order_id: p.orderId,
          prefill: {
            name: p.customerName,
            email: p.customerEmail,
            contact: p.customerPhone || '',
          },
          theme: { color: '#dc2626' },
          handler: async (resp) => {
            try {
              await API.post('shipments/' + shipmentId + '/verify', {
                razorpayOrderId: resp.razorpay_order_id,
                razorpayPaymentId: resp.razorpay_payment_id,
                razorpaySignature: resp.razorpay_signature,
              });
              UI.toast('Payment confirmed!', 'ok');
              location.hash = '#/shipment/' + shipmentId;
            } catch (e) {
              UI.toast(e.message || 'Verification failed', 'err');
            }
          },
          modal: {
            ondismiss: () => {
              UI.toast('Payment cancelled. You can retry from the shipment page.', 'info');
              location.hash = '#/shipment/' + shipmentId;
            },
          },
        });
        rzp.open();
      } catch (e) {
        UI.toast(e.message || 'Payment failed to start', 'err');
      }
    }
  },
};
