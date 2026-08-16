const KEY = 'pulsefit-data-v2';
const $ = id => document.getElementById(id);
const isoDate = date => new Date(date).toISOString().slice(0, 10);
const todayISO = isoDate(new Date());
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return isoDate(d); };
const defaults = { goals: { steps: 10000, calories: 600, minutes: 60 }, activities: [
  { id: 101, type: 'Walking', duration: 28, calories: 145, steps: 3260, distance: 2.4, note: 'Morning walk', time: '8:15 AM', date: todayISO },
  { id: 102, type: 'Strength training', duration: 42, calories: 310, steps: 0, distance: 0, note: 'Upper body session', time: '7:00 AM', date: todayISO },
  { id: 103, type: 'Running', duration: 31, calories: 370, steps: 4310, distance: 4.8, note: 'Easy evening run', time: '6:20 PM', date: daysAgo(1) },
  { id: 104, type: 'Cycling', duration: 45, calories: 340, steps: 0, distance: 12.6, note: 'Park ride', time: '7:15 AM', date: daysAgo(2) },
  { id: 105, type: 'Yoga', duration: 35, calories: 120, steps: 800, distance: 0.4, note: 'Recovery flow', time: '6:45 AM', date: daysAgo(3) }
]};
let data;
try { data = JSON.parse(localStorage.getItem(KEY)) || JSON.parse(localStorage.getItem('pulsefit-data-v1')) || defaults; } catch { data = defaults; }
data.activities = (data.activities || []).map(a => ({ ...a, date: a.date || todayISO }));
data.goals ||= defaults.goals;
function save() { localStorage.setItem(KEY, JSON.stringify(data)); }
function num(v) { return Math.round(v).toLocaleString('en-IN'); }
function pct(v, g) { return Math.min(100, Math.round((v / g) * 100)); }
function isSameDay(a, b) { return a === b; }
function startOfWeek() { const d = new Date(); const offset = (d.getDay() + 6) % 7; d.setDate(d.getDate() - offset); d.setHours(0, 0, 0, 0); return isoDate(d); }
function isThisWeek(date) { return date >= startOfWeek() && date <= todayISO; }
function totals(records = data.activities) { return records.reduce((sum, a) => ({ steps: sum.steps + (+a.steps || 0), calories: sum.calories + (+a.calories || 0), minutes: sum.minutes + (+a.duration || 0), distance: sum.distance + (+a.distance || 0) }), { steps: 0, calories: 0, minutes: 0, distance: 0 }); }
function todaysActivities() { return data.activities.filter(a => isSameDay(a.date, todayISO)); }
function setRing(id, value, color, track) { $(id).style.background = `conic-gradient(${color} ${value}%, ${track} 0)`; }
function render() {
  const t = totals(todaysActivities()), g = data.goals;
  $('stepsValue').textContent = num(t.steps); $('calorieValue').textContent = num(t.calories); $('minutesValue').textContent = num(t.minutes); $('distanceValue').textContent = t.distance.toFixed(1);
  $('stepsGoal').textContent = num(g.steps); $('calorieGoal').textContent = num(g.calories); $('minutesGoal').textContent = num(g.minutes);
  const metrics = [ ['steps', t.steps, g.steps, '#c8f649', '#eff2e6'], ['calorie', t.calories, g.calories, '#ff9d5c', '#fff0e6'], ['minutes', t.minutes, g.minutes, '#a78bfa', '#f0edff'] ];
  metrics.forEach(([key, value, goal, color, track]) => {
    const progress = pct(value, goal), label = key === 'calorie' ? 'Calories' : key[0].toUpperCase() + key.slice(1);
    $(key + 'Percent').textContent = progress + '%'; setRing(key + 'Ring', progress, color, track);
    $(key === 'calorie' ? 'goalCaloriesText' : `goal${label}Text`).textContent = `${num(value)} / ${num(goal)}${key === 'calorie' ? ' kcal' : key === 'minutes' ? ' min' : ''}`;
    $(key === 'calorie' ? 'goalCaloriesBar' : `goal${label}Bar`).style.width = progress + '%';
  });
  const achieved = metrics.filter(([, value, goal]) => value >= goal).length;
  $('goalsMessage').textContent = achieved ? `${achieved} of 3 goals achieved today!` : 'Keep moving — you’ve got this!';
  renderInsights(); renderActivities(); drawChart();
}
function renderInsights() {
  const activeDays = new Set(data.activities.filter(a => isThisWeek(a.date)).map(a => a.date)).size;
  $('consistencyValue').textContent = `${Math.round(activeDays / 7 * 100)}%`;
  $('consistencyMessage').textContent = activeDays ? `${activeDays} active ${activeDays === 1 ? 'day' : 'days'} in the last 7 days.` : 'Log a workout to get started.';
  const best = data.activities.reduce((top, a) => !top || +a.calories > +top.calories ? a : top, null);
  $('personalBest').textContent = best ? `${num(best.calories)} kcal` : '—';
  $('personalBestMessage').textContent = best ? `${best.type} · ${new Date(best.date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}` : 'Your achievements will appear here.';
  let streak = 0; for (let i = 0; i < 60; i++) { if (new Set(data.activities.map(a => a.date)).has(daysAgo(i))) streak++; else break; }
  $('streak').textContent = `${streak} ${streak === 1 ? 'day' : 'days'}`;
}
function activityIcon(type) { return ({ Walking: '🚶', Running: '🏃', Cycling: '🚴', 'Strength training': '🏋️', Yoga: '🧘' })[type] || '✦'; }
function renderActivities() {
  const filter = $('activityFilter').value;
  const records = data.activities.filter(a => filter === 'all' || (filter === 'today' && a.date === todayISO) || (filter === 'week' && isThisWeek(a.date))).sort((a, b) => `${b.date}${b.id}`.localeCompare(`${a.date}${a.id}`));
  $('activityList').innerHTML = records.length ? records.slice(0, 9).map(a => `<article class="activity-item"><div class="activity-symbol">${activityIcon(a.type)}</div><div><b>${escapeHtml(a.type)}</b><small>${a.duration} min · ${formatDate(a.date)}${a.note ? ` · ${escapeHtml(a.note)}` : ''}</small></div><span class="kcal">${num(a.calories)} kcal</span><button data-edit="${a.id}" aria-label="Edit ${escapeHtml(a.type)}">Edit</button></article>`).join('') : '<div class="empty">No activities in this view. Log one to keep your record growing.</div>';
  document.querySelectorAll('[data-edit]').forEach(btn => btn.onclick = () => openActivity(data.activities.find(a => a.id === +btn.dataset.edit)));
}
function escapeHtml(value) { const el = document.createElement('div'); el.textContent = value; return el.innerHTML; }
function formatDate(date) { return date === todayISO ? 'Today' : new Date(date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); }
function weekDates() { return Array.from({ length: 7 }, (_, i) => daysAgo(6 - i)); }
function drawChart() {
  const canvas = $('activityChart'), ctx = canvas.getContext('2d'), r = canvas.getBoundingClientRect(), dpr = devicePixelRatio || 1;
  canvas.width = r.width * dpr; canvas.height = r.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, metric = $('chartMetric').value, goal = metric === 'steps' ? data.goals.steps : metric === 'minutes' ? data.goals.minutes : data.goals.calories;
  const dates = weekDates(), vals = dates.map(date => totals(data.activities.filter(a => a.date === date))[metric === 'minutes' ? 'minutes' : metric]);
  const max = Math.max(goal, ...vals, 1) * 1.1, left = 35, bottom = H - 25, top = 12, step = (W - left - 9) / 6;
  ctx.font = '10px DM Sans'; ctx.fillStyle = '#a3aab6'; ctx.strokeStyle = '#edf0f4'; ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) { const y = top + i * (bottom - top) / 3; ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(W - 4, y); ctx.stroke(); ctx.fillText(num(max * (1 - i / 3)), 0, y + 3); }
  const points = vals.map((value, i) => [left + i * step, top + (bottom - top) * (1 - value / max)]);
  ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.lineTo(points[6][0], bottom); ctx.lineTo(left, bottom); ctx.closePath();
  const gradient = ctx.createLinearGradient(0, top, 0, bottom); gradient.addColorStop(0, '#d9f98a99'); gradient.addColorStop(1, '#f7fde900'); ctx.fillStyle = gradient; ctx.fill();
  ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.strokeStyle = '#9fcf22'; ctx.lineWidth = 2.5; ctx.stroke();
  points.forEach(([x, y]) => { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#9fcf22'; ctx.lineWidth = 2; ctx.stroke(); });
  dates.forEach((date, i) => { ctx.fillStyle = date === todayISO ? '#5d6b24' : '#a3aab6'; ctx.fillText(date === todayISO ? 'Today' : new Date(date + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short' }), left - 10 + i * step, H - 5); });
  const avg = vals.reduce((a, b) => a + b, 0) / 7; $('dailyAverage').textContent = `${num(avg)} ${metric === 'calories' ? 'kcal' : metric === 'steps' ? 'steps' : 'min'}`;
}
function openActivity(activity) {
  $('activityForm').reset(); $('activityId').value = activity?.id || ''; $('activityFormTitle').textContent = activity ? 'Edit activity' : 'Log an activity'; $('saveActivity').textContent = activity ? 'Update activity' : 'Save activity';
  ['Type', 'Duration', 'Calories', 'Steps', 'Distance', 'Date', 'Note'].forEach(field => { const input = $(`activity${field}`); const key = field.toLowerCase(); input.value = activity ? (activity[key] ?? '') : (field === 'Date' ? todayISO : ''); });
  $('logDialog').showModal();
}
function exportData() { const blob = new Blob([JSON.stringify({ ...data, exportedAt: new Date().toISOString() }, null, 2)], { type: 'application/json' }); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `pulsefit-backup-${todayISO}.json`; link.click(); URL.revokeObjectURL(link.href); }
function importData(file) { const reader = new FileReader(); reader.onload = () => { try { const imported = JSON.parse(reader.result); if (!imported.goals || !Array.isArray(imported.activities)) throw Error(); data = { goals: imported.goals, activities: imported.activities.map(a => ({ ...a, date: a.date || todayISO })) }; save(); render(); alert('Your PulseFit backup was imported successfully.'); } catch { alert('This does not appear to be a valid PulseFit backup file.'); } }; reader.readAsText(file); }
$('openLog').onclick = () => openActivity(); $('closeLog').onclick = () => $('logDialog').close();
$('activityForm').onsubmit = e => { e.preventDefault(); const id = +$('activityId').value; const activity = { id: id || Date.now(), type: $('activityType').value, duration: +$('activityDuration').value, calories: +$('activityCalories').value, steps: +$('activitySteps').value || 0, distance: +$('activityDistance').value || 0, date: $('activityDate').value, note: $('activityNote').value.trim(), time: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) }; if (id) data.activities = data.activities.map(a => a.id === id ? { ...a, ...activity, time: a.time } : a); else data.activities.push(activity); save(); $('logDialog').close(); render(); };
$('editGoals').onclick = () => { ['steps', 'calories', 'minutes'].forEach(key => $(`goal${key[0].toUpperCase() + key.slice(1)}`).value = data.goals[key]); $('goalsDialog').showModal(); }; $('closeGoals').onclick = () => $('goalsDialog').close();
$('goalsForm').onsubmit = e => { e.preventDefault(); data.goals = { steps: +$('goalSteps').value, calories: +$('goalCalories').value, minutes: +$('goalMinutes').value }; save(); $('goalsDialog').close(); render(); };
$('chartMetric').onchange = drawChart; $('activityFilter').onchange = renderActivities; $('exportData').onclick = exportData; $('importData').onchange = e => e.target.files[0] && importData(e.target.files[0]); $('viewAll').onclick = () => { $('activityFilter').value = 'all'; renderActivities(); $('activity').scrollIntoView({ behavior: 'smooth' }); }; window.onresize = drawChart; document.querySelector('.mobile-menu').onclick = () => document.querySelector('.sidebar').classList.toggle('open'); $('todayLabel').textContent = 'Today'; render();
