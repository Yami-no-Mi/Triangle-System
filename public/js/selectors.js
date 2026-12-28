import { attainment } from './charts.js';

export function averageAttainment(kpis) {
  const values = kpis.map(k => ({ value: attainment(k, k.actual), weight: Number(k.weight) > 0 ? Number(k.weight) : 1 }))
    .filter(x => x.value != null && Number.isFinite(x.value));
  const totalWeight = values.reduce((sum, item) => sum + item.weight, 0);
  return totalWeight ? values.reduce((sum, item) => sum + item.value * item.weight, 0) / totalWeight : null;
}

export function statusCounts(kpis) {
  return kpis.reduce((counts, k) => { counts[k.status] = (counts[k.status] || 0) + 1; return counts; }, { ok: 0, warn: 0, bad: 0, nodata: 0 });
}

export function teamRanking(state) {
  return state.users.filter(user => user.role === 'employee' || user.role === 'manager').map(user => {
    const own = state.kpis.filter(k => k.owner_id === user.id);
    const average = averageAttainment(own);
    return { id: user.id, name: user.name, value: average, kpis: own.length, tasks: state.tasks.filter(t => t.owner_id === user.id).length };
  }).filter(user => user.value != null).sort((a,b) => b.value-a.value);
}

export function categoryRanking(kpis) {
  const buckets = new Map();
  for (const kpi of kpis) {
    const value = attainment(kpi, kpi.actual);
    if (value == null) continue;
    const key = kpi.category || 'بدون دسته';
    const bucket = buckets.get(key) || { name: key, total: 0, weight: 0 };
    const weight = Number(kpi.weight) > 0 ? Number(kpi.weight) : 1;
    bucket.total += value * weight; bucket.weight += weight;
    buckets.set(key, bucket);
  }
  return [...buckets.values()].map(bucket => ({ name: bucket.name, value: bucket.weight ? bucket.total/bucket.weight : null })).sort((a,b) => b.value-a.value);
}

export function insightItems(state) {
  const items = [];
  const critical = state.kpis.filter(k => k.status === 'bad');
  const atRisk = state.kpis.filter(k => k.status === 'warn');
  const overdue = state.tasks.filter(t => t.status !== 'done' && t.due < new Date().toLocaleDateString('en-CA'));
  const noData = state.kpis.filter(k => k.status === 'nodata');
  if (critical.length) items.push({ type: 'bad', title: `${critical.length} شاخص پایین‌تر از آستانه‌ی هشدار است`, detail: critical.slice(0,3).map(k => k.title).join('، ') });
  if (atRisk.length) items.push({ type: 'warn', title: `${atRisk.length} شاخص در محدوده‌ی ریسک قرار دارد`, detail: atRisk.slice(0,3).map(k => k.title).join('، ') });
  if (overdue.length) items.push({ type: 'bad', title: `${overdue.length} وظیفه از موعد خود عبور کرده است`, detail: overdue.slice(0,3).map(t => t.title).join('، ') });
  if (noData.length) items.push({ type: 'info', title: `${noData.length} شاخص هنوز مقدار ثبت‌شده ندارد`, detail: noData.slice(0,3).map(k => k.title).join('، ') });
  if (!items.length && state.kpis.length) items.push({ type: 'ok', title: 'در داده‌های فعلی هشدار عملکردی ثبت نشده است', detail: 'این ارزیابی فقط بر اساس آخرین مقادیر ثبت‌شده انجام شده است.' });
  return items;
}

export function upcomingTasks(tasks, days = 7) {
  const end = new Date(Date.now() + days*864e5).toLocaleDateString('en-CA');
  return tasks.filter(task => task.status !== 'done' && task.due >= new Date().toLocaleDateString('en-CA') && task.due <= end).sort((a,b) => a.due.localeCompare(b.due));
}

export function overdueTasks(tasks) {
  const today = new Date().toLocaleDateString('en-CA');
  return tasks.filter(task => task.status !== 'done' && task.due < today).sort((a,b) => a.due.localeCompare(b.due));
}
