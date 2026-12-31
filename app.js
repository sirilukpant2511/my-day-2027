'use strict';
/* วันของฉัน 2027 — บันทึกอยู่ใน localStorage และรูปอยู่ใน IndexedDB ของเครื่องนี้ ไม่ถูกส่งออกไปไหน */

const KEY = 'my2027.v1';
const VERSION = 5; // ให้ตรงกับเลขใน sw.js
const AREAS = {
  work: { n: 'งาน', c: 'var(--work)', q: ['วันนี้งานอะไรคืบหน้าบ้าง', 'งานชิ้นไหนที่ภูมิใจ หรือติดขัดตรงไหน', 'ถ้าทำวันนี้ใหม่ได้ จะทำงานต่างไปยังไง'] },
  self: { n: 'เรื่องส่วนตัว', c: 'var(--self)', q: ['วันนี้ใช้เวลากับใคร หรือทำอะไรให้ตัวเองบ้าง', 'มีช่วงเวลาไหนของวันนี้ที่อยากจำไว้', 'ครอบครัว เพื่อน บ้าน เงิน มีอะไรอยากจดไหม'] },
  grow: { n: 'พัฒนาตัวเอง', c: 'var(--grow)', q: ['วันนี้ได้เรียนรู้อะไรใหม่', 'อ่าน ฟัง หรือฝึกอะไรไปบ้าง', 'วันนี้เก่งขึ้นจากเมื่อวานเรื่องไหน'] },
  mind: { n: 'สุขภาพใจ', c: 'var(--mind)', q: ['ตอนนี้ในใจรู้สึกอะไรอยู่ เพราะอะไร', 'มีเรื่องไหนที่อยากวางลงก่อนนอน', 'วันนี้อะไรทำให้ใจเบาขึ้น หรือหนักขึ้น'] },
};
const MOODS = { 5: 'สดใส', 4: 'ดี', 3: 'เฉยๆ', 2: 'หม่นๆ', 1: 'พายุเข้า' };
const RATE = ['', 'แย่', 'ไม่ค่อยดี', 'กลางๆ', 'ดี', 'ดีมาก'];
const LEVEL = ['', 'น้อยมาก', 'น้อย', 'ปานกลาง', 'มาก', 'มากที่สุด'];
const HCOL = [['#f0907a', '#f9c2aa'], ['#f2be45', '#f9e08f'], ['#74bd8a', '#bfe5c2'], ['#7ba6f0', '#b5d0fa'], ['#a78cee', '#d2c2fb'], ['#f297bf', '#fbcfe1'], ['#6fcfca', '#c2efeb'], ['#f5aa66', '#fbdcb2']];
const tint = i => `--a:${HCOL[i % 8][0]};--b:${HCOL[i % 8][1]}`;
const TH_M = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

/* ---------- วันที่ ---------- */
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const add = (s, n) => { const d = toD(s); d.setDate(d.getDate() + n); return iso(d); };
const now = () => iso(new Date());
const fmt = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => toD(s).toLocaleDateString('th-TH-u-ca-gregory', o);
const short = s => { const d = toD(s); return `${d.getDate()} ${TH_M[d.getMonth()]}`; };

/* ---------- ข้อมูล ---------- */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const fresh = () => ({
  v: 1, name: '', days: {}, goals: [], lastBackup: '',
  habits: [['🌿', 'เดินหรือออกกำลังกาย'], ['💧', 'ดื่มน้ำ 2 ลิตร'], ['📖', 'อ่านหนังสือ 10 หน้า'], ['🧘', 'หายใจลึกๆ 5 นาที'], ['📵', 'วางมือถือก่อนนอน'], ['😴', 'เข้านอนก่อน 5 ทุ่ม']]
    .map(([icon, name], i) => ({ id: 'h' + i, icon, name, since: '2000-01-01' })),
});
const valid = d => d && typeof d === 'object' && d.days && typeof d.days === 'object' && !Array.isArray(d.days) && Array.isArray(d.habits) && Array.isArray(d.goals);
let S;
try {
  const raw = localStorage.getItem(KEY);
  S = raw ? JSON.parse(raw) : fresh();
  if (!valid(S)) throw 0;
} catch (e) {
  // เก็บของเดิมไว้ก่อนเสมอ เผื่อกู้คืน
  const raw = localStorage.getItem(KEY);
  if (raw) localStorage.setItem(KEY + '.broken', raw);
  S = fresh();
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { toast('บันทึกไม่สำเร็จ พื้นที่ในเครื่องอาจเต็ม'); }
}
const peek = s => S.days[s] || {};
const day = s => S.days[s] || (S.days[s] = {});
const area = (d, k) => (d.a && d.a[k]) || {};
const hasData = d => !!(d.mood || (d.moments || []).length || d.thanks || d.sleep || d.energy || d.stress || Object.values(d.a || {}).some(x => x.t || x.r)
  || Object.keys(d.hab || {}).length || Object.keys(d.goal || {}).length || (d.top || []).some(t => t && t.t));
const habitsOn = s => S.habits.filter(h => (h.since <= s && (!h.end || h.end > s)) || (peek(s).hab || {})[h.id]);
const topOf = s => [0, 1, 2].map(i => (peek(s).top || [])[i] || { t: '', d: 0 });
function streak(id, s) {
  const did = x => (peek(x).hab || {})[id];
  let n = 0, x = did(s) ? s : add(s, -1);
  while (did(x)) { n++; x = add(x, -1); }
  return n;
}

/* ---------- เป้าหมาย: ทุกครั้งที่กด "ทำแล้ว" นับเป็น 1 จากจำนวนครั้งทั้งหมดในช่วงเวลา ---------- */
function migrate() {
  // ช่อง "สรุปหนึ่งประโยค" เดิม กลายเป็นโพสต์ที่ไม่มีเวลา
  Object.values(S.days).forEach(d => { if (d.line) (d.moments = d.moments || []).unshift({ id: uid(), at: '', x: d.line }); delete d.line; });
  S.goals = S.goals.filter(g => g.len || g.name.trim() || (g.steps || []).some(x => x.t.trim())); // ทิ้งการ์ดว่างจากเวอร์ชันแรก
  S.goals.forEach(g => {
    g.steps = g.steps || [];
    if (g.len) return;
    // เวอร์ชันแรกยังไม่มีกำหนดเวลา และบางคนพิมพ์ชื่อเป้าหมายไว้ในช่องก้าวที่ 1
    if (!g.name.trim() && g.steps[0]?.t.trim()) g.name = g.steps.shift().t;
    g.steps = g.steps.filter(x => x.t.trim());
    Object.assign(g, { len: 6, unit: 'm', freq: 7, start: now(), setup: true });
  });
}
const gap = (a, b) => Math.round((toD(b) - toD(a)) / 864e5);
function plan(g) {
  const len = Math.min(g.unit === 'y' ? 30 : 360, Math.max(1, parseInt(g.len) || 1)), [y, m, d] = g.start.split('-').map(Number);
  const mm = m - 1 + len * (g.unit === 'y' ? 12 : 1), last = new Date(y, mm + 1, 0).getDate();
  const end = add(iso(new Date(y, mm, Math.min(d, last))), -1), total = Math.max(1, Math.round((gap(g.start, end) + 1) * g.freq / 7));
  const n = Object.keys(S.days).filter(k => k >= g.start && k <= end && (S.days[k].goal || {})[g.id]).length;
  return { end, total, n, per: 100 / total, pct: Math.min(100, n / total * 100) };
}
const pf = (v, per) => String(+v.toFixed(per < .5 ? 2 : 1));
const goalsOn = s => S.goals.filter(g => !g.setup && g.start <= s && s <= plan(g).end);
function weekCount(g, s) { // จันทร์–อาทิตย์
  const mon = add(s, -((toD(s).getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => add(mon, i)).filter(k => (peek(k).goal || {})[g.id]).length;
}
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;

/* ---------- รูป ---------- */
const urls = new Map(); // id รูป -> object URL
let dbp;
const db = () => dbp || (dbp = new Promise((ok, no) => {
  const r = indexedDB.open('my2027', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('photos');
  r.onsuccess = () => ok(r.result); r.onerror = () => { dbp = null; no(r.error); };
}));
// เก็บเป็น ArrayBuffer เพราะ Safari บางรุ่นมีปัญหากับ Blob ใน IndexedDB
const photos = (mode, fn) => db().then(d => new Promise((ok, no) => {
  const t = d.transaction('photos', mode), r = fn(t.objectStore('photos'));
  t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error);
}));
const putPhoto = async (id, blob) => { const buf = await blob.arrayBuffer(); await photos('readwrite', o => o.put(buf, id)); };
const getPhoto = async id => { const b = await photos('readonly', o => o.get(id)); return b && new Blob([b], { type: 'image/jpeg' }); };
const photoIds = () => Object.values(S.days).flatMap(d => (d.moments || []).map(m => m.p).filter(Boolean));
async function shrink(file) { // ย่อรูป และตัดข้อมูลตำแหน่งที่ฝังมาออก
  const u = URL.createObjectURL(file);
  try {
    const im = new Image(); im.src = u; await im.decode();
    const k = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    return await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('encode')), 'image/jpeg', .8));
  } finally { URL.revokeObjectURL(u); }
}
function hydrate() {
  app.querySelectorAll('img[data-p]:not([src])').forEach(async im => {
    const id = im.dataset.p;
    try {
      if (!urls.has(id)) { const b = await getPhoto(id); if (!b) throw 0; if (!urls.has(id)) urls.set(id, URL.createObjectURL(b)); }
      im.src = urls.get(id);
    } catch (e) { im.closest('button').outerHTML = '<p class="muted">เปิดรูปนี้ไม่ได้</p>'; }
  });
}
const clock = () => new Date().toTimeString().slice(0, 5);
const moments = s => [...(peek(s).moments || [])].sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
const photoTag = m => m.p ? `<button class="ph" data-act="view" data-v="${m.p}" aria-label="ดูรูปเต็ม"><img data-p="${m.p}" ${urls.has(m.p) ? `src="${urls.get(m.p)}"` : ''} alt="รูปเวลา ${m.at || 'ไม่ระบุ'}"></button>` : '';

/* ---------- สรุป ---------- */
function summarize(s) {
  const d = peek(s);
  if (!hasData(d)) return null;
  const title = { 5: 'วันที่ฟ้าสดใส', 4: 'วันที่ดีอีกวันหนึ่ง', 3: 'วันธรรมดาที่ผ่านไปได้', 2: 'วันที่ฟ้าหม่นหน่อย', 1: 'วันที่พายุเข้า แต่คุณก็ผ่านมาได้' }[d.mood] || 'บันทึกของวันนี้';
  const rated = Object.keys(AREAS).filter(k => area(d, k).r).map(k => [k, area(d, k).r]).sort((a, b) => b[1] - a[1]);
  const say = [];
  if (rated.length > 1) {
    const hi = rated[0], lo = rated[rated.length - 1];
    if (hi[1] === lo[1]) say.push(`ทุกด้านที่ให้คะแนนอยู่ในระดับ${RATE[hi[1]]}เท่ากัน`);
    else say.push(`ด้านที่ไปได้ดีที่สุดคือ${AREAS[hi[0]].n}` + (lo[1] <= 2 ? ` ส่วน${AREAS[lo[0]].n}ยังหนักอยู่` : ''));
  }
  const past = [];
  for (let i = 1; i <= 7; i++) if (peek(add(s, -i)).mood) past.push(peek(add(s, -i)).mood);
  if (d.mood && past.length >= 3) {
    const diff = d.mood - avg(past);
    say.push(diff >= .75 ? 'อารมณ์ดีกว่าช่วงสัปดาห์ที่ผ่านมา' : diff <= -.75 ? 'อารมณ์ต่ำกว่าช่วงสัปดาห์ที่ผ่านมา' : 'อารมณ์ใกล้เคียงกับช่วงสัปดาห์ที่ผ่านมา');
  }
  const facts = [], hs = habitsOn(s), hd = hs.filter(h => (d.hab || {})[h.id]).length, tops = topOf(s).filter(t => t.t.trim());
  if (tops.length) facts.push(['สิ่งสำคัญ', `${tops.filter(t => t.d).length}/${tops.length}`]);
  if ((d.moments || []).length) facts.push(['โพสต์', d.moments.length]);
  const gs = goalsOn(s);
  if (gs.length) facts.push(['เป้าหมาย', `${gs.filter(g => (d.goal || {})[g.id]).length}/${gs.length}`]);
  if (hs.length) facts.push(['นิสัย', `${hd}/${hs.length}`]);
  if (d.sleep) facts.push(['นอน', `${d.sleep} ชม.`]);
  if (d.energy) facts.push(['พลัง', LEVEL[d.energy]]);
  if (d.stress) facts.push(['ความเครียด', LEVEL[d.stress]]);

  let next = '';
  const left = tops.filter(t => !t.d);
  const best = hs.map(h => [h, (d.hab || {})[h.id] ? streak(h.id, s) : 0]).sort((a, b) => b[1] - a[1])[0];
  if (d.stress >= 4) next = 'วันนี้เครียดมาก พรุ่งนี้ลองกันเวลาว่างสัก 10 นาทีไว้พักจริงๆ';
  else if (d.sleep && d.sleep < 6) next = 'เมื่อคืนนอนน้อย คืนนี้ลองเข้านอนเร็วขึ้นอีกนิด';
  else if (left.length) next = `ยังค้างอยู่: ${left.map(t => t.t.trim()).join(', ')}`;
  else if (best && best[1] >= 3) next = `ทำ "${best[0].name}" ต่อเนื่องมา ${best[1]} วันแล้ว`;
  return { title, say: say.join(' · '), facts, next, areas: Object.keys(AREAS).filter(k => area(d, k).t || area(d, k).r) };
}
function summaryHTML(s, full) {
  const r = summarize(s), d = peek(s);
  if (!r) return `<p class="muted">ยังไม่มีบันทึกของวันนี้ เลือกอารมณ์หรือเขียนสักบรรทัด แล้วสรุปจะขึ้นที่นี่</p>`;
  return `<p class="big">${r.title}</p>${r.say ? `<p class="muted">${r.say}</p>` : ''}
    ${r.areas.length ? `<ul>${r.areas.map(k => { const a = area(d, k); return `<li style="--c:${AREAS[k].c}"><span class="dot"></span><div><b>${AREAS[k].n}</b>${a.r ? ` <span class="muted">${RATE[a.r]}</span>` : ''}${a.t ? `<p>${esc(a.t)}</p>` : ''}</div></li>`; }).join('')}</ul>` : ''}
    ${full && moments(s).length ? `<div class="tl">${moments(s).map(m => `<div class="mo"><time>${m.at || '–'}</time><div>${m.x ? `<p>${esc(m.x)}</p>` : ''}${photoTag(m)}</div></div>`).join('')}</div>` : ''}
    ${d.thanks ? `<p style="margin-top:12px"><span class="muted">ขอบคุณ</span> ${esc(d.thanks)}</p>` : ''}
    ${r.facts.length ? `<div class="facts">${r.facts.map(f => `<span>${f[0]} <b>${f[1]}</b></span>`).join('')}</div>` : ''}
    ${r.next ? `<p class="next">${esc(r.next)}</p>` : ''}`;
}
function plain(s) {
  const d = peek(s), r = summarize(s);
  if (!r) return '';
  return [`## ${fmt(s, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`,
    d.mood && `อารมณ์: ${MOODS[d.mood]} (${d.mood}/5)`, ...moments(s).map(m => `${m.at || 'ไม่ระบุเวลา'} ${m.x || ''}${m.p ? ' [มีรูป]' : ''}`),
    ...Object.keys(AREAS).map(k => { const a = area(d, k); return (a.t || a.r) && `${AREAS[k].n}${a.r ? ` (${a.r}/5)` : ''}: ${a.t || '-'}`; }),
    d.thanks && `สิ่งที่ขอบคุณ: ${d.thanks}`, r.facts.map(f => f.join(' ')).join(', ')].filter(Boolean).join('\n');
}
function copyForClaude(dates) {
  const body = dates.map(plain).filter(Boolean).join('\n\n');
  if (!body) return toast('ยังไม่มีบันทึกให้คัดลอก');
  const ask = dates.length > 1
    ? 'นี่คือบันทึกประจำวันของฉัน ช่วยสรุปช่วงนี้ทั้งเรื่องงาน เรื่องส่วนตัว การพัฒนาตัวเอง และสุขภาพใจ บอกรูปแบบที่เห็นซ้ำๆ และแนะนำสิ่งเล็กๆ ที่ควรลองทำต่อ 3 ข้อ โดยไม่ตัดสินหรือวินิจฉัย'
    : 'นี่คือบันทึกวันนี้ของฉัน ช่วยสรุปว่าวันนี้เป็นอย่างไร สะท้อนสิ่งที่ฉันอาจมองข้าม และแนะนำสิ่งเล็กๆ หนึ่งอย่างสำหรับพรุ่งนี้ โดยไม่ตัดสินหรือวินิจฉัย';
  navigator.clipboard.writeText(ask + '\n\n' + body).then(() => toast('คัดลอกแล้ว เปิดแอป Claude แล้ววางได้เลย'), () => toast('คัดลอกไม่สำเร็จ'));
}
// อารมณ์ต่ำติดกัน 3 วันล่าสุดที่บันทึก (ภายในสัปดาห์นี้)
function needsCare() {
  const m = [];
  for (let i = 0; i < 7 && m.length < 3; i++) { const v = peek(add(now(), -i)).mood; if (v) m.push(v); }
  return m.length === 3 && m.every(v => v <= 2);
}

/* ---------- ไอคอน ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CLOUD = 'M14 37a8.500 8.500 0 0 1 .8-17 12 12 0 0 1 22.600-1.600A9.500 9.500 0 0 1 36.500 37z';
function moodIcon(m) {
  const sun = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#gSun)"/>`;
  const rays = Array.from({ length: 8 }, (_, i) => `<path d="M24 3.500v5" transform="rotate(${i * 45} 24 24)" stroke="#F4B32E" stroke-width="3" stroke-linecap="round"/>`).join('');
  const cloud = f => `<path d="${CLOUD}" fill="${f}" stroke="#7f8ea6" stroke-opacity=".45"/>`;
  const drop = x => `<path d="M${x} 40l-2 5" stroke="#4d86c9" stroke-width="2.600" stroke-linecap="round"/>`;
  const g = {
    5: rays + sun(24, 24, 11.5), 4: sun(31, 16, 9.5) + cloud('url(#gC4)'), 3: cloud('url(#gC3)'),
    2: cloud('url(#gC2)') + drop(17) + drop(25) + drop(33), 1: cloud('url(#gC1)') + '<path d="M26 31l-6 8h5l-2 7 8-10h-5l2-5z" fill="#F4B32E"/>',
  }[m];
  return `<svg viewBox="0 0 48 48" aria-hidden="true">${g}</svg>`;
}
const I = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const NAV = [
  ['today', 'วันนี้', I('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>')],
  ['cal', 'ปฏิทิน', I('<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>')],
  ['stats', 'ภาพรวม', I('<path d="M4 17l5-6 4 3 7-8"/><path d="M4 21h16"/>')],
  ['goals', 'เป้าหมาย', I('<path d="M6 21V4M6 5h11l-2.500 4L17 13H6"/>')],
  ['set', 'ตั้งค่า', I('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>')],
];

/* ---------- หน้าจอ ---------- */
let view = 'today', cur = now(), lastToday = cur, topTab = 0, editing = false, month = cur.slice(0, 7), pick = cur, range = 7;
let year = Math.max(2027, new Date().getFullYear()), installEvt = null, gEdit = null;
const app = document.getElementById('app'), $ = q => app.querySelector(q);

const rateRow = (path, val, label, words, c) => `<div class="rate" style="--c:${c}" role="group" aria-label="${label}"><span>${label}${val ? ` · ${words[val]}` : ''}</span>${[1, 2, 3, 4, 5].map(i =>
  `<button data-act="rate" data-path="${path}" data-v="${i}" class="${val >= i ? 'on' : ''}" aria-label="${words[i]}" aria-pressed="${val === i}"></button>`).join('')}</div>`;

function installCard() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (standalone || !matchMedia('(pointer: coarse)').matches) return '';
  const ios = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
  return `<section class="card wide"><h2>ติดตั้งเป็นแอปก่อนเริ่มบันทึก</h2>
    <p>${ios ? 'เปิดหน้านี้ใน Safari กดปุ่มแชร์ (บางรุ่นอยู่ในเมนู ⋯) แล้วเลือก “เพิ่มไปยังหน้าจอโฮม”' : 'กดเมนู ⋮ ของ Chrome แล้วเลือก “เพิ่มลงในหน้าจอหลัก”'} จากนั้นเปิดจากไอคอนทุกครั้ง เพราะข้อมูลที่เขียนในเบราว์เซอร์อาจไม่ตามไปในแอป</p>
    ${installEvt ? '<div class="btns"><button class="btn" data-act="install">ติดตั้ง</button></div>' : ''}</section>`;
}
function viewToday() {
  const d = peek(cur), t = now(), rel = cur === t ? 'วันนี้' : cur === add(t, -1) ? 'เมื่อวาน' : cur === add(t, 1) ? 'พรุ่งนี้' : cur.slice(0, 4);
  const hr = new Date().getHours(), hi = hr < 11 ? 'อรุณสวัสดิ์' : hr < 17 ? 'สวัสดี' : 'สวัสดีตอนเย็น';
  const tDay = add(cur, topTab), tops = topOf(tDay), carry = topOf(add(cur, -1)).filter(x => x.t && !x.d);
  const canCarry = !topTab && carry.length && tops.every(x => !x.t);
  const hs = habitsOn(cur), done = hs.filter(h => (d.hab || {})[h.id]).length, qi = toD(cur).getDate();
  return `<header class="top"><div><p class="muted">${rel}${cur === t ? ` · ${hi}${S.name ? ' ' + esc(S.name) : ''}` : ''}</p><h1>${fmt(cur)}</h1></div>
    ${cur !== t ? '<button class="link" data-act="goto-today">กลับวันนี้</button>' : ''}
    <button class="ic" data-act="day" data-v="-1" aria-label="วันก่อนหน้า">‹</button><button class="ic" data-act="day" data-v="1" aria-label="วันถัดไป">›</button></header>
  <div class="grid two">${installCard()}
  ${cur === t && needsCare() ? `<section class="card care wide"><h2>ช่วงนี้หนักหน่อยนะ</h2><p>หลายวันมานี้ใจดูไม่ค่อยสบาย ลองคุยกับคนที่ไว้ใจ หรือโทรสายด่วนสุขภาพจิต <a href="tel:1323">1323</a> ได้ฟรีตลอด 24 ชั่วโมง</p></section>` : ''}
  <section class="card"><h2>วันนี้ฟ้าในใจเป็นแบบไหน</h2><div class="moods">${[5, 4, 3, 2, 1].map(m => `<button data-act="mood" data-v="${m}" aria-pressed="${d.mood === m}">${moodIcon(m)}${MOODS[m]}</button>`).join('')}</div>
${composer()}</section>
  <section class="card"><div class="row"><h2>${cur === t ? 'เป้าหมายของวันนี้' : 'เป้าหมายของวัน'}</h2><button class="link" data-nav="goals">ดูทั้งหมด</button></div>${goalRows()}</section>
  <section class="card wide"><div class="row"><h2>3 สิ่งสำคัญ</h2><div class="seg">${['วันนี้', 'พรุ่งนี้'].map((n, i) => `<button data-act="toptab" data-v="${i}" aria-pressed="${topTab === i}">${cur === t ? n : ['วันนั้น', 'วันถัดไป'][i]}</button>`).join('')}</div></div>
    ${tops.map((x, i) => `<div class="task ${x.d ? 'done' : ''}" style="${tint([0, 4, 3][i])}"><button class="check" data-act="top" data-v="${i}" aria-pressed="${!!x.d}" aria-label="ทำข้อ ${i + 1} เสร็จแล้ว">${x.d ? '✓' : i + 1}</button><input type="text" data-top="${i}" value="${esc(x.t)}" placeholder="${['เรื่องที่ต้องเสร็จให้ได้', 'เรื่องถัดมา', 'ถ้ามีแรงเหลือ'][i]}" aria-label="สิ่งสำคัญข้อ ${i + 1}"></div>`).join('')}
    ${canCarry ? `<button class="link" data-act="carry">ยกที่ค้างจากวันก่อนมา ${carry.length} ข้อ</button>` : ''}</section>
  <section class="card wide"><div class="row"><h2>นิสัยประจำวัน</h2><div>${editing ? '' : `<span class="muted">${done}/${hs.length} </span>`}<button class="link" data-act="edit">${editing ? 'เสร็จแล้ว' : 'แก้ไข'}</button></div></div>
    ${editing ? S.habits.filter(h => !h.end).map(h => `<div class="hedit"><input type="text" data-hi="${h.id}" value="${esc(h.icon)}" aria-label="อีโมจิ"><input type="text" data-hn="${h.id}" value="${esc(h.name)}" aria-label="ชื่อนิสัย"><button class="ic" data-act="hdel" data-v="${h.id}" aria-label="เอา ${esc(h.name)} ออก">×</button></div>`).join('') + '<button class="btn soft" data-act="hadd">เพิ่มนิสัย</button>'
    : hs.length ? `<div class="habits">${hs.map(h => { const c = HCOL[S.habits.indexOf(h) % 8], on = !!(d.hab || {})[h.id], n = streak(h.id, cur); return `<button class="habit" style="--a:${c[0]};--b:${c[1]}" data-act="habit" data-v="${h.id}" aria-pressed="${on}"><span class="em">${esc(h.icon)}</span><b>${esc(h.name)}</b><small>${n ? `ต่อเนื่อง ${n} วัน` : 'เริ่มวันนี้ได้เลย'}</small><i>${on ? '✓' : ''}</i></button>`; }).join('')}</div>` : '<p class="muted">ยังไม่มีนิสัย กดแก้ไขเพื่อเพิ่ม</p>'}</section>
  <section class="card wide"><h2>บันทึกของวัน</h2><div class="areas">${Object.entries(AREAS).map(([k, A]) => `<div class="area" style="--c:${A.c}"><h3><span class="dot"></span>${A.n}</h3>
    <textarea data-path="a.${k}.t" placeholder="${A.q[qi % 3]}" aria-label="บันทึก${A.n}">${esc(area(d, k).t)}</textarea>${rateRow(`a.${k}.r`, area(d, k).r, 'ด้านนี้วันนี้', RATE, A.c)}
    ${k === 'mind' ? rateRow('energy', d.energy, 'พลัง', LEVEL, A.c) + rateRow('stress', d.stress, 'เครียด', LEVEL, A.c) + `<div class="rate"><span>นอนเมื่อคืน</span><div class="sleep"><button class="ic" style="width:44px" data-act="sleep" data-v="-0.5" aria-label="ลดครึ่งชั่วโมง">−</button><b>${d.sleep ? d.sleep + ' ชม.' : '–'}</b><button class="ic" data-act="sleep" data-v="0.5" aria-label="เพิ่มครึ่งชั่วโมง">+</button></div></div>
      <input type="text" data-path="thanks" value="${esc(d.thanks)}" placeholder="วันนี้อยากขอบคุณอะไร" aria-label="สิ่งที่อยากขอบคุณ">` : ''}</div>`).join('')}</div></section>
  <section class="card sum wide"><h2>สรุปของวัน</h2><div id="sum">${summaryHTML(cur)}</div>
    <div class="btns"><button class="btn" data-act="copy-day">คัดลอกไปคุยกับ Claude</button></div></section></div>`;
}
const draft = { blob: null, url: '', at: '' };
function composer() {
  const t = now(), list = moments(cur).reverse();
  return `${cur > t ? '' : `<div class="post"><div class="row"><h2>${cur === t ? 'ตอนนี้คิดอะไรอยู่' : 'เพิ่มเรื่องของวันนั้น'}</h2>${cur === t ? `<b id="clock">${clock()}</b>` : `<input type="time" data-dat value="${draft.at}" aria-label="เวลา">`}</div>
    <textarea data-draft placeholder="คิดอะไร หรือกำลังทำอะไรอยู่" aria-label="คิดอะไรอยู่">${esc(S.draft)}</textarea>
    ${draft.url ? `<div class="pre"><img src="${draft.url}" alt="รูปที่เลือก"><button class="btn soft" data-act="nophoto">เอารูปออก</button></div>` : ''}
    <div class="btns"><label class="btn soft pick">${draft.url ? 'เปลี่ยนรูป' : 'ใส่รูป'}<input type="file" id="photo" accept="image/*"></label><button class="btn" data-act="post">บันทึก</button></div></div>`}
    ${list.length ? `<div class="tl">${list.map(m => `<div class="mo"><time>${m.at || '–'}</time><div>${m.x || !m.p ? `<textarea class="mx" rows="1" data-mx="${m.id}" aria-label="แก้ไขข้อความ">${esc(m.x)}</textarea>` : ''}${photoTag(m)}</div><button class="ic" data-act="mdel" data-v="${m.id}" aria-label="ลบโพสต์ ${m.at}">×</button></div>`).join('')}</div>` : ''}`;
}
const gTint = g => tint([0, 1, 4, 2, 3, 5, 6, 7][S.goals.indexOf(g) % 8]);
function goalRows() {
  const gs = goalsOn(cur);
  if (!gs.length) return '<p class="muted">ยังไม่มีเป้าหมายที่ต้องทำในวันนี้ ตั้งได้ที่หน้าเป้าหมาย</p>';
  return gs.map(g => {
    const p = plan(g), on = !!(peek(cur).goal || {})[g.id];
    return `<div class="grow" style="${gTint(g)}"><button class="check" data-act="gdone" data-g="${g.id}" data-v="${cur}" aria-pressed="${on}" ${cur > now() ? 'disabled' : ''} aria-label="ทำ ${esc(g.name)} แล้ว">${on ? '✓' : ''}</button><div><div class="row"><b>${esc(g.name)}</b><span>${pf(p.pct, p.per)}%</span></div><div class="prog"><div style="width:${p.pct}%"></div></div>
      <span class="muted">${on ? `ทำแล้ว +${pf(p.per, p.per)}%` : `กดเมื่อทำแล้ว +${pf(p.per, p.per)}%`}${g.freq < 7 ? ` · สัปดาห์นี้ ${weekCount(g, cur)}/${g.freq} วัน` : ''}</span></div></div>`;
  }).join('');
}
function viewCal() {
  const [y, m] = month.split('-').map(Number), first = new Date(y, m - 1, 1).getDay(), n = new Date(y, m, 0).getDate();
  return `<header class="top"><div><h1>${toD(month + '-01').toLocaleDateString('th-TH-u-ca-gregory', { month: 'long', year: 'numeric' })}</h1></div>
    <button class="ic" data-act="month" data-v="-1" aria-label="เดือนก่อนหน้า">‹</button><button class="ic" data-act="month" data-v="1" aria-label="เดือนถัดไป">›</button></header>
  <div class="grid two"><section class="card"><div class="cal">${['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].map(x => `<span>${x}</span>`).join('')}${'<div></div>'.repeat(first)}${Array.from({ length: n }, (_, i) => {
    const s = `${month}-${pad(i + 1)}`, d = peek(s);
    return `<button data-act="pick" data-v="${s}" class="${s === now() ? 'today' : ''}" aria-pressed="${s === pick}" aria-label="${fmt(s)}${d.mood ? ' ' + MOODS[d.mood] : ''}">${i + 1}${d.mood ? moodIcon(d.mood) : hasData(d) ? '<em></em>' : ''}</button>`;
  }).join('')}</div></section>
  <section class="card sum"><div class="row"><h2>${fmt(pick)}</h2><button class="link" data-act="open">เปิดบันทึก</button></div>${summaryHTML(pick, true)}</section></div>`;
}
const rangeDates = () => Array.from({ length: range }, (_, i) => add(now(), i - range + 1));
function moodChart(ds) {
  const W = 600, H = 170, L = 4, R = 596, x = i => L + 8 + i * (R - L - 16) / (ds.length - 1), y = m => 142 - (m - 1) * 30;
  let path = '', prev = false, dots = '';
  ds.forEach((s, i) => {
    const m = peek(s).mood;
    if (m) { path += `${prev ? 'L' : 'M'}${x(i).toFixed(1)} ${y(m)}`; if (range <= 30 || !prev) dots += `<circle cx="${x(i).toFixed(1)}" cy="${y(m)}" r="${range > 30 ? 2.5 : 5}" fill="var(--m5)"/>`; }
    prev = !!m;
  });
  return `<p class="muted readout" id="read">แตะกราฟเพื่อดูแต่ละวัน</p><div class="row muted" style="font-size:12px"><span>↑ สดใส</span></div><svg class="chart" id="mood" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="กราฟอารมณ์ ${range} วันล่าสุด">
    ${[1, 3, 5].map(m => `<path d="M${L} ${y(m)}H${R}" stroke="var(--line)" vector-effect="non-scaling-stroke"/>`).join('')}<path id="cross" stroke="var(--ink2)" vector-effect="non-scaling-stroke"/>
    <path d="${path}" fill="none" stroke="var(--m5)" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${dots.replace(/<circle cx="([\d.]+)" cy="(\d+)" r="([\d.]+)" fill="([^"]+)"\/>/g, (_, a, b, r, f) => `<path d="M${a} ${b}h0.01" stroke="${f}" stroke-width="${r * 2}" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`)}</svg>
    <div class="row muted" style="font-size:12px"><span>↓ พายุเข้า</span></div><div class="row muted" style="font-size:13px"><span>${short(ds[0])}</span><span>${short(ds[ds.length - 1])}</span></div>`;
}
function patterns(ds) {
  const rows = ds.map(s => [s, peek(s)]).filter(r => r[1].mood), out = [];
  const cmp = (test, known, a, b) => {
    const u = rows.filter(r => known(r[1])), p = u.filter(r => test(r[1])).map(r => r[1].mood), q = u.filter(r => !test(r[1])).map(r => r[1].mood);
    if (p.length < 3 || q.length < 3) return;
    const diff = avg(p) - avg(q);
    if (Math.abs(diff) >= .5) out.push([Math.abs(diff), `${a} อารมณ์เฉลี่ย ${avg(p).toFixed(1)} ${b} ${avg(q).toFixed(1)}`]);
  };
  cmp(d => d.sleep >= 7, d => d.sleep, 'วันที่นอน 7 ชม. ขึ้นไป', 'ส่วนวันที่นอนน้อยกว่านั้น');
  cmp(d => d.stress >= 4, d => d.stress, 'วันที่เครียดมาก', 'ส่วนวันอื่น');
  S.habits.filter(h => !h.end).forEach(h => cmp(d => (d.hab || {})[h.id], () => true, `วันที่ทำ “${h.name}”`, 'ส่วนวันที่ไม่ได้ทำ'));
  return out.sort((a, b) => b[0] - a[0]).slice(0, 3).map(o => o[1]);
}
function viewStats() {
  const ds = rangeDates(), rec = ds.filter(s => hasData(peek(s))), moods = rec.map(s => peek(s).mood).filter(Boolean);
  const areaAvg = Object.keys(AREAS).map(k => [k, avg(rec.map(s => area(peek(s), k).r).filter(Boolean))]);
  const sl = avg(rec.map(s => peek(s).sleep).filter(Boolean)), st = avg(rec.map(s => peek(s).stress).filter(Boolean)), en = avg(rec.map(s => peek(s).energy).filter(Boolean));
  const ranked = areaAvg.filter(a => a[1]).sort((a, b) => b[1] - a[1]), pats = patterns(ds);
  const facts = [['บันทึก', `${rec.length}/${range} วัน`], moods.length && ['อารมณ์', `${avg(moods).toFixed(1)}/5`], sl && ['นอนเฉลี่ย', `${sl.toFixed(1)} ชม.`], en && ['พลัง', `${en.toFixed(1)}/5`], st && ['เครียด', `${st.toFixed(1)}/5`]].filter(Boolean);
  const hs = S.habits.filter(h => !h.end).map(h => { const on = ds.filter(s => s >= h.since); return [h, on.filter(s => (peek(s).hab || {})[h.id]).length, on.length]; });
  let head = 'ยังไม่มีบันทึกในช่วงนี้';
  if (rec.length) head = moods.length ? `อารมณ์โดยเฉลี่ย: ${MOODS[Math.round(avg(moods))]}` : `บันทึกไว้ ${rec.length} วัน`;
  const Y = Array.from({ length: 12 }, (_, m) => `<span>${TH_M[m]}</span>` + Array.from({ length: 31 }, (_, i) => {
    if (i >= new Date(year, m + 1, 0).getDate()) return '<i class="none"></i>';
    const s = `${year}-${pad(m + 1)}-${pad(i + 1)}`, v = peek(s).mood;
    return `<i data-y="${s}" ${v ? `style="background:var(--m${v})"` : ''} title="${short(s)}${v ? ' ' + MOODS[v] : ''}"></i>`;
  }).join('')).join('');
  return `<header class="top"><div><h1>ภาพรวม</h1></div><div class="seg" style="flex:none">${[[7, 'สัปดาห์'], [30, 'เดือน'], [365, 'ปี']].map(r => `<button data-act="range" data-v="${r[0]}" aria-pressed="${range === r[0]}">${r[1]}</button>`).join('')}</div></header>
  <div class="grid two"><section class="card sum wide"><p class="big">${head}</p>${ranked.length > 1 && ranked[0][1] > ranked[ranked.length - 1][1] ? `<p>${AREAS[ranked[0][0]].n}ไปได้ดีที่สุด ส่วน${AREAS[ranked[ranked.length - 1][0]].n}ได้คะแนนน้อยที่สุดในช่วงนี้</p>` : ''}
    <div class="facts">${facts.map(f => `<span>${f[0]} <b>${f[1]}</b></span>`).join('')}</div>${pats.map(p => `<p class="next">${esc(p)}</p>`).join('')}
    <div class="btns"><button class="btn" data-act="copy-range">คัดลอกช่วงนี้ไปคุยกับ Claude</button></div></section>
  <section class="card"><h2>อารมณ์</h2>${moodChart(ds)}<details><summary>ดูเป็นตาราง</summary><table><tr><th>วันที่</th><th>อารมณ์</th></tr>${ds.filter(s => peek(s).mood).reverse().map(s => `<tr><td>${short(s)}</td><td>${MOODS[peek(s).mood]} (${peek(s).mood})</td></tr>`).join('')}</table></details></section>
  <section class="card"><h2>แต่ละด้าน (เฉลี่ยเต็ม 5)</h2>${areaAvg.map(([k, v]) => `<div class="bar" style="--c:${AREAS[k].c}"><span>${AREAS[k].n}</span><div title="${AREAS[k].n} ${v ? v.toFixed(1) : 'ยังไม่มีข้อมูล'}"><div style="width:${(v || 0) * 20}%"></div></div><b>${v ? v.toFixed(1) : '–'}</b></div>`).join('')}
    <h2 style="margin:20px 0 6px">นิสัย (จำนวนวันที่ทำ)</h2>${hs.map(([h, n, of]) => `<div class="bar" style="--c:${HCOL[S.habits.indexOf(h) % 8][0]};grid-template-columns:minmax(0,1.4fr) 1fr 52px"><span>${esc(h.icon)} ${esc(h.name)}</span><div title="${n} จาก ${of} วัน"><div style="width:${of ? n / of * 100 : 0}%"></div></div><b>${n}/${of}</b></div>`).join('') || '<p class="muted">ยังไม่มีนิสัย</p>'}</section>
  <section class="card wide"><div class="row"><h2>ทั้งปี ${year}</h2><div style="display:flex"><button class="ic" data-act="year" data-v="-1" aria-label="ปีก่อนหน้า">‹</button><button class="ic" data-act="year" data-v="1" aria-label="ปีถัดไป">›</button></div></div>
    <p class="muted readout" id="yread">หนึ่งจุดคือหนึ่งวัน</p><div class="year">${Y}</div><div class="legend">${[5, 4, 3, 2, 1].map(m => `<span style="--c:var(--m${m})"><span class="dot"></span>${MOODS[m]}</span>`).join('')}</div></section></div>`;
}
const dFull = s => `${short(s)} ${s.slice(0, 4)}`;
const planText = g => { const p = plan(g); return `ถึง ${dFull(p.end)} · ทำทั้งหมด ${p.total} ครั้ง · กดหนึ่งครั้งได้ +${pf(p.per, p.per)}%`; };
function goalForm(g) {
  return `<section class="card goal" style="${gTint(g)}"><h2>${g.setup ? 'ตั้งเป้าหมาย' : 'แก้ไขเป้าหมาย'}</h2>
    <label class="f">อยากทำอะไร<input class="name" type="text" data-gn="${g.id}" value="${esc(g.name)}" placeholder="เช่น เรียนภาษาอังกฤษ"></label>
    <div class="f"><span>ให้สำเร็จภายใน</span><div class="inl"><input type="number" inputmode="numeric" min="1" data-gl="${g.id}" value="${esc(g.len)}" aria-label="ระยะเวลา"><div class="seg">${[['m', 'เดือน'], ['y', 'ปี']].map(u => `<button data-act="gunit" data-g="${g.id}" data-v="${u[0]}" aria-pressed="${g.unit === u[0]}">${u[1]}</button>`).join('')}</div></div></div>
    <div class="f"><span>ทำสัปดาห์ละกี่วัน</span><div class="seg fq">${[1, 2, 3, 4, 5, 6, 7].map(n => `<button data-act="gfreq" data-g="${g.id}" data-v="${n}" aria-pressed="${g.freq === n}">${n === 7 ? 'ทุกวัน' : n}</button>`).join('')}</div></div>
    <label class="f">เริ่มวันที่<input type="date" data-gst="${g.id}" value="${g.start}"></label>
    <p class="next" data-plan>${planText(g)}</p>
    <div class="btns"><button class="btn" data-act="gsave" data-g="${g.id}">บันทึกเป้าหมาย</button><button class="btn soft" data-act="gdel" data-g="${g.id}">${g.setup ? 'ไม่เอาแล้ว' : 'ลบเป้าหมาย'}</button></div></section>`;
}
function goalCard(g) {
  const t = now(), p = plan(g), on = !!(peek(t).goal || {})[g.id], left = gap(t, p.end) + 1;
  const passed = Math.max(0, Math.min(gap(g.start, t), gap(g.start, p.end) + 1)), behind = Math.floor(passed * g.freq / 7) - (p.n - on);
  const when = p.pct >= 100 ? 'สำเร็จแล้ว ยินดีด้วยนะ' : t < g.start ? `เริ่ม ${dFull(g.start)}` : left <= 0 ? 'ครบกำหนดแล้ว กดแก้ไขเพื่อขยายเวลาได้' : `เหลือ ${left} วัน`;
  const live = t >= g.start && left > 0;
  return `<section class="card goal" style="${gTint(g)}"><div class="row"><h2>${esc(g.name)}</h2><button class="link" data-act="gedit" data-g="${g.id}">แก้ไข</button></div>
    <div class="row"><span class="big pct">${pf(p.pct, p.per)}%</span><span class="muted">${p.n} จาก ${p.total} ครั้ง</span></div><div class="prog"><div style="width:${p.pct}%"></div></div>
    <p class="muted">${g.freq === 7 ? 'ทุกวัน' : `สัปดาห์ละ ${g.freq} วัน (สัปดาห์นี้ ${weekCount(g, t)}/${g.freq})`} · ถึง ${dFull(p.end)} · ${when}</p>
    ${live && passed >= 7 && p.pct < 100 ? `<p class="muted">${behind > 0 ? `ช้ากว่าแผน ${behind} ครั้ง ค่อยๆ ตามได้` : 'เป็นไปตามแผน'}</p>` : ''}
    ${live ? `<button class="did" data-act="gdone" data-g="${g.id}" data-v="${t}" aria-pressed="${on}">${on ? '✓ ทำแล้ววันนี้' : `ทำแล้ววันนี้ +${pf(p.per, p.per)}%`}</button>` : ''}
    <details ${g.steps.length ? 'open' : ''}><summary>ก้าวย่อย${g.steps.length ? ` ${g.steps.filter(x => x.d).length}/${g.steps.length}` : ' (ไม่บังคับ)'}</summary><div class="steps">${g.steps.map((x, i) => `<div class="task ${x.d ? 'done' : ''}"><button class="check" data-act="step" data-g="${g.id}" data-v="${i}" aria-pressed="${!!x.d}" aria-label="ก้าวที่ ${i + 1} เสร็จแล้ว">${x.d ? '✓' : i + 1}</button><input type="text" data-gs="${g.id}" data-v="${i}" value="${esc(x.t)}" placeholder="เช่น สอบวัดระดับ" aria-label="ก้าวที่ ${i + 1}"><button class="ic" data-act="sdel" data-g="${g.id}" data-v="${i}" aria-label="ลบก้าวที่ ${i + 1}">×</button></div>`).join('')}</div>
    <button class="link" data-act="sadd" data-g="${g.id}">เพิ่มก้าวย่อย</button></details></section>`;
}
function viewGoals() {
  const forming = S.goals.some(g => g.setup);
  return `<header class="top"><div><h1>เป้าหมายปี 2027</h1><p class="muted">กดทุกวันที่ทำ แล้วดูแถบค่อยๆ เต็ม</p></div></header>
  <div class="grid two">${S.goals.map(g => g.setup || gEdit === g.id ? goalForm(g) : goalCard(g)).join('')}
  ${forming ? '' : `<section class="card">${S.goals.length ? '' : '<p style="margin-bottom:12px">ปีนี้อยากไปถึงตรงไหน เริ่มจากเป้าหมายเดียวก็พอ</p>'}<button class="btn" data-act="gadd">เพิ่มเป้าหมาย</button></section>`}</div>`;
}
function viewSet() {
  const n = Object.values(S.days).filter(hasData).length;
  return `<header class="top"><div><h1>ตั้งค่า</h1></div></header><div class="grid two">
  <section class="card"><h2>ชื่อที่อยากให้เรียก</h2><input type="text" data-name value="${esc(S.name)}" placeholder="ชื่อเล่น" aria-label="ชื่อเล่น"></section>
  <section class="card"><h2>สำรองข้อมูล</h2><p>บันทึกทั้งหมดอยู่ในเครื่องนี้เครื่องเดียว ถ้าลบแอปหรือเปลี่ยนมือถือ ข้อมูลจะหายไป แนะนำให้เก็บไฟล์สำรองทุกเดือน ไฟล์นี้มีรูปรวมอยู่ด้วย</p>
    <p class="muted" style="margin-top:8px">บันทึกแล้ว ${n} วัน · รูป ${photoIds().length} รูป · สำรองล่าสุด ${S.lastBackup ? short(S.lastBackup) : 'ยังไม่เคย'}</p>
    <div class="btns"><button class="btn" data-act="export">เก็บไฟล์สำรอง</button><button class="btn soft" data-act="import">กู้คืนจากไฟล์</button></div><input type="file" id="file" accept=".json,application/json" hidden></section>
  <section class="card"><h2>ความเป็นส่วนตัว</h2><p>แอปนี้ไม่มีบัญชีและไม่ส่งบันทึกหรือรูปออกจากเครื่อง เว้นแต่คุณกดคัดลอกไปวางเอง หรือส่งไฟล์สำรองออกไปเอง</p><p class="muted" style="margin-top:10px">เวอร์ชัน ${VERSION}</p></section></div>`;
}

function render(keep) {
  const y = scrollY, f = document.activeElement?.dataset, sel = keep && f?.act ? `[data-act="${f.act}"]` + ['v', 'g', 'path'].map(k => f[k] != null ? `[data-${k}="${f[k]}"]` : '').join('') : '';
  document.getElementById('nav').innerHTML = '<div class="brand">วันของฉัน<br>2027</div>' + NAV.map(n => `<button data-nav="${n[0]}" ${view === n[0] ? 'aria-current="page"' : ''}>${n[2]}<span>${n[1]}</span></button>`).join('');
  document.body.dataset.mood = peek(view === 'cal' ? pick : view === 'today' ? cur : now()).mood || 0;
  app.innerHTML = { today: viewToday, cal: viewCal, stats: viewStats, goals: viewGoals, set: viewSet }[view]();
  app.querySelectorAll('textarea').forEach(grow); hydrate();
  scrollTo(0, keep ? y : 0);
  if (sel) $(sel)?.focus({ preventScroll: true });
}
const grow = t => { t.style.height = 'auto'; t.style.height = Math.max(t.className === 'mx' ? 0 : 84, t.scrollHeight + 2) + 'px'; };
let tt;
function toast(m) { const e = document.getElementById('toast'); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2800); }
function setPath(o, path, v) { const p = path.split('.'), k = p.pop(); p.forEach(x => o = o[x] || (o[x] = {})); if (v === '' || v == null) delete o[k]; else o[k] = v; }
const getPath = (o, path) => path.split('.').reduce((x, k) => x && x[k], o);
const goal = id => S.goals.find(g => g.id === id);

/* ---------- การกด ---------- */
const ACT = {
  mood: v => { const d = day(cur); d.mood === +v ? delete d.mood : d.mood = +v; },
  rate: (v, b) => setPath(day(cur), b.path, getPath(peek(cur), b.path) === +v ? null : +v),
  sleep: v => { const d = day(cur); d.sleep = d.sleep ? Math.min(16, Math.max(.5, d.sleep + +v)) : 7; },
  habit: v => { const h = day(cur).hab || (day(cur).hab = {}); h[v] ? delete h[v] : h[v] = 1; },
  toptab: v => { topTab = +v; },
  top: v => { const s = add(cur, topTab), t = topOf(s); if (!t[v].t.trim()) return toast('เขียนก่อนแล้วค่อยติ๊กนะ'); t[v] = { t: t[v].t, d: t[v].d ? 0 : 1 }; day(s).top = t; },
  carry: () => { const l = topOf(add(cur, -1)).filter(x => x.t && !x.d); day(cur).top = [0, 1, 2].map(i => ({ t: l[i]?.t || '', d: 0 })); },
  edit: () => { if (editing) S.habits = S.habits.filter(h => h.name.trim()); editing = !editing; },
  hadd: () => { S.habits.push({ id: uid(), icon: '✨', name: '', since: cur < now() ? cur : now() }); },
  hdel: v => { const h = S.habits.find(x => x.id === v); if (Object.values(S.days).some(d => (d.hab || {})[v])) h.end = now(); else S.habits = S.habits.filter(x => x !== h); },
  nophoto: () => { URL.revokeObjectURL(draft.url); draft.blob = null; draft.url = ''; },
  mdel: v => {
    const d = day(cur), m = d.moments.find(x => x.id === v);
    if (!confirm('ลบโพสต์นี้ไหม กู้คืนไม่ได้')) return;
    d.moments = d.moments.filter(x => x !== m);
    if (m.p) photos('readwrite', o => o.delete(m.p)).catch(() => {});
  },
  view: v => { const w = document.getElementById('view'); w.firstElementChild.src = urls.get(v) || ''; w.showModal(); },
  post: () => post(),
  'goto-today': () => { cur = now(); },
  'copy-day': () => copyForClaude([cur]), 'copy-range': () => copyForClaude(rangeDates()),
  month: v => { const d = toD(month + '-01'); d.setMonth(d.getMonth() + +v); month = iso(d).slice(0, 7); },
  pick: v => { pick = v; }, range: v => { range = +v; }, year: v => { year += +v; },
  gadd: () => { S.goals.push({ id: uid(), name: '', len: 6, unit: 'm', freq: 7, start: now(), steps: [], setup: true }); },
  gunit: (v, b) => { goal(b.g).unit = v; }, gfreq: (v, b) => { goal(b.g).freq = +v; }, gedit: (v, b) => { gEdit = b.g; },
  gsave: (v, b) => { const g = goal(b.g); if (!g.name.trim()) return toast('ใส่ชื่อเป้าหมายก่อนนะ'); g.len = Math.min(g.unit === 'y' ? 30 : 360, Math.max(1, parseInt(g.len) || 1)); delete g.setup; gEdit = null; toast('บันทึกเป้าหมายแล้ว'); },
  gdone: (v, b) => {
    const d = day(v), h = d.goal || (d.goal = {}), g = goal(b.g);
    if (h[g.id]) delete h[g.id]; else { h[g.id] = 1; const p = plan(g); toast(`${g.name} +${pf(p.per, p.per)}% รวมเป็น ${pf(p.pct, p.per)}%`); }
  },
  gdel: (v, b) => { const g = goal(b.g); if (!g.name || confirm(`ลบเป้าหมาย “${g.name}” ไหม กู้คืนไม่ได้`)) { S.goals = S.goals.filter(x => x !== g); Object.values(S.days).forEach(d => { if (d.goal) delete d.goal[g.id]; }); gEdit = null; } },
  sadd: (v, b) => { goal(b.g).steps.push({ t: '', d: 0 }); },
  sdel: (v, b) => { goal(b.g).steps.splice(+v, 1); },
  step: (v, b) => { const s = goal(b.g).steps[v]; s.d = s.d ? 0 : 1; },
  install: () => { installEvt?.prompt(); installEvt = null; },
  export: () => exportData(), import: () => { $('#file').click(); },
};
document.addEventListener('click', e => {
  const n = e.target.closest('[data-nav]');
  if (n) { view = n.dataset.nav; editing = false; gEdit = null; if (view === 'today') { cur = now(); topTab = 0; } return render(); }
  const b = e.target.closest('[data-act]');
  if (b) {
    const a = b.dataset.act;
    if (a === 'day') { cur = add(cur, +b.dataset.v); topTab = 0; return render(); }
    if (a === 'open') { cur = pick; view = 'today'; topTab = 0; return render(); }
    ACT[a](b.dataset.v, b.dataset);
    if (['copy-day', 'copy-range', 'import', 'export', 'post', 'view'].includes(a)) return;
    save(); render(true);
    const q = { gadd: '.goal:last-of-type .name', sadd: `[data-gs="${b.dataset.g}"][data-v="${goal(b.dataset.g)?.steps.length - 1}"]`, hadd: '.hedit:last-of-type input:nth-child(2)' }[a];
    if (q) $(q)?.focus();
    return;
  }
  const c = e.target.closest('[data-y]');
  if (c) $('#yread').textContent = `${fmt(c.dataset.y)} · ${MOODS[peek(c.dataset.y).mood] || 'ไม่มีบันทึก'}`;
});
let posting = false;
async function post() {
  const x = (S.draft || '').trim(), blob = draft.blob, s = cur;
  if (posting) return;
  if (!x && !blob) return toast('เขียนอะไรสักนิด หรือใส่รูปก่อนนะ');
  posting = true;
  try {
    const m = { id: uid(), at: s === now() ? clock() : draft.at, x };
    if (blob) { m.p = uid(); await putPhoto(m.p, blob); urls.set(m.p, URL.createObjectURL(blob)); }
    const d = day(s); (d.moments = d.moments || []).push(m);
    S.draft = ''; draft.at = ''; ACT.nophoto(); save(); render(true); toast('บันทึกแล้ว');
  } catch (e) { toast('เก็บรูปไม่สำเร็จ พื้นที่ในเครื่องอาจเต็ม'); }
  posting = false;
}
async function pickPhoto(f) {
  if (!f) return;
  try { const b = await shrink(f); if (draft.url) URL.revokeObjectURL(draft.url); draft.blob = b; draft.url = URL.createObjectURL(b); render(true); }
  catch (e) { toast('เปิดรูปนี้ไม่ได้ ลองรูปอื่นนะ'); }
}
setInterval(() => { const c = $('#clock'); if (c) c.textContent = clock(); }, 5000);
document.body.insertAdjacentHTML('beforeend', '<dialog id="view" aria-label="รูปเต็ม"><img alt="รูปเต็ม"><button class="btn soft">ปิด</button></dialog>');
document.getElementById('view').addEventListener('click', e => e.currentTarget.close());
let timer;
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if ('draft' in d) S.draft = t.value;
  else if ('dat' in d) draft.at = t.value;
  else if (d.mx) day(cur).moments.find(m => m.id === d.mx).x = t.value;
  else if (d.path) setPath(day(cur), d.path, t.value);
  else if (d.top != null) { const s = add(cur, topTab), l = topOf(s).map(x => ({ ...x })); l[d.top].t = t.value; if (!t.value) l[d.top].d = 0; day(s).top = l; }
  else if (d.hn) S.habits.find(h => h.id === d.hn).name = t.value;
  else if (d.hi) S.habits.find(h => h.id === d.hi).icon = t.value;
  else if (d.gn) goal(d.gn).name = t.value;
  else if (d.gl) { goal(d.gl).len = t.value; t.closest('.card').querySelector('[data-plan]').textContent = planText(goal(d.gl)); }
  else if (d.gst) { if (!t.value) return; goal(d.gst).start = t.value; t.closest('.card').querySelector('[data-plan]').textContent = planText(goal(d.gst)); }
  else if (d.gs) goal(d.gs).steps[d.v].t = t.value;
  else if ('name' in d) S.name = t.value;
  else return;
  if (t.tagName === 'TEXTAREA') grow(t);
  clearTimeout(timer);
  timer = setTimeout(() => { save(); if ($('#sum')) $('#sum').innerHTML = summaryHTML(cur); }, 250);
});
document.addEventListener('change', e => { if (e.target.id === 'file') importData(e.target.files[0]); if (e.target.id === 'photo') pickPhoto(e.target.files[0]); });
function readMood(e) {
  const svg = e.target.closest?.('#mood'); if (!svg) return;
  const r = svg.getBoundingClientRect(), ds = rangeDates(), px = (e.clientX - r.left) / r.width * 600;
  const i = Math.max(0, Math.min(ds.length - 1, Math.round((px - 12) / 576 * (ds.length - 1)))), X = 12 + i * 576 / (ds.length - 1);
  $('#cross').setAttribute('d', `M${X} 10V160`);
  $('#read').textContent = `${fmt(ds[i])} · ${MOODS[peek(ds[i]).mood] || 'ไม่มีบันทึก'}`;
}
document.addEventListener('pointermove', readMood); document.addEventListener('pointerdown', readMood);

/* ---------- สำรอง / กู้คืน ---------- */
const dataURL = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
let ready = null; // ไฟล์ที่เตรียมเสร็จแล้ว เผื่อ iOS ให้กดอีกครั้งก่อนเปิดหน้าแชร์
async function exportData() {
  if (!ready || Date.now() - ready.t > 6e4) {
    toast('กำลังเตรียมไฟล์');
    const ph = {}; let lost = 0;
    try { for (const id of photoIds()) { const b = await getPhoto(id); if (b) ph[id] = await dataURL(b); else lost++; } }
    catch (e) { return toast('อ่านรูปไม่สำเร็จ ลองใหม่อีกครั้ง'); }
    ready = { t: Date.now(), lost, file: new File([JSON.stringify({ ...S, lastBackup: now(), photos: ph })], `วันของฉัน-${now()}.json`, { type: 'application/json' }) };
  }
  const { file, lost } = ready;
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); }
    catch (e) { if (e.name === 'NotAllowedError') toast('ไฟล์พร้อมแล้ว กด “เก็บไฟล์สำรอง” อีกครั้ง'); else if (e.name !== 'AbortError') toast('ส่งไฟล์สำรองไม่สำเร็จ'); return; }
  } else {
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  ready = null; S.lastBackup = now(); save(); render(true); toast(lost ? `สร้างไฟล์สำรองแล้ว แต่มี ${lost} รูปที่อ่านไม่ได้` : 'สร้างไฟล์สำรองแล้ว');
}
async function importData(f) {
  if (!f) return;
  let d; try { d = JSON.parse(await f.text()); } catch (e) { /* ตรวจด้านล่าง */ }
  if (!valid(d)) return toast('ไฟล์นี้ไม่ใช่ไฟล์สำรองของแอป');
  const ph = Object.entries(d.photos || {}).filter(([, v]) => /^data:image\/jpeg;base64,/.test(v));
  if (!confirm(`กู้คืนบันทึก ${Object.values(d.days).filter(hasData).length} วัน${ph.length ? ` และรูป ${ph.length} รูป` : ''} จากไฟล์นี้ และแทนที่ข้อมูลในเครื่องตอนนี้ทั้งหมดไหม`)) return;
  try { for (const [id, v] of ph) await putPhoto(id, await (await fetch(v)).blob()); }
  catch (e) { return toast('กู้คืนรูปไม่สำเร็จ พื้นที่อาจเต็ม ข้อมูลเดิมยังอยู่'); }
  delete d.photos;
  const old = photoIds();
  S = d; migrate(); save();
  const keep = new Set(photoIds());
  old.filter(id => !keep.has(id)).forEach(id => photos('readwrite', o => o.delete(id)).catch(() => {}));
  render(); toast('กู้คืนเรียบร้อย');
}

/* ---------- เริ่ม ---------- */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return save();
  if (now() !== lastToday) { if (cur === lastToday) cur = now(); lastToday = now(); render(true); }
});
addEventListener('pagehide', save);
addEventListener('storage', e => { if (e.key === KEY && e.newValue) { S = JSON.parse(e.newValue); migrate(); render(true); } });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (view === 'today') render(true); });
migrate();
navigator.storage?.persist?.();
if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker, had = !!sw.controller;
  let stale = false;
  // มีเวอร์ชันใหม่: โหลดใหม่เองทันที แต่ถ้ากำลังพิมพ์หรือเลือกรูปค้างอยู่ รอจนพับแอปก่อน
  const swap = () => {
    if (!stale || draft.blob || posting) return;
    if (!document.hidden && /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) return;
    stale = false; save(); location.reload();
  };
  sw.addEventListener('controllerchange', () => { if (had) { stale = true; swap(); } });
  sw.register('sw.js').then(r => document.addEventListener('visibilitychange', () => {
    swap();
    if (!document.hidden) r.update().catch(() => {});
  }), () => {});
}
render();
