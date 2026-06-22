// Leaflet helpers — Pakistan-localized.
const Maps = (() => {
  const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
  const TILE_ATTR = '&copy; OpenStreetMap contributors';

  // Pakistan geographic center (approx.) and default zoom.
  const PK_CENTER = [30.3753, 69.3451];
  const PK_ZOOM = 5;

  function tile() {
    return L.tileLayer(TILE_URL, { attribution: TILE_ATTR, maxZoom: 18 });
  }

  function pin(kind) {
    const iconHtml = {
      pickup: '<div class="sf-pickup-marker"><i class="fa-solid fa-warehouse"></i></div>',
      drop:   '<div class="sf-drop-marker"><i class="fa-solid fa-flag-checkered"></i></div>',
      current:'<div class="sf-current-marker"><i class="fa-solid fa-truck-fast"></i></div>',
    }[kind] || '<div class="sf-pickup-marker"><i class="fa-solid fa-location-dot"></i></div>';
    return L.divIcon({
      html: iconHtml,
      iconSize: [32, 32],
      iconAnchor: [16, 32],
      className: '',
    });
  }

  // Reverse geocode using Nominatim. Returns address string.
  async function reverseGeocode(lat, lng) {
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`;
      const r = await fetch(url, { headers: { 'Accept-Language': 'en' } });
      const d = await r.json();
      return d.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    } catch (e) {
      return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    }
  }

  // Forward geocode via Nominatim — restricted to Pakistan.
  async function geocode(query) {
    if (!query || query.length < 3) return [];
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(query)}&limit=6&countrycodes=pk`;
      const r = await fetch(url, { headers: { 'Accept-Language': 'en' } });
      const d = await r.json();
      return d.map((x) => ({
        label: x.display_name,
        lat: parseFloat(x.lat),
        lng: parseFloat(x.lon),
      }));
    } catch (e) {
      return [];
    }
  }

  function init(elId, { center = PK_CENTER, zoom = PK_ZOOM } = {}) {
    const map = L.map(elId, { scrollWheelZoom: true }).setView(center, zoom);
    tile().addTo(map);
    return map;
  }

  function trackingMap(elId, { pickup, drop, current, checkpoints }) {
    const map = L.map(elId, { scrollWheelZoom: false }).setView(
      [parseFloat(pickup.lat), parseFloat(pickup.lng)], 6
    );
    tile().addTo(map);

    const pickupMarker = L.marker([parseFloat(pickup.lat), parseFloat(pickup.lng)], { icon: pin('pickup') })
      .addTo(map).bindPopup('<b>Pickup</b><br>' + (pickup.address || ''));
    const dropMarker = L.marker([parseFloat(drop.lat), parseFloat(drop.lng)], { icon: pin('drop') })
      .addTo(map).bindPopup('<b>Delivery</b><br>' + (drop.address || ''));

    const pickupLatLng = [parseFloat(pickup.lat), parseFloat(pickup.lng)];
    const dropLatLng = [parseFloat(drop.lat), parseFloat(drop.lng)];
    L.polyline([pickupLatLng, dropLatLng], {
      color: '#dc2626',
      weight: 3,
      opacity: 0.6,
      dashArray: '8 8',
    }).addTo(map);

    const markers = [pickupMarker, dropMarker];

    if (current && current.lat != null && current.lng != null) {
      const cur = L.marker([parseFloat(current.lat), parseFloat(current.lng)], { icon: pin('current') })
        .addTo(map).bindPopup('<b>Current location</b>');
      markers.push(cur);
    }

    if (checkpoints && checkpoints.length) {
      checkpoints.forEach((c) => {
        if (c.lat == null || c.lng == null) return;
        L.circleMarker([parseFloat(c.lat), parseFloat(c.lng)], {
          radius: 5,
          color: '#dc2626',
          fillColor: '#fff',
          fillOpacity: 1,
          weight: 2,
        }).addTo(map).bindPopup(
          '<b>' + (c.status || '').replace(/_/g, ' ') + '</b><br>' +
          (c.location_name ? UI.escapeHtml(c.location_name) + '<br>' : '') +
          '<small>' + UI.fmtDate(c.created_at) + '</small>'
        );
      });
    }

    const group = L.featureGroup(markers);
    map.fitBounds(group.getBounds().pad(0.3));
    return map;
  }

  return { init, tile, pin, reverseGeocode, geocode, trackingMap, PK_CENTER, PK_ZOOM };
})();
