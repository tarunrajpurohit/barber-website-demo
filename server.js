// Foundry Barber Co. — zero-dependency Node.js server
// Run: node server.js   (optional env: PORT, ADMIN_PASSWORD)
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const UPLOADS = path.join(PUBLIC, 'uploads');
const DATA = path.join(ROOT, 'data');
const SITE_FILE = path.join(DATA, 'site.json');
const BOOKINGS_FILE = path.join(DATA, 'bookings.json');
const AUTH_FILE = path.join(DATA, 'auth.json');
const PORT = Number(process.env.PORT) || 3000;
const DEFAULT_PASSWORD = 'foundry-admin';
const SESSION_DAYS = 7;

fs.mkdirSync(DATA, { recursive: true });
fs.mkdirSync(UPLOADS, { recursive: true });

// ---------- storage ----------
function readJSON(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
function writeJSON(file, value) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2));
  fs.renameSync(tmp, file);
}

const DEFAULT_SITE = {
  shop: {
    name: 'Foundry Barber Co.',
    tagline: 'Est. 2017 · Austin, TX',
    phone: '(512) 555-0148',
    address1: '214 Mercer Street',
    address2: 'Austin, TX 78702',
    mapsUrl: 'https://maps.google.com/?q=214+Mercer+Street+Austin+TX',
    goodToKnow: 'Arrive five minutes early. Late by 15 minutes or more and we may need to rebook you.',
    footer: '214 Mercer St, Austin, TX · Walk-ins welcome.'
  },
  signboard: { image: '/uploads/signboard-hero.jpg', alt: 'Foundry Barber Shop — (512) 555-0148' },
  hero: {
    title: 'Classic cuts, sharp fades & hot towel shaves.',
    subtitle: 'Old-school hospitality meets modern precision on Mercer Street.',
    image: '/uploads/hero.jpg',
    caption: '214 Mercer St · Walk-ins Welcome',
    ctaPrimary: 'Book a chair',
    ctaSecondary: 'Hours & Visit'
  },
  ticker: ['Fades', 'Hot towel shaves', 'Beard trims', 'Kids cuts', 'Walk-ins welcome', 'Memberships'],
  stats: [
    { icon: 'scissors', value: 12400, suffix: '+', decimals: 0, label: 'Cuts done' },
    { icon: 'pole', value: 9, suffix: ' yrs', decimals: 0, label: 'On Mercer Street' },
    { icon: 'clipper', value: 98, suffix: '%', decimals: 0, label: 'Start on time' },
    { icon: 'mirror', value: 4.9, suffix: '/5', decimals: 1, label: 'Average rating' }
  ],
  hours: [
    { closed: true, open: '10:00', close: '19:00' },
    { closed: false, open: '10:00', close: '19:00' },
    { closed: false, open: '10:00', close: '19:00' },
    { closed: false, open: '10:00', close: '19:00' },
    { closed: false, open: '10:00', close: '20:00' },
    { closed: false, open: '10:00', close: '20:00' },
    { closed: false, open: '09:00', close: '17:00' }
  ],
  services: [
    { id: 'cut', name: 'Haircut', minutes: 30, price: 30, icon: 'scissors', badge: '' },
    { id: 'fade', name: 'Skin fade', minutes: 45, price: 38, icon: 'clipper', badge: '' },
    { id: 'beard', name: 'Beard trim', minutes: 20, price: 18, icon: 'comb', badge: '' },
    { id: 'shave', name: 'Hot towel shave', minutes: 30, price: 28, icon: 'razor', badge: '' },
    { id: 'kids', name: 'Kids cut (under 12)', minutes: 25, price: 22, icon: 'mirror', badge: '' },
    { id: 'combo', name: 'Cut and beard', minutes: 50, price: 44, icon: 'brush', badge: 'Popular · Save $4' }
  ],
  gallery: {
    title: 'Signature cuts',
    subtitle: 'Real chair work from Mercer Street. Tap any look to pre-select it below.',
    items: [
      { id: 'g1', title: 'Skin Fade', caption: '45 min · $38', image: '/uploads/cut-fade.jpg', serviceId: 'fade' },
      { id: 'g2', title: 'Classic Taper', caption: '30 min · $30', image: '/uploads/cut-taper.jpg', serviceId: 'cut' },
      { id: 'g3', title: 'Beard Sculpt', caption: '20 min · $18', image: '/uploads/cut-beard.jpg', serviceId: 'beard' },
      { id: 'g4', title: 'Hot Towel Shave', caption: '30 min · $28', image: '/uploads/cut-shave.jpg', serviceId: 'shave' }
    ]
  },
  barbers: [
    { id: 'marcus', name: 'Marcus', desc: 'Fades, 9 years' },
    { id: 'lena', name: 'Lena', desc: 'Classic cuts' },
    { id: 'tom', name: 'Tom', desc: 'Beards and shaves' }
  ],
  plans: {
    title: 'Memberships',
    subtitle: 'Skip the payment line and save every month.',
    items: [
      { id: 'p1', name: 'Regular', price: '$49', period: '/mo', features: ['2 haircuts a month', '10% off beard services'], button: 'Join Regular', serviceId: 'cut', featured: false, icon: 'comb' },
      { id: 'p2', name: 'Fresh Club', price: '$79', period: '/mo', features: ['Unlimited cuts and fades', 'Priority booking', '15% off shaves'], button: 'Join Fresh Club', serviceId: 'fade', featured: true, icon: 'clipper' },
      { id: 'p3', name: 'Gift card', price: '$50+', period: '', features: ['Any amount, never expires', 'Sent by text or email'], button: 'Book a gift visit', serviceId: 'combo', featured: false, icon: 'razor' }
    ]
  },
  reviews: {
    title: 'What clients say',
    subtitle: 'Verified local reviews from Austin regulars.',
    googleRating: '4.9',
    googleCount: '312',
    googleUrl: 'https://maps.google.com/?q=214+Mercer+Street+Austin+TX',
    items: [
      { stars: 5, text: 'Best fade I’ve had in years. Booking took thirty seconds and Marcus was on time.', name: 'Daniel R.' },
      { stars: 5, text: 'Hot towel shave is worth it. Clean shop, no pressure to upsell.', name: 'Chris T.' },
      { stars: 5, text: 'Brought my son for his first haircut. Patient and fast.', name: 'Aaliyah M.' }
    ]
  },
  booking: {
    slotMinutes: 30,
    daysAhead: 60,
    note: 'Pay in the shop. Free cancellation any time.',
    upsell: { enabled: true, name: 'Hot towel finish', price: 10, minutes: 10 }
  }
};

if (!fs.existsSync(SITE_FILE)) writeJSON(SITE_FILE, DEFAULT_SITE);
if (!fs.existsSync(BOOKINGS_FILE)) writeJSON(BOOKINGS_FILE, []);

// ---------- auth ----------
function hashPassword(pw, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(pw, salt, 64).toString('hex') };
}
function checkPassword(pw, auth) {
  const h = crypto.scryptSync(String(pw), auth.salt, 64);
  const stored = Buffer.from(auth.hash, 'hex');
  return stored.length === h.length && crypto.timingSafeEqual(stored, h);
}
let auth = readJSON(AUTH_FILE, null);
if (!auth) {
  const initial = process.env.ADMIN_PASSWORD || DEFAULT_PASSWORD;
  auth = { ...hashPassword(initial), isDefault: !process.env.ADMIN_PASSWORD };
  writeJSON(AUTH_FILE, auth);
}

const sessions = new Map(); // token -> expiresAt
const failures = new Map(); // ip -> {count, until}

function getCookie(req, name) {
  const m = (req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(name + '='));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : null;
}
function isAuthed(req) {
  const t = getCookie(req, 'fb_admin');
  const exp = t && sessions.get(t);
  if (!exp) return false;
  if (exp < Date.now()) { sessions.delete(t); return false; }
  return true;
}
function sessionCookie(req, token, maxAge) {
  const secure = req.headers['x-forwarded-proto'] === 'https' || req.socket.encrypted ? '; Secure' : '';
  return `fb_admin=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`;
}

// ---------- helpers ----------
function send(res, status, body, headers = {}) {
  const isObj = typeof body === 'object' && !Buffer.isBuffer(body);
  res.writeHead(status, {
    'Content-Type': isObj ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers
  });
  res.end(isObj ? JSON.stringify(body) : body);
}
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > limit) { reject(Object.assign(new Error('Payload too large'), { status: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); }
      catch { reject(Object.assign(new Error('Invalid JSON'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}
const toMin = hhmm => { const [h, m] = String(hhmm).split(':').map(Number); return h * 60 + (m || 0); };
const isoDate = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const str = (v, max = 500) => String(v ?? '').slice(0, max).trim();
const num = (v, min, max, def) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def; };
const ICONS = ['scissors', 'razor', 'comb', 'clipper', 'brush', 'mirror', 'pole'];
const icon = v => (ICONS.includes(v) ? v : 'scissors');
const idOf = (v, prefix) => (/^[a-z0-9_-]{1,40}$/i.test(String(v || '')) ? String(v) : prefix + crypto.randomBytes(4).toString('hex'));
const imgPath = (v, def) => (/^\/uploads\/[a-z0-9_.-]+$/i.test(String(v || '')) ? String(v) : def);
const time = (v, def) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v)) ? String(v) : def);

// Normalise admin-submitted site config so the public page can trust it.
function cleanSite(s) {
  const d = DEFAULT_SITE;
  s = s && typeof s === 'object' ? s : {};
  const shop = s.shop || {}, sb = s.signboard || {}, hero = s.hero || {}, plans = s.plans || {}, reviews = s.reviews || {}, booking = s.booking || {};
  const services = (Array.isArray(s.services) ? s.services : []).slice(0, 40).map(x => ({
    id: idOf(x.id, 'svc_'), name: str(x.name, 80) || 'Service', minutes: Math.round(num(x.minutes, 5, 480, 30)), price: num(x.price, 0, 100000, 0), icon: icon(x.icon), badge: str(x.badge, 40)
  }));
  const gallery = s.gallery || {};
  const upsell = booking.upsell || {};
  return {
    shop: {
      name: str(shop.name, 80) || d.shop.name, tagline: str(shop.tagline, 120), phone: str(shop.phone, 40),
      address1: str(shop.address1, 120), address2: str(shop.address2, 120),
      mapsUrl: /^https?:\/\//i.test(str(shop.mapsUrl, 500)) ? str(shop.mapsUrl, 500) : '',
      goodToKnow: str(shop.goodToKnow, 600), footer: str(shop.footer, 200)
    },
    signboard: { image: imgPath(sb.image, d.signboard.image), alt: str(sb.alt, 160) },
    hero: {
      title: str(hero.title, 160) || d.hero.title, subtitle: str(hero.subtitle, 300), image: imgPath(hero.image, d.hero.image),
      caption: str(hero.caption, 80), ctaPrimary: str(hero.ctaPrimary, 40) || 'Book a chair', ctaSecondary: str(hero.ctaSecondary, 40)
    },
    ticker: (Array.isArray(s.ticker) ? s.ticker : []).map(t => str(t, 40)).filter(Boolean).slice(0, 20),
    stats: (Array.isArray(s.stats) ? s.stats : []).slice(0, 6).map(x => ({
      icon: icon(x.icon), value: num(x.value, 0, 1e9, 0), suffix: str(x.suffix, 10), decimals: Math.round(num(x.decimals, 0, 2, 0)), label: str(x.label, 60)
    })),
    hours: Array.from({ length: 7 }, (_, i) => {
      const h = (Array.isArray(s.hours) && s.hours[i]) || {};
      const open = time(h.open, '10:00'), close = time(h.close, '19:00');
      return { closed: !!h.closed || toMin(close) <= toMin(open), open, close };
    }),
    services,
    gallery: {
      title: str(gallery.title, 80), subtitle: str(gallery.subtitle, 200),
      items: (Array.isArray(gallery.items) ? gallery.items : []).slice(0, 8).map(x => ({
        id: idOf(x.id, 'g_'), title: str(x.title, 60) || 'Signature cut', caption: str(x.caption, 60),
        image: imgPath(x.image, '/uploads/hero.jpg'), serviceId: str(x.serviceId, 40)
      }))
    },
    barbers: (Array.isArray(s.barbers) ? s.barbers : []).slice(0, 30).map(x => ({ id: idOf(x.id, 'bar_'), name: str(x.name, 60) || 'Barber', desc: str(x.desc, 80) })),
    plans: {
      title: str(plans.title, 80), subtitle: str(plans.subtitle, 200),
      items: (Array.isArray(plans.items) ? plans.items : []).slice(0, 6).map(x => ({
        id: idOf(x.id, 'plan_'), name: str(x.name, 60), price: str(x.price, 20), period: str(x.period, 12),
        features: (Array.isArray(x.features) ? x.features : String(x.features || '').split('\n')).map(f => str(f, 100)).filter(Boolean).slice(0, 8),
        button: str(x.button, 40) || 'Book now', serviceId: str(x.serviceId, 40), featured: !!x.featured, icon: icon(x.icon)
      }))
    },
    reviews: {
      title: str(reviews.title, 80), subtitle: str(reviews.subtitle, 200),
      googleRating: str(reviews.googleRating, 10), googleCount: str(reviews.googleCount, 20),
      googleUrl: /^https?:\/\//i.test(str(reviews.googleUrl, 500)) ? str(reviews.googleUrl, 500) : '',
      items: (Array.isArray(reviews.items) ? reviews.items : []).slice(0, 12).map(x => ({ stars: Math.round(num(x.stars, 1, 5, 5)), text: str(x.text, 600), name: str(x.name, 60) }))
    },
    booking: {
      slotMinutes: [15, 20, 30, 45, 60].includes(Number(booking.slotMinutes)) ? Number(booking.slotMinutes) : 30,
      daysAhead: Math.round(num(booking.daysAhead, 1, 365, 60)), note: str(booking.note, 200),
      upsell: { enabled: !!upsell.enabled, name: str(upsell.name, 60) || 'Hot towel finish', price: num(upsell.price, 0, 1000, 10), minutes: Math.round(num(upsell.minutes, 0, 60, 10)) }
    }
  };
}

function activeBookings(date) {
  return readJSON(BOOKINGS_FILE, []).filter(b => b.status !== 'cancelled' && (!date || b.date === date));
}
function overlaps(list, barberId, start, len) {
  return list.some(b => b.barber === barberId && start < b.start + b.len && b.start < start + len);
}

// ---------- API ----------
async function api(req, res, url) {
  const p = url.pathname, m = req.method;

  if (p === '/api/site' && m === 'GET') return send(res, 200, readJSON(SITE_FILE, DEFAULT_SITE));

  if (p === '/api/availability' && m === 'GET') {
    const date = url.searchParams.get('date') || '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return send(res, 400, { error: 'Invalid date' });
    return send(res, 200, { busy: activeBookings(date).map(b => ({ barber: b.barber, start: b.start, len: b.len })) });
  }

  if (p === '/api/bookings' && m === 'POST') {
    const body = await readBody(req, 20 * 1024);
    const site = readJSON(SITE_FILE, DEFAULT_SITE);
    const name = str(body.name, 80), phone = str(body.phone, 40), note = str(body.note, 500);
    const date = String(body.date || ''), start = Number(body.start);
    const svcIds = Array.isArray(body.services) ? [...new Set(body.services.map(String))] : [];
    const svcs = svcIds.map(id => site.services.find(s => s.id === id)).filter(Boolean);
    if (!svcs.length || svcs.length !== svcIds.length) return send(res, 400, { error: 'Choose at least one service.' });
    if (!name) return send(res, 400, { error: 'Enter your name.' });
    if (phone.replace(/\D/g, '').length < 7) return send(res, 400, { error: 'Enter a valid phone number.' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isInteger(start)) return send(res, 400, { error: 'Pick a date and a time.' });

    const [y, mo, d] = date.split('-').map(Number);
    const day = new Date(y, mo - 1, d);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const diff = Math.round((day - today) / 864e5);
    if (diff < -1 || diff > site.booking.daysAhead + 1) return send(res, 400, { error: 'That date is not available.' });
    const addUpsell = !!(body.upsell && site.booking.upsell && site.booking.upsell.enabled);
    const up = addUpsell ? site.booking.upsell : null;
    const h = site.hours[day.getDay()];
    const rawMin = svcs.reduce((t, s) => t + s.minutes, 0) + (up ? up.minutes : 0);
    const len = Math.max(rawMin, site.booking.slotMinutes);
    if (!h || h.closed || start < toMin(h.open) || start + len > toMin(h.close) || (start - toMin(h.open)) % site.booking.slotMinutes)
      return send(res, 400, { error: 'The shop is closed at that time.' });

    const existing = activeBookings(date);
    const candidates = body.barber && body.barber !== 'any' ? site.barbers.filter(b => b.id === body.barber) : site.barbers;
    if (!candidates.length) return send(res, 400, { error: 'Pick a barber.' });
    const barber = candidates.find(b => !overlaps(existing, b.id, start, len));
    if (!barber) return send(res, 409, { error: 'That time was just taken. Pick another.' });

    const svcNames = svcs.map(s => s.name).concat(up ? [up.name] : []).join(', ');
    const totalPrice = svcs.reduce((t, s) => t + s.price, 0) + (up ? up.price : 0);
    const booking = {
      id: crypto.randomBytes(6).toString('hex'), createdAt: new Date().toISOString(), status: 'confirmed',
      date, start, len, barber: barber.id, barberName: barber.name,
      services: svcs.map(s => s.id), serviceNames: svcNames,
      price: totalPrice, name, phone, note
    };
    const all = readJSON(BOOKINGS_FILE, []); all.push(booking); writeJSON(BOOKINGS_FILE, all);
    return send(res, 201, { id: booking.id, date, start, len, barberName: barber.name, serviceNames: booking.serviceNames, price: booking.price });
  }

  // ----- admin -----
  if (p === '/api/admin/login' && m === 'POST') {
    const ip = req.socket.remoteAddress;
    const f = failures.get(ip);
    if (f && f.until > Date.now()) return send(res, 429, { error: 'Too many attempts. Try again in a minute.' });
    const body = await readBody(req, 4 * 1024);
    if (!checkPassword(body.password || '', auth)) {
      const count = (f && f.until > Date.now() - 60000 ? f.count : 0) + 1;
      failures.set(ip, { count, until: count >= 5 ? Date.now() + 60000 : 0 });
      console.log(`[admin] login 401 wrong-password (len=${String(body.password || '').length})`);
      return send(res, 401, { error: 'Wrong password.' });
    }
    failures.delete(ip);
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, Date.now() + SESSION_DAYS * 864e5);
    console.log('[admin] login 200 ok');
    return send(res, 200, { ok: true, isDefault: !!auth.isDefault }, { 'Set-Cookie': sessionCookie(req, token, SESSION_DAYS * 86400) });
  }
  if (p === '/api/admin/logout' && m === 'POST') {
    const t = getCookie(req, 'fb_admin'); if (t) sessions.delete(t);
    return send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(req, '', 0) });
  }

  if (p.startsWith('/api/admin/')) {
    if (!isAuthed(req)) {
      console.log(`[admin] ${m} ${p} 401 (${getCookie(req, 'fb_admin') ? 'invalid-token' : 'no-cookie'})`);
      return send(res, 401, { error: 'Please log in.' });
    }
    // CSRF guard: state-changing admin calls must come from our own page
    if (m !== 'GET' && req.headers['x-requested-with'] !== 'fb-admin') return send(res, 403, { error: 'Forbidden' });

    if (p === '/api/admin/me' && m === 'GET') return send(res, 200, { ok: true, isDefault: !!auth.isDefault });

    if (p === '/api/admin/bookings' && m === 'GET') return send(res, 200, readJSON(BOOKINGS_FILE, []));

    const bm = p.match(/^\/api\/admin\/bookings\/([a-f0-9]+)$/);
    if (bm) {
      const all = readJSON(BOOKINGS_FILE, []);
      const i = all.findIndex(b => b.id === bm[1]);
      if (i < 0) return send(res, 404, { error: 'Booking not found' });
      if (m === 'PATCH') {
        const body = await readBody(req, 4 * 1024);
        if (!['confirmed', 'completed', 'cancelled', 'no-show'].includes(body.status)) return send(res, 400, { error: 'Invalid status' });
        all[i].status = body.status; writeJSON(BOOKINGS_FILE, all); return send(res, 200, all[i]);
      }
      if (m === 'DELETE') { all.splice(i, 1); writeJSON(BOOKINGS_FILE, all); return send(res, 200, { ok: true }); }
    }

    if (p === '/api/admin/site' && m === 'PUT') {
      const body = await readBody(req, 512 * 1024);
      const clean = cleanSite(body);
      writeJSON(SITE_FILE, clean);
      return send(res, 200, clean);
    }

    if (p === '/api/admin/upload' && m === 'POST') {
      const body = await readBody(req, 12 * 1024 * 1024);
      const match = /^data:image\/(png|jpe?g|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(body.data || ''));
      if (!match) return send(res, 400, { error: 'Upload a PNG, JPG or WebP image.' });
      const buf = Buffer.from(match[2], 'base64');
      if (buf.length > 8 * 1024 * 1024) return send(res, 413, { error: 'Image must be under 8 MB.' });
      const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
      const file = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
      fs.writeFileSync(path.join(UPLOADS, file), buf);
      return send(res, 201, { url: '/uploads/' + file });
    }

    if (p === '/api/admin/password' && m === 'POST') {
      const body = await readBody(req, 4 * 1024);
      if (!checkPassword(body.current || '', auth)) return send(res, 400, { error: 'Current password is wrong.' });
      if (String(body.next || '').length < 8) return send(res, 400, { error: 'New password must be at least 8 characters.' });
      auth = { ...hashPassword(String(body.next)), isDefault: false };
      writeJSON(AUTH_FILE, auth);
      const keep = getCookie(req, 'fb_admin');
      for (const t of sessions.keys()) if (t !== keep) sessions.delete(t);
      return send(res, 200, { ok: true });
    }
  }
  return send(res, 404, { error: 'Not found' });
}

// ---------- static ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/' ) rel = '/index.html';
  if (rel === '/admin' || rel === '/admin/') rel = '/admin.html';
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC + path.sep)) return send(res, 403, 'Forbidden');
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'Not found');
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, {
      'Content-Type': TYPES[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff'
    });
    fs.createReadStream(file).pipe(res);
  });
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
    serveStatic(req, res, url);
  } catch (e) {
    if (!res.headersSent) send(res, e.status || 500, { error: e.status ? e.message : 'Server error' });
    if (!e.status) console.error(e);
  }
}).on('error', e => {
  if (e.code === 'EADDRINUSE') console.error(`\n  Port ${PORT} is already in use. Try:  PORT=3100 node server.js  (PowerShell: $env:PORT=3100; node server.js)\n`);
  else console.error(e);
  process.exit(1);
}).listen(PORT, () => {
  console.log(`\n  Foundry Barber Co. running`);
  console.log(`  Website: http://localhost:${PORT}`);
  console.log(`  Admin:   http://localhost:${PORT}/admin`);
  if (auth.isDefault) console.log(`  Default admin password: ${DEFAULT_PASSWORD}  (change it in Admin → Account)\n`);
});
