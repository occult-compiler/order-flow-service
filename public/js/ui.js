// UI helpers: toasts, modals, formatting (PKR-localized).
const UI = (() => {
  function toast(message, type = 'info', duration = 3500) {
    const host = document.getElementById('toastHost');
    if (!host) return;
    const icons = {
      ok: 'fa-circle-check',
      err: 'fa-circle-exclamation',
      info: 'fa-circle-info',
    };
    const el = document.createElement('div');
    el.className = 'sf-toast sf-toast-' + type;
    el.innerHTML =
      '<i class="fa-solid ' + (icons[type] || icons.info) + ' sf-toast-icon"></i>' +
      '<div class="sf-toast-body">' + escapeHtml(message) + '</div>';
    host.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity .25s';
      setTimeout(() => el.remove(), 280);
    }, duration);
  }

  function escapeHtml(s) {
    if (s === null || s === undefined) return '';
    return String(s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // Format paisa (1/100 PKR) as "Rs. 12,345.00"
  function money(paisa) {
    const n = (paisa || 0) / 100;
    return 'Rs. ' + n.toLocaleString('en-PK', {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2,
    });
  }
  // Back-compat alias
  function rupees(paisa) { return money(paisa); }

  function statusLabel(s) {
    return (s || '').replace(/_/g, ' ');
  }

  function relTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return 'just now';
    if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    if (diff < 604800) return Math.floor(diff / 86400) + 'd ago';
    return d.toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function fmtDate(iso) {
    if (!iso) return '';
    return new Date(iso).toLocaleString('en-PK', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  function loading(container) {
    container.innerHTML =
      '<div class="sf-loading"><div class="sf-spinner"></div><p class="mt-3">Loading…</p></div>';
  }

  function empty(container, { icon, title, message, action }) {
    container.innerHTML =
      '<div class="sf-empty">' +
      '<div class="sf-empty-icon"><i class="fa-solid ' + (icon || 'fa-inbox') + '"></i></div>' +
      '<h5>' + escapeHtml(title) + '</h5>' +
      '<p>' + escapeHtml(message || '') + '</p>' +
      (action ? action : '') +
      '</div>';
  }

  return { toast, escapeHtml, money, rupees, statusLabel, relTime, fmtDate, loading, empty };
})();
