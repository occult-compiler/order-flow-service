
// API client — all fetch calls go through here.
const API = (() => {
  async function call(method, path, body) {
    const opts = {
      method,
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
    };
    if (body !== undefined) opts.body = JSON.stringify(body);
    const res = await fetch('api/' + path.replace(/^\//, ''), opts);
    const ct = res.headers.get('content-type') || '';
    const data = ct.includes('application/json') ? await res.json() : await res.text();
    if (!res.ok) {
      const err = new Error((data && data.message) || (data && data.error) || res.statusText);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  return {
    get:  (p)    => call('GET', p),
    post: (p, b) => call('POST', p, b || {}),
    put:  (p, b) => call('PUT', p, b || {}),
    del:  (p)    => call('DELETE', p),
  };
})();
