export function kelvinToC(k) {
  return k - 273.15;
}

export function cToF(c) {
  return (c * 9/5) + 32;
}

export function fToC(f) {
  return (f - 32) * 5/9;
}

export function formatTemp(t) {
  return Math.round(t);
}

export function pickNoonForecast(list = []) {
  // pick one forecast each day around 12:00:00
  const byDate = {};
  list.forEach(item => {
    const [date, time] = item.dt_txt.split(' ');
    if (!byDate[date]) byDate[date] = [];
    byDate[date].push(item);
  });
  const days = Object.keys(byDate).slice(0, 5);
  return days.map(d => {
    const items = byDate[d];
    let idx = items.findIndex(i => i.dt_txt.includes('12:00:00'));
    if (idx === -1) idx = Math.floor(items.length/2);
    return items[idx];
  });
}