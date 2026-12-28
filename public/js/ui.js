export const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
export const num = (value, digits = 1) => value == null || !Number.isFinite(Number(value)) ? '—' : Number(value).toLocaleString('fa-IR', { maximumFractionDigits: digits });
export const date = value => value ? new Date(`${value}T12:00:00`).toLocaleDateString('fa-IR', { day: 'numeric', month: 'short' }) : '—';
export const fullDate = value => value ? new Date(`${value}T12:00:00`).toLocaleDateString('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' }) : '—';
export const today = () => new Date().toLocaleDateString('en-CA');
export const roleName = role => ({ owner: 'مالک شرکت', manager: 'مدیر تیم', employee: 'کارمند' })[role] || 'عضو';
export const statusName = status => ({ ok: 'محقق‌شده', warn: 'در معرض خطر', bad: 'بحرانی', nodata: 'بدون داده' })[status] || status;
export const taskStatusName = status => ({ todo: 'انجام‌نشده', doing: 'در حال انجام', done: 'انجام‌شده' })[status] || status;
export const priorityName = priority => ({ high: 'زیاد', mid: 'متوسط', low: 'کم' })[priority] || priority;
export const statusClass = status => ({ ok: 'status-ok', warn: 'status-warn', bad: 'status-bad', nodata: 'status-nodata' })[status] || '';
export const statusTag = status => `<span class="status ${statusClass(status)}">${esc(statusName(status))}</span>`;
export const initials = name => [...String(name || '?').trim()].slice(0, 2).join('');

const PATHS = {
  overview: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  kpi: '<path d="M4 19V5M4 19h17"/><path d="m7 15 4-5 3 2 6-7"/><path d="M17 5h3v3"/>',
  analytics: '<path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 6-7"/><path d="M17 6h3v3"/>',
  tasks: '<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M8 4V2m8 2V2M8 9h8M8 13h8m-8 4h5"/>',
  goals: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  team: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  hierarchy: '<circle cx="12" cy="5" r="3"/><circle cx="5" cy="19" r="3"/><circle cx="19" cy="19" r="3"/><path d="M12 8v5M5 16v-3h14v3"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.6.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.6-.9l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.9l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.6-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.6.9l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1 0 1.9Z" transform="translate(-1 -1)"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  logout: '<path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M7 17 17 7M7 7h10v10"/>',
  up: '<path d="m5 15 7-7 7 7"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
  alert: '<path d="M10.3 3.9 2.5 17.4A2 2 0 0 0 4.2 20h15.6a2 2 0 0 0 1.7-2.6L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 3h.01"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m12 12 6-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/>',
  edit: '<path d="m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2m3 0-1 15H6L5 6m4 4v7m6-7v7"/>',
  message: '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.5 9.4 9.4 0 0 1-4-.9L3 21l1.5-4A8.3 8.3 0 0 1 3 11.5 8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5Z"/><path d="M8 10h8m-8 4h5"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.3 1.8c-1.1 1.1-1.9 1.3-1.9 3M12 17h.01"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  filter: '<path d="M4 6h16M7 12h10m-7 6h4"/>',
  chevron: '<path d="m8 10 4 4 4-4"/>',
  trend: '<path d="m3 16 6-6 4 4 8-9"/><path d="M15 5h6v6"/>',
  spark: '<path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z"/><path d="m19 14 1 2.2 2 1-2 1-1 2.2-1-2.2-2-1 2-1 1-2.2Z"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  chart: '<path d="M4 19V5m0 14h17"/><rect x="7" y="11" width="3" height="5" rx=".5"/><rect x="13" y="7" width="3" height="9" rx=".5"/><rect x="19" y="4" width="2" height="12" rx=".5"/>',
  book: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5v-17Z"/><path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 6h8"/>',
  briefcase: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 12h18m-11 0v2h4v-2"/>',
  flag: '<path d="M5 21V4m0 0c6-4 8 4 15 0v11c-7 4-9-4-15 0"/>',
  refresh: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.5 9a7 7 0 0 1 12-2L20 12M4 12l2.5 5a7 7 0 0 0 12-2"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>'
};
export function icon(name, size = 18, extra = '') {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${PATHS[name] || PATHS.spark}</svg>`;
}
export function avatar(name, sizeClass = '') {
  return `<span class="member-avatar ${sizeClass}" aria-hidden="true">${esc(initials(name))}</span>`;
}
export function empty(title = 'هنوز داده‌ای ثبت نشده', description = 'با ثبت اطلاعات، تحلیل‌های این بخش نمایش داده می‌شوند.') {
  return `<div class="empty-state">${icon('chart', 28)}<strong>${esc(title)}</strong><p>${esc(description)}</p></div>`;
}
export function progress(value, color) {
  const width = Math.max(0, Math.min(Number(value) || 0, 100));
  return `<div class="progress-track"><i class="progress-fill" style="width:${width}%;${color ? `background:${color}` : ''}"></i></div>`;
}
export function selectOptions(items, selected, placeholder = 'انتخاب کنید') {
  return `<option value="">${esc(placeholder)}</option>${items.map(item => `<option value="${item.id}" ${String(item.id) === String(selected ?? '') ? 'selected' : ''}>${esc(item.title || item.name)}</option>`).join('')}`;
}
