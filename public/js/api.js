let pending = 0;
const busy = step => { pending += step; document.documentElement.toggleAttribute('data-busy', pending > 0); };

export async function api(path, method = 'GET', body) {
  let response;
  busy(1);
  try {
    response = await fetch('/api/' + path, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    throw new Error('ارتباط با سرور برقرار نشد. اتصال را بررسی و دوباره تلاش کنید.');
  } finally {
    busy(-1);
  }
  let data = {};
  try { data = await response.json(); } catch { /* Non-JSON error responses are handled below. */ }
  if (!response.ok) {
    const error = new Error(data.error || `درخواست با خطای ${response.status} روبه‌رو شد.`);
    error.status = response.status;
    throw error;
  }
  return data;
}
