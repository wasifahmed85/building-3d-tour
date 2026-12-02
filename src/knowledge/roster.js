/**
 * Authorised employee roster, edited by MAKTECH in the admin dashboard (/admin/) and served by server/index.mjs.
 * Only entries marked "published" are ever delivered. Without the backend (static hosting) the list stays empty and the
 * tour falls back to anonymous role categories.
 */
export const roster = { list: [], byId: new Map() };

export async function loadRoster() {
  try {
    const r = await fetch('/api/employees', { cache: 'no-store' });
    if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) return roster.list;
    roster.list = await r.json();
    roster.byId = new Map(roster.list.map((e) => [e.id, e]));
  } catch { /* no backend: anonymous mode */ }
  return roster.list;
}

/** Submit a visitor enquiry (consent is mandatory). */
export async function submitEnquiry(data) {
  const r = await fetch('/api/visitors', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Could not send. Please email info@maktechgroup.com.');
  return true;
}
