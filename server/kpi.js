// direction: up = more is better, down = less is better; warn = at-risk threshold (percent)
function evaluate({ target, direction, warn }, actual) {
  if (actual == null) return { actual: null, attainment: null, status: 'nodata' };
  const ratio = direction === 'down' ? (actual <= target ? Math.max(1, actual ? target / actual : 1) : target / actual) : actual / target;
  const attainment = Math.round(Math.max(0, Math.min(ratio, 9.99)) * 1000) / 10;
  return { actual, attainment, status: ratio >= 1 ? 'ok' : ratio * 100 >= warn ? 'warn' : 'bad' };
}
module.exports = { evaluate };
