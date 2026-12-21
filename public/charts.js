const COLOR = { ok: '#15803D', warn: '#B45309', bad: '#B91C1C', nodata: '#94A3B8', info: '#1D4ED8', green: '#108566' };
const arc = (pct, color, off = 25) => `<circle r="15.9155" cx="21" cy="21" fill="none" stroke="${color}" stroke-width="5" stroke-dasharray="${pct} ${100 - pct}" stroke-dashoffset="${off}"/>`;
const ring = (pct, color = COLOR.green) => `<svg class="ring" viewBox="0 0 42 42">${arc(100, '#E2E8F0')}${arc(Math.min(pct, 100), color)}<text x="21" y="24" text-anchor="middle">${num(Math.round(pct))}٪</text></svg>`;
function donut(parts) {
  const total = parts.reduce((a, p) => a + p[1], 0);
  let off = 25;
  const arcs = parts.map(([, v, c]) => { if (!v) return ''; const pct = v / total * 100, s = arc(pct, c, off); off -= pct; return s; }).join('');
  return `<div class="donut"><svg viewBox="0 0 42 42">${arc(100, '#E2E8F0')}${arcs}<text x="21" y="24" text-anchor="middle">${num(total)}</text></svg><ul>${parts.map(([n, v, c]) => `<li><i style="background:${c}"></i>${n}: ${num(v)}</li>`).join('')}</ul></div>`;
}
const bars = rows => rows.map(([label, value, max, color, text]) => `<div class="bar"><span>${label}</span><b>${text}</b><div><i style="width:${max ? Math.min(value / max * 100, 100) : 0}%;background:${color}"></i></div></div>`).join('') || '<p class="mute">داده‌ای نیست.</p>';
const columns = rows => `<div class="cols">${rows.map(([label, v, max]) => `<div><b>${num(v)}</b><i style="height:${max ? Math.min(v / max, 1) * 110 : 0}px"></i><small>${label}</small></div>`).join('') || '<p class="mute">داده‌ای نیست.</p>'}</div>`;
function line(history, target, small) {
  if (!history.length) return '<p class="mute">هنوز مقداری ثبت نشده.</p>';
  const all = [...history.map(m => m.value), ...(small ? [] : [target])], min = Math.min(...all) * .9, max = Math.max(...all) * 1.05 || 1;
  const x = i => history.length > 1 ? 6 + i * 388 / (history.length - 1) : 200, y = v => 94 - (v - min) / (max - min || 1) * 88;
  const pts = history.map((m, i) => x(i) + ',' + y(m.value)).join(' ');
  const svg = `<svg class="${small ? 'spark' : 'line'}" viewBox="0 0 400 100" preserveAspectRatio="none"><polygon fill="#DDF4EA" points="${x(0)},100 ${pts} ${x(history.length - 1)},100"/><polyline fill="none" stroke="${COLOR.green}" stroke-width="2" vector-effect="non-scaling-stroke" points="${pts}"/>${small ? '' : `<path d="M0 ${y(target)}H400" stroke="#64748B" stroke-dasharray="5" vector-effect="non-scaling-stroke"/>` + history.map((m, i) => `<rect x="${x(i) - 6}" width="12" height="100" fill="transparent"><title>${day(m.date)}: ${num(m.value)}</title></rect>`).join('')}</svg>`;
  return small ? svg : svg + `<div class="axis"><span>${day(history[0].date)}</span><span>خط‌چین: هدف ${num(target)}</span><span>${day(history.at(-1).date)}</span></div>`;
}
