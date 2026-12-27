/* =========================================================
   Count Down — Cloudflare Worker
   - میزبانی فایل‌های استاتیک سایت + تزریق داینامیک تعداد روزها در og:description
   - ثبت بازدید و کلیک همدردی (IP + زمان + اطلاعات مکانی تقریبی) در D1
   - شمارنده‌ی جهانی همدردی
   - پنل ادمین محافظت‌شده با کلید (فقط برای صاحب سایت)
   ========================================================= */

const TARGET_MS = Date.parse('2027-07-01T08:00:00+03:30'); // ۱۰ تیر ۱۴۰۶، ۸:۰۰ صبح به وقت تهران
const TEHRAN_OFFSET_MS = 210 * 60 * 1000; // +03:30 (ایران از ۱۴۰۱ ساعت تابستانی ندارد)
const ADMIN_COOKIE = 'cd_admin';
const ADMIN_SESSION_LABEL = 'count-down-admin-session-v1';
const PAGE_SIZE = 100;

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const BOT_RE =
  /bot|crawler|spider|crawl|slurp|bingpreview|facebookexternalhit|embedly|telegrambot|whatsapp|discordbot|slackbot|twitterbot|linkedinbot|pinterest|applebot|yandex|duckduckbot|semrush|ahrefs|mj12|petalbot|bytespider|gptbot|claude|ccbot|preview|headless|phantomjs|lighthouse/i;

const encoder = new TextEncoder();

/* ---------- کمک‌تابع‌های عمومی ---------- */

const faDigits = (value) => String(value).replace(/\d/g, (digit) => FA_DIGITS[Number(digit)]);

function timeParts(date = new Date()) {
  const utcIso = date.toISOString();
  const tehranIso = new Date(date.getTime() + TEHRAN_OFFSET_MS).toISOString();
  const tehranTime = `${tehranIso.slice(0, 10)} ${tehranIso.slice(11, 19)}`;
  return { utcIso, tehranTime, tehranDate: tehranIso.slice(0, 10) };
}

function previewDescription(now = Date.now()) {
  const remaining = TARGET_MS - now;
  const days = Math.floor(Math.max(0, Math.ceil(remaining / 1000)) / 86400);
  if (remaining <= 0) return 'روز کنکور رسید!';
  if (days === 0) return 'امروز روز کنکوره!';
  return `${faDigits(days)} روز مونده تا کنکور`;
}

function injectMeta(html, description) {
  return html
    .replace(/(<meta name="description" content=")[^"]*(">)/, `$1${description}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(">)/, `$1${description}$2`);
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function cleanText(value, maxLength) {
  if (typeof value !== 'string') return null;
  const cleaned = value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return cleaned ? cleaned.slice(0, maxLength) : null;
}

function jsonResponse(data, init = {}) {
  const headers = new Headers(init.headers || {});
  headers.set('Content-Type', 'application/json; charset=utf-8');
  headers.set('Cache-Control', 'no-store');
  headers.set('X-Content-Type-Options', 'nosniff');
  return new Response(JSON.stringify(data), { ...init, headers });
}

function htmlResponse(body, status = 200, extraHeaders = {}) {
  const headers = new Headers(extraHeaders);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('Cache-Control', 'no-store');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  headers.set('Referrer-Policy', 'no-referrer');
  return new Response(body, { status, headers });
}

async function readJsonBody(request) {
  const text = await request.text();
  if (text.length > 8192) return null;
  if (!text.trim()) return {};
  try {
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function methodNotAllowed(allowed) {
  return jsonResponse({ error: 'method_not_allowed' }, { status: 405, headers: { Allow: allowed } });
}

/* ---------- ثبت رویدادها در D1 ---------- */

function getClientIp(request) {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp) return cfIp.trim().slice(0, 64);
  const forwarded = request.headers.get('X-Forwarded-For');
  if (forwarded) return forwarded.split(',')[0].trim().slice(0, 64);
  return 'unknown';
}

function buildEventStatement(env, request, type, extra = {}) {
  const now = new Date();
  const { utcIso, tehranTime, tehranDate } = timeParts(now);
  const cf = request.cf || {};
  const ip = getClientIp(request);
  const userAgent = cleanText(request.headers.get('User-Agent'), 400);
  const country = cleanText(cf.country, 8);
  const city = cleanText(cf.city, 80);
  const region = cleanText(cf.region, 80);
  const asn = Number.isFinite(cf.asn) ? Number(cf.asn) : null;
  const colo = cleanText(cf.colo, 16);
  const isBot = userAgent && BOT_RE.test(userAgent) ? 1 : 0;

  return env.DB.prepare(
    `INSERT INTO events
      (type, ip, created_at, tehran_time, tehran_date, country, city, region, asn, colo, user_agent, path, referrer, visitor_id, is_bot)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    type,
    ip,
    utcIso,
    tehranTime,
    tehranDate,
    country,
    city,
    region,
    asn,
    colo,
    userAgent,
    cleanText(extra.path, 200),
    cleanText(extra.referrer, 300),
    cleanText(extra.visitorId, 64),
    isBot
  );
}

async function handleApi(request, env, url) {
  const { pathname } = url;

  if (pathname === '/api/stats') {
    if (request.method !== 'GET' && request.method !== 'HEAD') return methodNotAllowed('GET, HEAD');
    const row = await env.DB.prepare("SELECT COUNT(*) AS count FROM events WHERE type = 'sympathy'").first();
    return jsonResponse({ sympathy: Number(row?.count || 0) });
  }

  if (pathname === '/api/visit') {
    if (request.method !== 'POST') return methodNotAllowed('POST');
    const body = await readJsonBody(request);
    if (!body) return jsonResponse({ error: 'invalid_body' }, { status: 400 });
    await buildEventStatement(env, request, 'visit', {
      path: body.path || '/',
      referrer: body.referrer || null,
      visitorId: body.visitorId || null,
    }).run();
    return jsonResponse({ ok: true });
  }

  if (pathname === '/api/sympathy') {
    if (request.method !== 'POST') return methodNotAllowed('POST');
    const body = await readJsonBody(request);
    if (!body) return jsonResponse({ error: 'invalid_body' }, { status: 400 });

    const insert = buildEventStatement(env, request, 'sympathy', {
      path: body.path || null,
      visitorId: body.visitorId || null,
    });
    const countQuery = env.DB.prepare("SELECT COUNT(*) AS count FROM events WHERE type = 'sympathy'");
    const results = await env.DB.batch([insert, countQuery]);
    const count = Number(results[1]?.results?.[0]?.count || 0);
    return jsonResponse({ ok: true, count });
  }

  return jsonResponse({ error: 'not_found' }, { status: 404 });
}

/* ---------- احراز هویت ادمین ---------- */

function parseCookies(header) {
  const cookies = {};
  for (const part of String(header || '').split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    const name = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    try {
      cookies[name] = decodeURIComponent(value);
    } catch {
      cookies[name] = value;
    }
  }
  return cookies;
}

function toBase64Url(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function adminSessionToken(env) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(env.ADMIN_KEY),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(ADMIN_SESSION_LABEL));
  return toBase64Url(signature);
}

async function sha256(value) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(String(value))));
}

async function safeEqual(a, b) {
  const [left, right] = await Promise.all([sha256(a), sha256(b)]);
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}

async function isAdmin(request, env) {
  if (!env.ADMIN_KEY) return false;
  const token = parseCookies(request.headers.get('Cookie'))[ADMIN_COOKIE];
  if (!token) return false;
  return safeEqual(token, await adminSessionToken(env));
}

function sessionCookie(token, url) {
  const secure = url.protocol === 'https:' ? '; Secure' : '';
  return `${ADMIN_COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000${secure}`;
}

/* ---------- پنل ادمین ---------- */

const ADMIN_CSS = `
@font-face{font-family:'Vazirmatn';font-style:normal;font-weight:100 900;font-display:swap;src:url('/assets/fonts/vazirmatn-arabic.woff2') format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+200C-200E,U+2010-2011,U+FB50-FDFF,U+FE70-FEFC}
@font-face{font-family:'Vazirmatn';font-style:normal;font-weight:100 900;font-display:swap;src:url('/assets/fonts/vazirmatn-latin.woff2') format('woff2');unicode-range:U+0000-00FF,U+2000-206F}
*{box-sizing:border-box}
body{margin:0;background:#080808;color:#ededed;font-family:'Vazirmatn',Tahoma,sans-serif;font-size:14px;line-height:1.8}
a{color:#fff}
.wrap{max-width:1320px;margin:0 auto;padding:24px 18px 60px}
.top{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:22px}
.brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:18px}
.brand i{width:10px;height:10px;border-radius:50%;background:#fff;box-shadow:0 0 0 4px rgba(255,255,255,.12);display:inline-block}
.muted{color:#8f8f8f}
.btn{display:inline-flex;align-items:center;gap:7px;padding:7px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.04);color:#f2f2f2;font-family:inherit;font-size:12.5px;font-weight:600;text-decoration:none;cursor:pointer}
.btn:hover{border-color:rgba(255,255,255,.45);background:rgba(255,255,255,.09)}
.btn--solid{background:#f5f5f5;color:#080808;border-color:#f5f5f5}
.btn--solid:hover{background:#fff;border-color:#fff}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:22px}
.card{border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:14px 16px;background:linear-gradient(160deg,rgba(255,255,255,.055),rgba(255,255,255,.015))}
.card b{display:block;font-size:26px;font-weight:800;line-height:1.3;letter-spacing:-.02em}
.card span{color:#9b9b9b;font-size:12px}
.toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.tabs{display:flex;gap:7px;flex-wrap:wrap}
.tab{padding:6px 13px;border-radius:999px;border:1px solid rgba(255,255,255,.14);color:#bdbdbd;text-decoration:none;font-size:12.5px;font-weight:600}
.tab:hover{color:#fff;border-color:rgba(255,255,255,.35)}
.tab.on{background:#f5f5f5;color:#080808;border-color:#f5f5f5}
.actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.tablebox{border:1px solid rgba(255,255,255,.12);border-radius:16px;overflow:auto;background:rgba(255,255,255,.02)}
table{width:100%;border-collapse:collapse;min-width:1080px}
th,td{padding:10px 12px;border-bottom:1px solid rgba(255,255,255,.075);text-align:right;vertical-align:top;white-space:nowrap}
th{position:sticky;top:0;background:#111;color:#a9a9a9;font-size:11.5px;font-weight:600;z-index:1}
tr:last-child td{border-bottom:0}
td.ip{font-family:Consolas,Monaco,monospace;font-weight:700;color:#fff;direction:ltr;text-align:right}
td.small{font-size:11.5px;color:#b9b9b9;max-width:290px;white-space:normal;word-break:break-word}
td.time{font-variant-numeric:tabular-nums;color:#d6d6d6}
.badge{display:inline-block;padding:2px 9px;border-radius:999px;font-size:11px;font-weight:700;border:1px solid rgba(255,255,255,.2)}
.badge.visit{background:rgba(255,255,255,.08);color:#e8e8e8}
.badge.sympathy{background:#f5f5f5;color:#080808;border-color:#f5f5f5}
.badge.bot{background:transparent;color:#8b8b8b;border-style:dashed;margin-inline-start:5px}
.empty{padding:46px 18px;text-align:center;color:#8d8d8d}
.pager{display:flex;align-items:center;justify-content:center;gap:12px;margin-top:16px;flex-wrap:wrap}
.pager .muted{font-size:12px}
.login{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:22px}
.loginbox{width:min(420px,100%);border:1px solid rgba(255,255,255,.14);border-radius:22px;padding:28px 26px;background:linear-gradient(160deg,rgba(255,255,255,.07),rgba(255,255,255,.02))}
.loginbox h1{font-size:21px;margin:0 0 6px}
.loginbox p{margin:0 0 20px;color:#989898;font-size:13px}
.loginbox label{display:block;font-size:12px;color:#b8b8b8;margin-bottom:7px}
.loginbox input{width:100%;padding:11px 13px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:#0d0d0d;color:#fff;font-family:Consolas,Monaco,monospace;font-size:13px;direction:ltr;text-align:left;outline:none}
.loginbox input:focus{border-color:rgba(255,255,255,.55)}
.loginbox button{width:100%;margin-top:14px;padding:11px 14px;border-radius:12px;border:0;background:#f5f5f5;color:#080808;font-family:inherit;font-weight:800;font-size:14px;cursor:pointer}
.loginbox button:hover{background:#fff}
.err{margin:0 0 14px;padding:9px 12px;border-radius:10px;border:1px solid rgba(255,110,110,.4);background:rgba(255,110,110,.1);color:#ffb4b4;font-size:12.5px}
.hint{margin-top:16px;color:#777;font-size:11.5px}
`;

function adminDocument(title, body, bodyClass = '') {
  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex, nofollow">
<title>${escapeHtml(title)}</title>
<style>${ADMIN_CSS}</style>
</head>
<body class="${bodyClass}">
${body}
</body>
</html>`;
}

function renderLogin(errorMessage = '', status = 200) {
  const error = errorMessage ? `<p class="err">${escapeHtml(errorMessage)}</p>` : '';
  const body = `<main class="login">
  <form class="loginbox" method="POST" action="/admin/login" autocomplete="off">
    <h1>پنل مدیریت Count Down</h1>
    <p>برای دیدن IP بازدیدکننده‌ها و کلیک‌های همدردی، کلید مدیریت رو وارد کن.</p>
    ${error}
    <label for="key">کلید مدیریت</label>
    <input id="key" name="key" type="password" required autofocus spellcheck="false" autocomplete="current-password" placeholder="ADMIN_KEY">
    <button type="submit">ورود به پنل</button>
    <p class="hint">این صفحه فقط برای صاحب سایت است و در مرورگرهای جستجو ایندکس نمی‌شود.</p>
  </form>
</main>`;
  return htmlResponse(adminDocument('ورود مدیر | Count Down', body), status);
}

function redirectResponse(location, extraHeaders = {}) {
  return new Response(null, {
    status: 303,
    headers: { Location: location, 'Cache-Control': 'no-store', ...extraHeaders },
  });
}

async function handleAdminLogin(request, env, url) {
  if (request.method !== 'POST') return redirectResponse('/admin');
  if (!env.ADMIN_KEY) return renderLogin('کلید مدیریت روی سرور تنظیم نشده (ADMIN_KEY).', 503);

  let key = '';
  try {
    const form = await request.formData();
    key = String(form.get('key') || '');
  } catch {
    return renderLogin('درخواست نامعتبر بود.', 400);
  }

  if (await safeEqual(key, env.ADMIN_KEY)) {
    const token = await adminSessionToken(env);
    return redirectResponse('/admin', { 'Set-Cookie': sessionCookie(token, url) });
  }

  // تأخیر کوتاه برای سخت‌تر کردن حمله‌ی حدس کلید
  await new Promise((resolve) => setTimeout(resolve, 500));
  return renderLogin('کلید اشتباهه. دوباره امتحان کن.', 401);
}

async function handleAdminLogout(url) {
  const secure = url.protocol === 'https:' ? '; Secure' : '';
  return redirectResponse('/admin', {
    'Set-Cookie': `${ADMIN_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`,
  });
}

function buildFilter(url) {
  const typeParam = url.searchParams.get('type');
  const type = typeParam === 'visit' || typeParam === 'sympathy' ? typeParam : 'all';
  const humanOnly = url.searchParams.get('human') === '1';
  const page = Math.max(1, Number.parseInt(url.searchParams.get('page') || '1', 10) || 1);

  const conditions = [];
  const params = [];
  if (type !== 'all') {
    conditions.push('type = ?');
    params.push(type);
  }
  if (humanOnly) conditions.push('is_bot = 0');

  return { type, humanOnly, page, whereSql: conditions.length ? `WHERE ${conditions.join(' AND ')}` : '', params };
}

function adminHref({ type = 'all', humanOnly = false, page = 1 }) {
  const params = new URLSearchParams();
  if (type !== 'all') params.set('type', type);
  if (humanOnly) params.set('human', '1');
  if (page > 1) params.set('page', String(page));
  const qs = params.toString();
  return qs ? `/admin?${qs}` : '/admin';
}

function exportHref({ type = 'all', humanOnly = false }) {
  const params = new URLSearchParams();
  if (type !== 'all') params.set('type', type);
  if (humanOnly) params.set('human', '1');
  const qs = params.toString();
  return qs ? `/admin/export?${qs}` : '/admin/export';
}

const firstCount = (result) => Number(result?.results?.[0]?.c || 0);

async function renderDashboard(request, env, url) {
  if (!(await isAdmin(request, env))) return renderLogin('', 200);

  const filter = buildFilter(url);
  const { type, humanOnly, page, whereSql, params } = filter;
  const offset = (page - 1) * PAGE_SIZE;
  const today = timeParts(new Date()).tehranDate;

  const [summaryResults, totalRow, rowsResult] = await Promise.all([
    env.DB.batch([
      env.DB.prepare("SELECT COUNT(*) AS c FROM events WHERE type = 'visit'"),
      env.DB.prepare("SELECT COUNT(DISTINCT ip) AS c FROM events WHERE type = 'visit'"),
      env.DB.prepare("SELECT COUNT(*) AS c FROM events WHERE type = 'sympathy'"),
      env.DB.prepare("SELECT COUNT(DISTINCT ip) AS c FROM events WHERE type = 'sympathy'"),
      env.DB.prepare("SELECT COUNT(*) AS c FROM events WHERE type = 'visit' AND tehran_date = ?").bind(today),
      env.DB.prepare("SELECT COUNT(*) AS c FROM events WHERE type = 'sympathy' AND tehran_date = ?").bind(today),
    ]),
    env.DB.prepare(`SELECT COUNT(*) AS c FROM events ${whereSql}`).bind(...params).first(),
    env.DB.prepare(`SELECT * FROM events ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`)
      .bind(...params, PAGE_SIZE, offset)
      .all(),
  ]);

  const stats = summaryResults.map(firstCount);
  const total = Number(totalRow?.c || 0);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const rows = rowsResult.results || [];

  const tabLink = (key, label) =>
    `<a class="tab${type === key ? ' on' : ''}" href="${adminHref({ type: key, humanOnly, page: 1 })}">${label}</a>`;

  const rowsHtml = rows.length
    ? rows
        .map((row) => {
          const typeBadge =
            row.type === 'sympathy'
              ? '<span class="badge sympathy">همدردی 💔</span>'
              : '<span class="badge visit">بازدید</span>';
          const botBadge = row.is_bot ? '<span class="badge bot">ربات</span>' : '';
          const location = [row.city, row.region, row.country].filter(Boolean).join('، ') || '—';
          const network = row.asn ? `AS${row.asn}${row.colo ? ` · ${row.colo}` : ''}` : row.colo || '—';
          const pageInfo = [];
          if (row.path) pageInfo.push(`<span dir="ltr">${escapeHtml(row.path)}</span>`);
          if (row.referrer) pageInfo.push(`<span class="muted">از:</span> <span dir="ltr">${escapeHtml(row.referrer)}</span>`);
          return `<tr>
            <td>${typeBadge}${botBadge}</td>
            <td class="ip">${escapeHtml(row.ip || '—')}</td>
            <td class="time" dir="ltr">${escapeHtml(faDigits(row.tehran_time || '—'))}</td>
            <td class="time" dir="ltr">${escapeHtml(faDigits(String(row.created_at || '').replace('T', ' ').slice(0, 19)))}</td>
            <td>${escapeHtml(location)}</td>
            <td class="small">${escapeHtml(network)}</td>
            <td class="small">${pageInfo.join('<br>') || '—'}</td>
            <td class="small">${row.user_agent ? `<span title="${escapeHtml(row.user_agent)}">${escapeHtml(row.user_agent)}</span>` : '—'}</td>
            <td class="small"><span dir="ltr">${escapeHtml(row.visitor_id ? row.visitor_id.slice(0, 12) : '—')}</span></td>
          </tr>`;
        })
        .join('')
    : `<tr><td colspan="9"><div class="empty">هنوز رویدادی با این فیلتر ثبت نشده.</div></td></tr>`;

  const pageLink = (targetPage) =>
    `<a class="btn" href="${adminHref({ type, humanOnly, page: targetPage })}">${targetPage < page ? 'صفحه‌ی قبل' : 'صفحه‌ی بعد'}</a>`;

  const body = `<div class="wrap">
  <div class="top">
    <div class="brand"><i></i> پنل مدیریت Count Down</div>
    <div class="actions">
      <a class="btn btn--solid" href="${exportHref({ type, humanOnly })}">خروجی CSV</a>
      <a class="btn" href="/admin">به‌روزرسانی</a>
      <form method="POST" action="/admin/logout" style="margin:0"><button class="btn" type="submit">خروج</button></form>
    </div>
  </div>

  <div class="cards">
    <div class="card"><b>${escapeHtml(faDigits(stats[0]))}</b><span>کل بازدیدهای ثبت‌شده</span></div>
    <div class="card"><b>${escapeHtml(faDigits(stats[1]))}</b><span>IP یکتای بازدیدکننده‌ها</span></div>
    <div class="card"><b>${escapeHtml(faDigits(stats[2]))}</b><span>کل همدردی‌ها (جهانی)</span></div>
    <div class="card"><b>${escapeHtml(faDigits(stats[3]))}</b><span>IP یکتای همدردی‌ها</span></div>
    <div class="card"><b>${escapeHtml(faDigits(stats[4]))}</b><span>بازدید امروز (${escapeHtml(faDigits(today))})</span></div>
    <div class="card"><b>${escapeHtml(faDigits(stats[5]))}</b><span>همدردی امروز</span></div>
  </div>

  <div class="toolbar">
    <div class="tabs">
      ${tabLink('all', 'همه')}
      ${tabLink('visit', 'بازدیدها')}
      ${tabLink('sympathy', 'همدردی‌ها')}
      <a class="tab${humanOnly ? ' on' : ''}" href="${adminHref({ type, humanOnly: !humanOnly, page: 1 })}">${humanOnly ? '✓ ' : ''}فقط غیرربات‌ها</a>
    </div>
    <div class="muted">${escapeHtml(faDigits(total))} رویداد · صفحه‌ی ${escapeHtml(faDigits(page))} از ${escapeHtml(faDigits(totalPages))}</div>
  </div>

  <div class="tablebox">
    <table>
      <thead>
        <tr>
          <th>نوع</th><th>IP</th><th>زمان تهران</th><th>زمان UTC</th><th>موقعیت</th><th>شبکه</th><th>صفحه / مبدا</th><th>مرورگر (User-Agent)</th><th>شناسه‌ی بازدیدکننده</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  </div>

  <div class="pager">
    ${page > 1 ? pageLink(page - 1) : ''}
    <span class="muted">صفحه‌ی ${escapeHtml(faDigits(page))} از ${escapeHtml(faDigits(totalPages))}</span>
    ${page < totalPages ? pageLink(page + 1) : ''}
  </div>
</div>`;

  return htmlResponse(adminDocument('پنل مدیریت | Count Down', body));
}

function csvCell(value) {
  if (value === null || value === undefined) return '';
  const text = String(value).replace(/"/g, '""');
  return /[",\r\n]/.test(text) ? `"${text}"` : text;
}

async function handleAdminExport(request, env, url) {
  if (!(await isAdmin(request, env))) return redirectResponse('/admin');
  const filter = buildFilter(url);
  const condition = filter.whereSql;
  const result = await env.DB.prepare(`SELECT * FROM events ${condition} ORDER BY id DESC`).bind(...filter.params).all();
  const rows = result.results || [];
  const columns = [
    ['id', 'id'],
    ['type', 'type'],
    ['ip', 'ip'],
    ['created_at_utc', 'created_at'],
    ['tehran_time', 'tehran_time'],
    ['tehran_date', 'tehran_date'],
    ['country', 'country'],
    ['city', 'city'],
    ['region', 'region'],
    ['asn', 'asn'],
    ['colo', 'colo'],
    ['path', 'path'],
    ['referrer', 'referrer'],
    ['visitor_id', 'visitor_id'],
    ['is_bot', 'is_bot'],
    ['user_agent', 'user_agent'],
  ];
  const lines = [columns.map(([label]) => label).join(',')];
  for (const row of rows) {
    lines.push(columns.map(([, key]) => csvCell(row[key])).join(','));
  }
  const csv = `\ufeff${lines.join('\r\n')}\r\n`;
  const stamp = timeParts(new Date()).tehranDate;
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="count-down-${filter.type}-${stamp}.csv"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

async function handleAdmin(request, env, url) {
  const { pathname } = url;
  if (pathname === '/admin/login') return handleAdminLogin(request, env, url);
  if (pathname === '/admin/logout') {
    if (request.method !== 'POST') return redirectResponse('/admin');
    return handleAdminLogout(url);
  }
  if (pathname === '/admin/export') {
    if (request.method !== 'GET') return methodNotAllowed('GET');
    return handleAdminExport(request, env, url);
  }
  if (pathname === '/admin' || pathname === '/admin/') {
    if (request.method !== 'GET') return methodNotAllowed('GET');
    return renderDashboard(request, env, url);
  }
  return htmlResponse(adminDocument('پیدا نشد | Count Down', '<div class="wrap"><p>صفحه پیدا نشد. <a href="/admin">برگشت به پنل</a></p></div>'), 404);
}

/* ---------- روتر اصلی ---------- */

async function handleRequest(request, env) {
  const url = new URL(request.url);
  const { pathname } = url;

  if (pathname === '/api' || pathname.startsWith('/api/')) return handleApi(request, env, url);
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return handleAdmin(request, env, url);

  if ((pathname === '/' || pathname === '/index.html') && (request.method === 'GET' || request.method === 'HEAD')) {
    const assetUrl = new URL(request.url);
    assetUrl.pathname = '/index.html';
    assetUrl.search = '';
    const assetResponse = await env.ASSETS.fetch(new Request(assetUrl.toString(), { method: 'GET' }));
    if (!assetResponse.ok) return env.ASSETS.fetch(request);
    const html = injectMeta(await assetResponse.text(), previewDescription());
    return new Response(request.method === 'HEAD' ? null : html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      },
    });
  }

  return env.ASSETS.fetch(request);
}

export default {
  async fetch(request, env) {
    try {
      return await handleRequest(request, env);
    } catch (error) {
      console.error('Worker error:', error);
      return jsonResponse({ error: 'internal_error' }, { status: 500 });
    }
  },
};
