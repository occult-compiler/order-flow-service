const QuoteView = {
  render(container) {
    container.innerHTML = `
      <div class="container py-5">
        <div class="sf-page-head">
          <h1><i class="fa-solid fa-calculator sf-red-text"></i> Freight Quote</h1>
          <p class="sub">Get an instant freight estimate before booking. Distance × weight, fully transparent.</p>
        </div>
        <div class="row g-4">
          <div class="col-lg-5">
            <div class="sf-card">
              <div class="sf-card-head"><h5><i class="fa-solid fa-pen-to-square"></i> Shipment details</h5></div>
              <div class="sf-card-body">
                <form id="quoteForm">
                  <div class="mb-3 position-relative">
                    <label class="form-label">Pickup location (Pakistan)</label>
                    <input type="text" class="form-control" id="qPickup" placeholder="e.g. Karachi, Lahore, Faisalabad" autocomplete="off">
                    <div id="qPickupSugs" class="sf-sug"></div>
                    <small class="form-text" id="qPickupCoords"></small>
                  </div>
                  <div class="mb-3 position-relative">
                    <label class="form-label">Drop location (Pakistan)</label>
                    <input type="text" class="form-control" id="qDrop" placeholder="e.g. Islamabad, Peshawar, Quetta" autocomplete="off">
                    <div id="qDropSugs" class="sf-sug"></div>
                    <small class="form-text" id="qDropCoords"></small>
                  </div>
                  <div class="mb-3">
                    <label class="form-label">Weight (kg)</label>
                    <input type="number" class="form-control" id="qWeight" min="0.1" step="0.1" value="1">
                  </div>
                  <button type="submit" class="btn btn-red w-100" id="qBtn">
                    <i class="fa-solid fa-bolt"></i> Calculate freight
                  </button>
                </form>
                <div id="quoteResult" class="mt-4"></div>
              </div>
            </div>
          </div>
          <div class="col-lg-7">
            <div class="sf-card">
              <div class="sf-card-head"><h5><i class="fa-solid fa-map"></i> Map preview</h5></div>
              <div class="sf-card-body p-0">
                <div id="quoteMap" class="sf-map sf-map-tall" style="border-radius:0;border:0;border-top:1px solid var(--line);"></div>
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

    const map = Maps.init('quoteMap', { center: Maps.PK_CENTER, zoom: Maps.PK_ZOOM });
    let pickupMarker = null, dropMarker = null, line = null;
    const state = { pickup: null, drop: null };

    function refreshMap() {
      if (state.pickup) {
        if (pickupMarker) map.removeLayer(pickupMarker);
        pickupMarker = L.marker([state.pickup.lat, state.pickup.lng], { icon: Maps.pin('pickup') })
          .addTo(map).bindPopup('Pickup');
      }
      if (state.drop) {
        if (dropMarker) map.removeLayer(dropMarker);
        dropMarker = L.marker([state.drop.lat, state.drop.lng], { icon: Maps.pin('drop') })
          .addTo(map).bindPopup('Drop');
      }
      if (line) map.removeLayer(line);
      if (state.pickup && state.drop) {
        line = L.polyline(
          [[state.pickup.lat, state.pickup.lng], [state.drop.lat, state.drop.lng]],
          { color: '#dc2626', weight: 3, dashArray: '8 8' }
        ).addTo(map);
        map.fitBounds(line.getBounds().pad(0.3));
      } else if (state.pickup) {
        map.setView([state.pickup.lat, state.pickup.lng], 10);
      } else if (state.drop) {
        map.setView([state.drop.lat, state.drop.lng], 10);
      }
    }

    function wireSearch(inputId, sugId, coordsId, key) {
      const input = document.getElementById(inputId);
      const sugBox = document.getElementById(sugId);
      const coordsEl = document.getElementById(coordsId);
      let debounce = null;
      let currentResults = [];
      let activeIdx = -1;
      let suppressNextInput = false;

      function closeSug() {
        sugBox.classList.remove('open');
        sugBox.innerHTML = '';
        activeIdx = -1;
      }

      function commit(r) {
        suppressNextInput = true;
        input.value = r.label;
        state[key] = { lat: r.lat, lng: r.lng, address: r.label };
        coordsEl.innerHTML = `<i class="fa-solid fa-location-crosshairs sf-red-text"></i> <span class="sf-mono">${r.lat.toFixed(4)}, ${r.lng.toFixed(4)}</span>`;
        closeSug();
        refreshMap();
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
        sugBox.querySelectorAll('.sf-sug-item').forEach((el) => {
          el.addEventListener('mousedown', (ev) => {
            ev.preventDefault(); // keep focus, prevent blur race
            const i = parseInt(el.dataset.i, 10);
            if (currentResults[i]) commit(currentResults[i]);
          });
        });
      }

      input.addEventListener('input', () => {
        if (suppressNextInput) { suppressNextInput = false; return; }
        clearTimeout(debounce);
        const q = input.value.trim();
        if (q.length < 3) { closeSug(); return; }
        debounce = setTimeout(async () => {
          const results = await Maps.geocode(q);
          if (input.value.trim() !== q) return;
          renderSugs(results);
        }, 350);
      });

      document.addEventListener('mousedown', (ev) => {
        if (!sugBox.contains(ev.target) && ev.target !== input) closeSug();
      });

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
            commit(currentResults[activeIdx]);
          }
        } else if (ev.key === 'Escape') {
          closeSug();
        }
      });
    }
    wireSearch('qPickup', 'qPickupSugs', 'qPickupCoords', 'pickup');
    wireSearch('qDrop', 'qDropSugs', 'qDropCoords', 'drop');

    document.getElementById('quoteForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const weight = parseFloat(document.getElementById('qWeight').value);
      if (!state.pickup || !state.drop) {
        UI.toast('Pick both pickup and drop locations from the dropdown', 'err'); return;
      }
      if (!weight || weight <= 0) { UI.toast('Enter a valid weight', 'err'); return; }
      const btn = document.getElementById('qBtn');
      btn.disabled = true; btn.innerHTML = '<span class="sf-spinner"></span> Calculating…';
      try {
        const r = await API.post('shipments/quote', {
          pickupLat: state.pickup.lat,
          pickupLng: state.pickup.lng,
          dropLat: state.drop.lat,
          dropLng: state.drop.lng,
          weightKg: weight,
        });
        document.getElementById('quoteResult').innerHTML = `
          <div class="sf-card" style="background:var(--red-light);border-color:var(--red-tint);">
            <div class="sf-card-body">
              <div class="d-flex align-items-center justify-content-between">
                <div>
                  <small style="color:var(--mute);text-transform:uppercase;font-weight:600;letter-spacing:.06em;">Estimated freight</small>
                  <div style="font-size:2rem;font-weight:800;color:var(--red);">Rs. ${r.priceFormatted}</div>
                </div>
                <div style="text-align:right;font-size:.9rem;color:var(--ink-soft);">
                  <div><i class="fa-solid fa-route"></i> ${r.distanceKm} km</div>
                  <div><i class="fa-solid fa-weight-hanging"></i> ${r.weightKg} kg</div>
                </div>
              </div>
              <hr style="border-color:var(--red-tint);">
              <a href="#/new-shipment" class="btn btn-red w-100"><i class="fa-solid fa-arrow-right"></i> Book this shipment</a>
            </div>
          </div>
        `;
      } catch (err) {
        UI.toast(err.message || 'Could not calculate', 'err');
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-bolt"></i> Calculate freight';
      }
    });

    setTimeout(() => map.invalidateSize(), 100);
  },
};
