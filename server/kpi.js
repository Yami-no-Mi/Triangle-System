// direction: up = more is better, down = less is better; warn = at-risk threshold (percent)
// kpi.js also contains the formula engine: arbitrary arithmetic expressions whose
// identifiers resolve to other KPIs (by id or title), enabling composite
// calculations over multiple KPIs / external values.

// ---------- attainment / status for a concrete actual value ----------
function evaluate({ target, direction, warn }, actual) {
  if (actual == null) return { actual: null, attainment: null, status: 'nodata' };
  if (typeof actual !== 'number' || !Number.isFinite(actual)) return { actual, attainment: null, status: 'nodata' };
  if (target == null) return { actual, attainment: null, status: 'ok' };
  const ratio = direction === 'down' ? (actual <= target ? Math.max(1, target / actual) : target / actual) : actual / target;
  const attainment = Math.round(Math.max(0, Math.min(ratio, 9.99)) * 1000) / 10;
  return { actual, attainment, status: ratio >= 1 ? 'ok' : ratio * 100 >= warn ? 'warn' : 'bad' };
}

// ---------- formula tokenizer ----------
const NUMRE = /^\d+(?:\.\d+)?/;
const IDENTRE = /^[A-Za-z_][A-Za-z0-9_]*/;
function tokenize(src) {
  const t = [], s = String(src).replace(/\s+/g, ' ').trim();
  let i = 0;
  while (i < s.length) {
    if (/\s/.test(s[i])) { i++; continue; }
    let m;
    if ((m = NUMRE.exec(s.slice(i))) !== null) { t.push({ t: 'n', v: +m[0] }); i += m[0].length; continue; }
    if ((m = IDENTRE.exec(s.slice(i))) !== null) { t.push({ t: 'i', v: m[0] }); i += m[0].length; continue; }
    if ('+-*/%^()'.includes(s[i])) { t.push({ t: 'o', v: s[i] }); i++; continue; }
    throw new Error('فرمول نامعتبر است');
  }
  return t;
}
// ---------- formula parser (recursive descent) ----------
function parse(src) {
  const t = tokenize(src), pos = { n: 0 };
  const peek = () => t[pos.n];
  function eat() { return t[pos.n++]; }
  function parseExpr() {
    let l = parseTerm();
    for (;;) { const o = peek(); if (o && o.t === 'o' && (o.v === '+' || o.v === '-')) { eat(); const r = parseTerm(); l = { k: 'bin', op: o.v, l, r }; } else return l; }
  }
  function parseTerm() {
    let l = parseUnary();
    for (;;) { const o = peek(); if (o && o.t === 'o' && (o.v === '*' || o.v === '/' || o.v === '%')) { eat(); const r = parseUnary(); l = { k: 'bin', op: o.v, l, r }; } else return l; }
  }
  function parseUnary() {
    const o = peek();
    if (o && o.t === 'o' && (o.v === '+' || o.v === '-')) { eat(); return { k: 'un', op: o.v, l: parseUnary() }; }
    return parsePow();
  }
  function parsePow() { const l = parsePrim(); const o = peek(); if (o && o.t === 'o' && o.v === '^') { eat(); return { k: 'bin', op: '^', l, r: parseUnary() }; } return l; }
  function parsePrim() {
    const o = peek();
    if (!o) throw new Error('فرمول ناقص است');
    if (o.t === 'n') { eat(); return { k: 'num', v: o.v }; }
    if (o.t === 'i') { eat(); return { k: 'var', v: o.v }; }
    if (o.v === '(') { eat(); const e = parseExpr(); const c = eat(); if (!c || c.v !== ')') throw new Error("توکن ')' ناقص است"); return e; }
    throw new Error('توکن نامعتبر در فرمول');
  }
  const ast = parseExpr();
  if (pos.n !== t.length) throw new Error('توکن اضافی در فرمول');
  return ast;
}
function applyOp(op, a, b) {
  switch (op) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    case '/': if (!b) throw new Error('تقسیم بر صفر'); return a / b;
    case '%': if (!b) throw new Error('تقسیم بر صفر'); return a % b;
    case '^': return Math.pow(a, b);
  }
  throw new Error('عملیات نامعتبر');
}
function evalAst(node, resolve) {
  if (node.k === 'num') return node.v;
  if (node.k === 'var') { const v = resolve(node.v); if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`مقدار «${node.v}» برای استفاده در فرمول عدد نیست`); return v; }
  if (node.k === 'un') { const v = evalAst(node.l, resolve); return node.op === '-' ? -v : v; }
  return applyOp(node.op, evalAst(node.l, resolve), evalAst(node.r, resolve));
}
function formulaValue(src, resolve) { return evalAst(parse(src), resolve); }
module.exports = { evaluate, formulaValue, parse };
