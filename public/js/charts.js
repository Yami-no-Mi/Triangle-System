import { date, num, esc, empty } from './ui.js';

export const SERIES_COLORS = ['#B68BF1', '#56D6DF', '#F1D06D', '#78DBA9', '#79A7F2'];

export function attainment(kpi, actual) {
  if (actual == null || !Number.isFinite(Number(actual)) || !Number(kpi.target)) return null;
  const ratio = kpi.direction === 'down' ? Number(kpi.target) / Number(actual) : Number(actual) / Number(kpi.target);
  return Math.max(0, Math.min(500, ratio * 100));
}

// Smooth, shape-preserving cubic interpolation: the line reads as a signal without
// introducing exaggerated peaks between measured observations.
function smoothPath(points, tension = 0.72) {
  if (!points.length) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const low = Math.min(p1.y, p2.y);
    const high = Math.max(p1.y, p2.y);
    const clamp = value => Math.max(low, Math.min(high, value));
    const c1x = p1.x + (p2.x - p0.x) * tension / 6;
    const c1y = clamp(p1.y + (p2.y - p0.y) * tension / 6);
    const c2x = p2.x - (p3.x - p1.x) * tension / 6;
    const c2y = clamp(p2.y - (p3.y - p1.y) * tension / 6);
    path += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return path;
}

const shortMonth = iso => new Date(`${iso}T12:00:00`).toLocaleDateString('fa-IR', { month: 'short' });
const shortDate = iso => new Date(`${iso}T12:00:00`).toLocaleDateString('fa-IR', { day: 'numeric', month: 'short' });

export function trendChart(kpis, period = 365, hidden = []) {
  const cutoff = period === 'all' ? 0 : Date.now() - Number(period) * 864e5;
  const series = kpis.filter(k => k.target && Array.isArray(k.history) && k.history.some(m => Date.parse(`${m.date}T12:00:00`) >= cutoff)).slice(0, 5);
  if (!series.length) return empty('داده‌ی روند کافی نیست', 'برای نمایش روند، دست‌کم یک شاخص دارای هدف و سابقه‌ی ثبت لازم است.');
  const dates = [...new Set(series.flatMap(k => k.history.filter(m => Date.parse(`${m.date}T12:00:00`) >= cutoff).map(m => m.date)))].sort();
  if (!dates.length) return empty();
  const W = 860, H = 264, L = 46, R = 15, T = 16, B = 34, plotW = W - L - R, plotH = H - T - B;
  const allValues = series.flatMap(k => k.history.filter(m => dates.includes(m.date)).map(m => attainment(k, m.value))).filter(v => v != null);
  const maxY = Math.max(130, Math.ceil(Math.max(...allValues, 100) / 25) * 25);
  const x = index => dates.length === 1 ? L + plotW / 2 : L + index * plotW / (dates.length - 1);
  const y = value => T + plotH - (value / maxY) * plotH;
  const grid = Array.from({ length: 5 }, (_, i) => {
    const value = maxY * i / 4;
    const yy = y(value);
    return `<g><line x1="${L}" y1="${yy}" x2="${W-R}" y2="${yy}" stroke="rgba(196,201,232,.10)" stroke-dasharray="3 6"/><text x="${L-10}" y="${yy+3}" fill="#747991" font-size="10" text-anchor="end">${Math.round(value)}%</text></g>`;
  }).join('');
  const targetY = y(100);
  const targetLine = `<g class="chart-target-line"><line x1="${L}" y1="${targetY}" x2="${W-R}" y2="${targetY}" stroke="#E6D18A" stroke-opacity=".6" stroke-width="1.3" stroke-dasharray="5 5"/><text x="${W-R-2}" y="${targetY-7}" fill="#DCC577" text-anchor="end" font-size="9">هدف ۱۰۰٪</text></g>`;
  const xLabels = dates.map((d, i) => {
    const every = dates.length > 10 ? Math.ceil(dates.length / 7) : 1;
    if (i !== 0 && i !== dates.length - 1 && i % every !== 0) return '';
    const label = dates.length > 10 ? shortMonth(d) : shortDate(d);
    return `<text x="${x(i)}" y="${H-9}" text-anchor="middle" fill="#858aa2" font-size="10">${label}</text>`;
  }).join('');
  const paths = series.map((k, index) => {
    const color = SERIES_COLORS[index];
    const map = new Map(k.history.map(m => [m.date, Number(m.value)]));
    const points = dates.map((d, i) => ({ date: d, x: x(i), value: map.has(d) ? attainment(k, map.get(d)) : null }))
      .filter(p => p.value != null && Number.isFinite(p.value)).map(p => ({ ...p, y: y(p.value) }));
    if (!points.length) return '';
    const path = smoothPath(points);
    const fillPath = points.length > 1 ? `${path} L ${points.at(-1).x} ${T+plotH} L ${points[0].x} ${T+plotH} Z` : '';
    const detail = [k.category ? `دسته: ${k.category}` : '', k.description || '', k.direction === 'down' ? 'کاهش مقدار مطلوب است.' : 'افزایش مقدار مطلوب است.'].filter(Boolean).join(' · ');
    const latest = points.at(-1).value;
    const hiddenClass = hidden.includes(k.id) ? ' is-hidden' : '';
    return `<g class="trend-series${hiddenClass}" data-series-id="${esc(k.id)}" data-series-title="${esc(k.title)}" data-series-description="${esc(detail)}" data-series-latest="${num(latest)}٪" style="--series-color:${color}">
      ${fillPath ? `<path class="trend-area" d="${fillPath}" fill="url(#trend-fill-${index})"/>` : ''}
      <path class="trend-glow" d="${path}" fill="none" stroke="${color}" stroke-width="7" stroke-opacity=".14" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="trend-line" d="${path}" fill="none" stroke="${color}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="trend-hit" d="${path}" fill="none" stroke="transparent" stroke-width="19" stroke-linecap="round" pointer-events="stroke" tabindex="0" role="button" aria-label="${esc(k.title)}؛ ${esc(detail)}؛ آخرین تحقق ${num(latest)} درصد"/>
      <defs><linearGradient id="trend-fill-${index}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${color}" stop-opacity=".19"/><stop offset="100%" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    </g>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="روند تاریخی تحقق شاخص‌ها" preserveAspectRatio="none">${grid}${targetLine}${paths}${xLabels}</svg>`;
}

export function lineChart(history, target, direction = 'up', unit = '') {
  const rows = [...(history || [])].sort((a, b) => a.date.localeCompare(b.date));
  if (!rows.length) return empty('هنوز مقداری ثبت نشده', 'با ثبت اولین مقدار، روند این شاخص در این بخش نمایش داده می‌شود.');
  const W = 760, H = 222, L = 42, R = 12, T = 18, B = 30, PW = W-L-R, PH = H-T-B;
  const vals = rows.map(r => Number(r.value)).filter(Number.isFinite);
  const min = Math.min(...vals, Number(target) || 0) * .9;
  const max = Math.max(...vals, Number(target) || 0) * 1.08 || 1;
  const x = i => rows.length === 1 ? L + PW / 2 : L + i * PW / (rows.length-1);
  const y = v => T + PH - ((Number(v)-min)/(max-min || 1))*PH;
  const pts = rows.map((r,i) => ({ x: x(i), y: y(r.value), ...r }));
  const path = smoothPath(pts);
  const fill = `${path} L ${pts.at(-1).x} ${T+PH} L ${pts[0].x} ${T+PH} Z`;
  const targetMarkup = target == null ? '' : `<line x1="${L}" y1="${y(target)}" x2="${W-R}" y2="${y(target)}" stroke="#E8CD79" stroke-dasharray="5 5" stroke-opacity=".7"/><text x="${W-R}" y="${y(target)-7}" font-size="9" text-anchor="end" fill="#D9C275">هدف ${num(target)} ${esc(unit)}</text>`;
  const labels = `<text x="${L}" y="${H-7}" font-size="10" fill="#747991">${date(rows[0].date)}</text><text x="${W-R}" y="${H-7}" font-size="10" fill="#747991" text-anchor="end">${date(rows.at(-1).date)}</text>`;
  const grids = [0,.5,1].map(f => `<line x1="${L}" y1="${T+PH*f}" x2="${W-R}" y2="${T+PH*f}" stroke="rgba(196,201,232,.09)" stroke-dasharray="3 6"/>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="روند تاریخی ${esc(unit)}" preserveAspectRatio="none">${grids}${targetMarkup}<defs><linearGradient id="single-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#B68BF1" stop-opacity=".2"/><stop offset="100%" stop-color="#B68BF1" stop-opacity="0"/></linearGradient></defs><path d="${fill}" fill="url(#single-area)"/><path d="${path}" fill="none" stroke="#B68BF1" stroke-opacity=".18" stroke-width="7" stroke-linecap="round"/><path d="${path}" fill="none" stroke="#B68BF1" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>${labels}</svg>`;
}

export function donutChart(counts) {
  const values = [counts.ok || 0, counts.warn || 0, counts.bad || 0, counts.nodata || 0];
  const total = values.reduce((sum, value) => sum + value, 0);
  if (!total) return empty('هنوز شاخصی تعریف نشده', 'پس از تعریف شاخص‌ها، توزیع وضعیت در این نمودار قابل مشاهده است.');
  const colors = ['#7bdcae', '#e9c96f', '#ee8396', '#656b82'];
  const circumference = 2 * Math.PI * 37;
  let offset = 0;
  const arcs = values.map((value, i) => {
    const segment = circumference * value / total;
    const markup = value ? `<circle cx="50" cy="50" r="37" fill="none" stroke="${colors[i]}" stroke-width="9" stroke-dasharray="${segment} ${circumference-segment}" stroke-dashoffset="${-offset}" stroke-linecap="butt"><title>${num(value,0)} شاخص · ${num(value/total*100,0)}٪</title></circle>` : '';
    offset += segment;
    return markup;
  }).join('');
  const svg = `<svg class="donut-svg" viewBox="0 0 100 100" role="img" aria-label="توزیع وضعیت شاخص‌ها"><circle cx="50" cy="50" r="37" stroke="#292d40" stroke-width="9" fill="none"/><g transform="rotate(-90 50 50)">${arcs}</g><text x="50" y="47" class="donut-center">${num(total,0)}</text><text x="50" y="58" class="donut-sub">کل شاخص‌ها</text></svg>`;
  const names = ['محقق‌شده','در معرض خطر','بحرانی','بدون داده'];
  const legend = `<div class="donut-legend">${values.map((value,i) => {
    const percent = total ? value/total*100 : 0;
    return `<div class="donut-legend-row"><span class="donut-label"><i class="legend-dot" style="--legend:${colors[i]}"></i>${names[i]}</span><span class="donut-numbers"><strong class="num">${num(value,0)}</strong><small>${num(percent,0)}٪</small></span></div>`;
  }).join('')}</div>`;
  return `<div class="donut-wrap">${svg}${legend}</div><div class="donut-summary"><span>شاخص‌های محقق‌شده</span><strong>${num(values[0]/total*100,0)}٪</strong><i><b style="width:${Math.max(0,Math.min(100,values[0]/total*100))}%"></b></i></div>`;
}

export function rankingChart(rows, field = 'name') {
  if (!rows.length) return empty('تیمی برای مقایسه وجود ندارد', 'با اختصاص شاخص به اعضای تیم، رتبه‌بندی عملکرد نمایش داده می‌شود.');
  const max = Math.max(100, ...rows.map(x => Number(x.value) || 0));
  return `<div class="rank-list">${rows.map((row, i) => `<div class="rank-item"><span class="rank-name">${esc(row[field])}</span><div class="progress-track"><i class="progress-fill" style="width:${Math.max(0,Math.min(100,(row.value/max)*100))}%;background:${SERIES_COLORS[i%SERIES_COLORS.length]}"></i></div><b class="rank-value num">${row.value == null ? '—' : `${num(row.value)}٪`}</b></div>`).join('')}</div>`;
}

export function categoryBars(rows) {
  if (!rows.length) return empty('داده‌ی دسته‌بندی موجود نیست', 'برای تحلیل دسته‌ای، شاخص‌ها باید دسته و مقدار هدف داشته باشند.');
  const max = Math.max(100, ...rows.map(x => x.value));
  return `<div class="rank-list">${rows.map((row,i) => `<div class="rank-item"><span class="rank-name">${esc(row.name)}</span><div class="progress-track"><i class="progress-fill" style="width:${Math.min(100,row.value/max*100)}%;background:${SERIES_COLORS[i%SERIES_COLORS.length]}"></i></div><b class="rank-value num">${num(row.value)}٪</b></div>`).join('')}</div>`;
}

export function sparkline(values, color = '#B68BF1') {
  if (!values || values.length < 2) return '';
  const min = Math.min(...values), max = Math.max(...values), span = max-min || 1;
  const points = values.map((value,i) => ({ x: i*100/(values.length-1), y: 26-(value-min)/span*23 }));
  const path = smoothPath(points, .9);
  return `<svg class="metric-spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path d="${path}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
