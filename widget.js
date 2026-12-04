// Расписание Тимура: виджет для Scriptable (iPhone)
// Нажатие на виджет открывает сайт с расписанием и домашкой

// Данные (домашка, день цикла) берутся с сайта, обновлять код не нужно
const SITE = 'https://timmar1208.github.io/tymur/';
const FM = FileManager.local();
const CACHE = FM.joinPath(FM.documentsDirectory(), 'tymur-data.json');
let DATA = { anchor: { date: '2026-12-03', type: 'A2' }, holidays: [], homework: [] };
try {
  const r = new Request(SITE + 'data.json?t=' + Date.now());
  r.timeoutInterval = 10;
  DATA = await r.loadJSON();
  FM.writeString(CACHE, JSON.stringify(DATA));
} catch (e) {
  try { if (FM.fileExists(CACHE)) DATA = JSON.parse(FM.readString(CACHE)); } catch (_) {}
}

// ===== РАСПИСАНИЕ =====
const C = {
  ASP:  { n: 'Acad. Support', room: '17', c: '#c9ced8' },
  SF:   { n: 'Science Fair', room: '27-LabB', c: '#ff8fb8' },
  PE:   { n: 'PE', room: 'Gym', c: '#7be08f' },
  PALG: { n: 'Pre-Algebra', room: '21', c: '#9cc2ff' },
  LANG: { n: 'Language Arts', room: '50', c: '#d2b0ff' },
  ESCI: { n: 'Earth Science', room: '26-LabA', c: '#6fe3d8' },
  HIST: { n: 'History', room: '19', c: '#f2b98a' },
  VID:  { n: 'Video Production', room: 'MOV Studio', c: '#ff9a90' },
  IMB:  { n: 'Imagineering', room: '19', c: '#ffc266' },
  ADV:  { n: 'Advisory', room: '50', c: '#c9ced8' },
  NJHS: { n: 'NJHS Club', room: '21', c: '#ffd966' },
  STR:  { n: 'Strategy Club', room: '50', c: '#ffd966' }
};
const ORDER = ['C1','A1','B1','A2','B2','C2','A3','B3','A4','B4'];
const D = {
  A1: { b1: 'ASP', adv: 1, b2: 'PALG', b3: 'ESCI', b4: 'VID' },
  B1: { b1: ['SF','PE'], adv: 1, b2: 'LANG', b3: 'HIST', b4: 'IMB' },
  A2: { b1: 'PALG', adv: 1, b2: 'ESCI', b3: 'VID', b4: 'ASP' },
  B2: { b1: 'LANG', adv: 0, b2: 'HIST', lunch: 'NJHS', b3: 'IMB', b4: 'PE' },
  A3: { b1: 'ESCI', adv: 1, b2: 'VID', b3: 'ASP', b4: 'PALG' },
  B3: { b1: 'HIST', adv: 1, b2: 'IMB', b3: ['SF','PE'], b4: 'LANG' },
  A4: { b1: 'VID', adv: 1, b2: 'ASP', b3: 'PALG', b4: 'ESCI' },
  B4: { b1: 'IMB', adv: 0, b2: 'PE', lunch: 'NJHS', b3: 'LANG', b4: 'HIST' }
};

const m = s => { const [h, mi] = s.split(':').map(Number); return h * 60 + mi; };
const fmt = x => Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0');
const L = (a, b, code) => ({ a: m(a), b: m(b), code });
const P = (a, b, label) => ({ a: m(a), b: m(b), pause: true, label });

function lessons(type) {
  if (!type) return [];
  if (type[0] === 'C') return [
    L('8:00','8:40','ASP'), L('8:45','9:25','SF'), P('9:25','9:50','Перемена'),
    L('9:55','10:35','PALG'), L('10:40','11:20','LANG'), P('11:20','11:50','Обед'),
    L('11:55','12:35','ESCI'), L('12:40','13:20','HIST'), P('13:20','13:40','Перемена'),
    L('13:45','14:25','VID'), L('14:30','15:15','STR')];
  const d = D[type], r = [L('8:00','9:25',d.b1)];
  if (d.adv) r.push(L('9:25','9:55','ADV'), P('9:55','10:05','Перемена'));
  else r.push(P('9:25','10:05','Перемена'));
  r.push(L('10:10','11:35',d.b2));
  r.push(d.lunch ? L('11:35','12:05',d.lunch) : P('11:35','12:05','Обед'));
  r.push(L('12:10','13:35',d.b3), P('13:35','13:45','Перемена'), L('13:50','15:15',d.b4));
  return r;
}

// ===== ДАТЫ =====
const pad = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toD = k => { const [y, mo, d] = k.split('-').map(Number); return new Date(Date.UTC(y, mo - 1, d)); };
const addD = (k, n) => { const d = toD(k); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const isSchool = k => { const w = toD(k).getUTCDay(); return w > 0 && w < 6 && !DATA.holidays.includes(k); };
const nextSchool = k => { let x = addD(k, 1); for (let i = 0; i < 30 && !isSchool(x); i++) x = addD(x, 1); return x; };
const WD = ['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
const short = k => { const d = toD(k); return `${WD[d.getUTCDay()]} ${d.getUTCDate()}`; };

function typeFor(k) {
  const a = DATA.anchor; if (!a || !isSchool(k)) return null;
  let n = 0;
  if (k > a.date) { let x = a.date; while (x < k) { x = addD(x, 1); if (isSchool(x)) n++; } }
  else if (k < a.date) { let x = k; while (x < a.date) { x = addD(x, 1); if (isSchool(x)) n--; } }
  return ORDER[((ORDER.indexOf(a.type) + n) % 10 + 10) % 10];
}

const codes = c => Array.isArray(c) ? c : [c];
const nameOf = c => codes(c).map(x => C[x].n).join(' / ');
const roomOf = c => codes(c).map(x => C[x].room).join(' / ');
const colorOf = c => C[codes(c)[0]].c;
const mins = n => n < 60 ? `${n} мин` : `${Math.floor(n / 60)} ч ${n % 60} мин`;

// ===== СОСТОЯНИЕ =====
const now = new Date();
const today = keyOf(now);
const tmin = now.getHours() * 60 + now.getMinutes();
const tType = typeFor(today);
const tList = lessons(tType);

let st = {};
const cur = tList.find(x => tmin >= x.a && tmin < x.b);
const nxt = tList.find(x => !x.pause && x.a > tmin);
if (tList.length && tmin < tList[0].a) st = { mode: 'before', les: tList[0], type: tType, list: tList };
else if (cur && !cur.pause) st = { mode: 'lesson', les: cur, next: nxt, type: tType, list: tList };
else if (tList.length && (cur || nxt)) st = { mode: 'pause', label: cur ? cur.label : 'Переход', les: nxt, type: tType, list: tList };
else {
  const nk = nextSchool(today), nt = typeFor(nk), nl = lessons(nt);
  st = { mode: 'off', day: nk, type: nt, list: nl, les: nl.find(x => !x.pause) };
}

const allHw = DATA.homework
  .filter(h => h.every || (h.due && h.due >= today))
  .sort((a, b) => (a.every ? '0' : a.due) < (b.every ? '0' : b.due) ? -1 : 1);
const hw = allHw;

// ===== ВИДЖЕТ =====
const fam = config.widgetFamily || 'large';
const W = new ListWidget();
const g = new LinearGradient();
g.colors = [new Color('#2466e0'), new Color('#163f9c')];
g.locations = [0, 1];
W.backgroundGradient = g;
W.setPadding(14, 14, 14, 14);
W.url = SITE;

const WHITE = Color.white(), DIM = new Color('#ffffff', 0.72), CORAL = new Color('#ff7a5c');
function t(stack, s, size, opts = {}) {
  const x = stack.addText(String(s));
  x.font = opts.bold ? Font.boldSystemFont(size) : opts.heavy ? Font.heavySystemFont(size) : Font.systemFont(size);
  x.textColor = opts.color || WHITE;
  x.lineLimit = opts.lines || 1;
  x.minimumScaleFactor = 0.7;
  return x;
}
function bar(stack, pct, width) {
  const h = 6, ctx = new DrawContext();
  ctx.size = new Size(width, h); ctx.opaque = false; ctx.respectScreenScale = true;
  const bg = new Path(); bg.addRoundedRect(new Rect(0, 0, width, h), 3, 3);
  ctx.addPath(bg); ctx.setFillColor(new Color('#ffffff', 0.25)); ctx.fillPath();
  const fg = new Path(); fg.addRoundedRect(new Rect(0, 0, Math.max(h, width * pct), h), 3, 3);
  ctx.addPath(fg); ctx.setFillColor(CORAL); ctx.fillPath();
  const img = stack.addImage(ctx.getImage());
  img.imageSize = new Size(width, h);
}

function nowBlock(s, compact) {
  const head = s.addStack(); head.centerAlignContent();
  const lab = { lesson: 'Сейчас', pause: st.label, before: 'Первый урок', off: 'Дальше' }[st.mode];
  t(head, lab + (st.type ? ` · ${st.type}` : ''), 12, { bold: true, color: DIM });
  head.addSpacer();
  if (st.mode === 'off' && st.day) t(head, short(st.day), 12, { bold: true, color: DIM });
  s.addSpacer(4);
  if (!st.les) { t(s, 'Уроков нет', compact ? 18 : 22, { heavy: true }); return; }
  t(s, nameOf(st.les.code), compact ? 18 : 22, { heavy: true, lines: 2 });
  t(s, `${fmt(st.les.a)}–${fmt(st.les.b)} · каб. ${roomOf(st.les.code)}`, 13, { color: DIM });
  if (st.mode === 'lesson') {
    s.addSpacer(6);
    bar(s, (tmin - st.les.a) / (st.les.b - st.les.a), compact ? 125 : 140);
    s.addSpacer(3);
    t(s, `осталось ${mins(st.les.b - tmin)}`, 12, { bold: true });
    if (!compact && st.next) { s.addSpacer(6); t(s, `Дальше ${fmt(st.next.a)}: ${nameOf(st.next.code)}`, 12, { color: DIM, lines: 2 }); }
  } else if (st.mode === 'pause' || st.mode === 'before') {
    s.addSpacer(4);
    t(s, `через ${mins(st.les.a - tmin)}`, 12, { bold: true });
  }
}

function hwBlock(s, n) {
  t(s, 'Ближайшие сроки', 12, { bold: true, color: DIM });
  s.addSpacer(4);
  if (!hw.length) { t(s, 'Заданий нет', 13, { bold: true }); return; }
  for (const h of hw.slice(0, n)) {
    const r = s.addStack(); r.centerAlignContent(); r.spacing = 6;
    const dot = r.addStack(); dot.size = new Size(8, 8); dot.cornerRadius = 3; dot.backgroundColor = new Color(C[h.s] ? C[h.s].c : '#ffffff');
    t(r, h.every ? 'Каждый день' : short(h.due), 12, { bold: true, color: h.test ? CORAL : WHITE });
    t(r, h.text, 12, { color: h.test ? CORAL : WHITE });
    s.addSpacer(3);
  }
}

function dayList(s, list, fromMin) {
  const items = list.filter(x => !x.pause && x.b > fromMin).slice(0, 6);
  for (const x of items) {
    const r = s.addStack(); r.centerAlignContent(); r.spacing = 8;
    const tt = r.addStack(); tt.size = new Size(40, 0); t(tt, fmt(x.a), 13, { bold: true });
    const dot = r.addStack(); dot.size = new Size(8, 8); dot.cornerRadius = 3; dot.backgroundColor = new Color(colorOf(x.code));
    const isCur = st.mode === 'lesson' && x === st.les;
    t(r, nameOf(x.code), 13, { bold: isCur, color: isCur ? CORAL : WHITE });
    r.addSpacer();
    t(r, roomOf(x.code), 11, { color: DIM });
    s.addSpacer(3);
  }
}

if (fam === 'small') {
  nowBlock(W, true);
  W.addSpacer();
} else if (fam === 'medium') {
  const row = W.addStack(); row.spacing = 12;
  const l = row.addStack(); l.layoutVertically(); l.size = new Size(150, 0);
  nowBlock(l, true); l.addSpacer();
  const r = row.addStack(); r.layoutVertically();
  hwBlock(r, 5); r.addSpacer();
} else {
  nowBlock(W, false);
  W.addSpacer(10);
  const isToday = st.mode !== 'off';
  t(W, isToday ? 'Сегодня дальше' : `Уроки ${st.day ? short(st.day) : ''}`, 12, { bold: true, color: DIM });
  W.addSpacer(4);
  dayList(W, st.list || [], isToday ? tmin : 0);
  W.addSpacer(8);
  hwBlock(W, 4);
  W.addSpacer();
}

// Обновлять на границе ближайшего урока, но не реже чем раз в 15 минут
const edges = (tList || []).flatMap(x => [x.a, x.b]).filter(x => x > tmin).sort((a, b) => a - b);
const nextEdge = edges.length ? edges[0] - tmin : 15;
W.refreshAfterDate = new Date(Date.now() + Math.min(Math.max(nextEdge, 1), 15) * 60000);

if (config.runsInWidget) Script.setWidget(W);
else await W.presentLarge();
Script.complete();
