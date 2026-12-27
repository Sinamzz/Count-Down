/* =========================================================
   تایمر کنکور — منطق صفحه
   ۱) شمارش معکوس
   ۲) دکمه‌ی همدردی 💔 + شمارنده
   ۳) افکت مربع‌های مشکی و اتصال به پس‌زمینه‌ی سه‌بعدی
   ========================================================= */

/* مهلت: ۱۰ تیر ۱۴۰۶، ساعت ۸:۰۰ صبح به وقت تهران (UTC+03:30)
   برای تغییر تاریخ فقط همین یک خط رو عوض کن. */
const TARGET = new Date('2027-07-01T08:00:00+03:30');
const TARGET_TIME = TARGET.getTime();

const faNumber = new Intl.NumberFormat('fa-IR', { useGrouping: false });
const ZERO = '۰';
const BASE_TITLE = document.title;
const FINISHED_TEXT = 'رسید! حالا وقتشه بترکونی.';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const $ = (id) => document.getElementById(id);
const els = {
  timer: $('timer'),
  days: $('days'),
  hours: $('hours'),
  minutes: $('minutes'),
  seconds: $('seconds'),
  examDate: $('exam-date-text'),
  sympathyBtn: $('sympathy-btn'),
  sympathyCount: $('sympathy-count'),
  classicFx: $('classic-fx'),
  scene: $('scene'),
};

/* ---------- تاریخ شمسی زیر تایمر ---------- */
try {
  const persianDate = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    timeZone: 'Asia/Tehran',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const parts = persianDate.formatToParts(TARGET);
  const part = (type) => (parts.find((item) => item.type === type) || {}).value || '';
  const formattedDate = [part('weekday'), part('day'), part('month'), part('year')].filter(Boolean).join(' ');
  if (formattedDate) {
    els.examDate.textContent = `${formattedDate} · ساعت ۸:۰۰ صبح`;
  }
} catch (error) {
  // اگه مرورگر تقویم شمسی نداشت، همون متن پیش‌فرض HTML می‌مونه.
}

/* ---------- نمایش ارقام با عرض ثابت (بدون جابه‌جایی/لرزش) ---------- */
function setDigits(element, value, minSlots) {
  let chars = faNumber.format(value).split('');
  if (chars.length < minSlots) {
    chars = ZERO.repeat(minSlots - chars.length).split('').concat(chars);
  }

  while (element.children.length < chars.length) {
    const span = document.createElement('span');
    span.className = 'digit';
    element.appendChild(span);
  }
  while (element.children.length > chars.length) {
    element.lastElementChild.remove();
  }

  for (let i = 0; i < chars.length; i++) {
    const span = element.children[i];
    if (span.textContent !== chars[i]) span.textContent = chars[i];
  }
}

/* ---------- شمارش معکوس ---------- */
let timerId = 0;
let finished = false;

function updateCountdown() {
  const now = Date.now();
  const remaining = TARGET_TIME - now;
  const clamped = Math.max(0, remaining);
  // ceil تا در ثانیه‌ی آخر، قبل از رسیدن کامل به هدف، عدد ۰۰ زودتر از موعد نمایش داده نشه
  const totalSeconds = Math.ceil(clamped / 1000);

  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  setDigits(els.days, days, 3);
  setDigits(els.hours, hours, 2);
  setDigits(els.minutes, minutes, 2);
  setDigits(els.seconds, seconds, 2);

  const label = remaining <= 0
    ? 'زمان باقی‌مانده تا کنکور: رسید'
    : `زمان باقی‌مانده تا کنکور: ${faNumber.format(days)} روز، ${faNumber.format(hours)} ساعت، ${faNumber.format(minutes)} دقیقه و ${faNumber.format(seconds)} ثانیه`;
  if (els.timer.getAttribute('aria-label') !== label) {
    els.timer.setAttribute('aria-label', label);
  }

  if (remaining <= 0) {
    if (!finished) {
      finished = true;
      document.body.classList.add('is-finished');
      els.examDate.textContent = FINISHED_TEXT;
      document.title = 'رسید!';
    }
  } else if (finished) {
    finished = false;
    document.body.classList.remove('is-finished');
    document.title = BASE_TITLE;
  }
}

function tick() {
  window.clearTimeout(timerId);
  updateCountdown();
  // همگام با مرز ثانیه‌ی ساعت تا پرش نداشته باشیم
  const delay = 1000 - (Date.now() % 1000) + 20;
  timerId = window.setTimeout(tick, delay);
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) tick();
});

tick();

/* اگه محتوا از ارتفاع صفحه بیشتر شد (مثلاً صفحه‌های خیلی کوتاه)، اسکرول لمسی فعال بمونه */
function updatePageScrollClass() {
  const overflowing = document.documentElement.scrollHeight > window.innerHeight + 4;
  document.documentElement.classList.toggle('allow-page-scroll', overflowing);
}

updatePageScrollClass();
window.addEventListener('resize', updatePageScrollClass, { passive: true });
window.addEventListener('load', updatePageScrollClass);

/* ---------- شناسه‌ی بازدیدکننده + ثبت بازدید ---------- */
const VISITOR_KEY = 'countdown-visitor-id-v1';

function getVisitorId() {
  try {
    let id = window.localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id =
        window.crypto && typeof window.crypto.randomUUID === 'function'
          ? window.crypto.randomUUID()
          : `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch (error) {
    return null;
  }
}

const visitorId = getVisitorId();

/* ---------- آدرس API ----------
   روی دامنه‌ی Cloudflare، API همون‌جاست (same-origin).
   روی آینه‌ی GitHub Pages، درخواست‌ها به Worker کلادفلر می‌رن؛
   اول workers.dev امتحان می‌شه و اگه در دسترس نبود، دامنه‌ی اصلی. */
const API_CANDIDATES = window.location.hostname.endsWith('.github.io')
  ? ['https://count-down.sinamz.workers.dev', 'https://sinamz.dpdns.org']
  : [''];
let activeApiBase = null;

async function apiFetch(path, options = {}) {
  const bases = activeApiBase !== null ? [activeApiBase] : API_CANDIDATES;
  let lastError = null;

  for (const base of bases) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch(`${base}${path}`, {
        cache: 'no-store',
        ...options,
        credentials: base ? 'omit' : 'same-origin',
        signal: controller.signal,
      });
      window.clearTimeout(timeoutId);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      if (activeApiBase === null) activeApiBase = base;
      return response;
    } catch (error) {
      window.clearTimeout(timeoutId);
      lastError = error;
    }
  }

  // شاید پایه‌ی قبلی موقتاً قطع شده؛ دفعه‌ی بعد دوباره همه رو امتحان کن
  if (activeApiBase !== null) activeApiBase = null;
  throw lastError || new Error('API unavailable');
}

function postJson(path, payload) {
  return apiFetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
  }).then((response) => response.json());
}

function currentPath() {
  return `${window.location.pathname}${window.location.search}`;
}

function trackVisit() {
  postJson('/api/visit', {
    path: currentPath(),
    referrer: document.referrer || null,
    visitorId,
  }).catch((error) => console.warn('ثبت بازدید ناموفق بود:', error.message));
}

trackVisit();

/* ---------- دکمه‌ی همدردی 💔 (شمارنده‌ی جهانی) ---------- */
let serverSympathy = 0;
let pendingSympathy = 0;
let sympathyReady = false;
let sympathyQueue = Promise.resolve();

function renderSympathy() {
  const total = serverSympathy + pendingSympathy;
  els.sympathyCount.textContent = sympathyReady || pendingSympathy > 0 ? `${faNumber.format(total)} بار` : '— بار';
}

function restartAnimation(element, className) {
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
}

function loadSympathyStats() {
  apiFetch('/api/stats')
    .then((response) => response.json())
    .then((data) => {
      const count = Number(data.sympathy);
      if (Number.isFinite(count)) serverSympathy = Math.max(serverSympathy, count);
      sympathyReady = true;
      renderSympathy();
    })
    .catch((error) => {
      console.warn('دریافت شمارنده‌ی همدردی ناموفق بود:', error.message);
      renderSympathy();
    });
}

renderSympathy();
loadSympathyStats();

els.sympathyBtn.addEventListener('click', () => {
  pendingSympathy += 1;
  renderSympathy();
  restartAnimation(els.sympathyBtn, 'is-clicked');
  restartAnimation(els.sympathyCount, 'is-bumped');

  // درخواست‌ها به‌ترتیب صف می‌شن تا عدد نمایش‌داده‌شده با شمارنده‌ی سرور هماهنگ بمونه
  sympathyQueue = sympathyQueue.then(async () => {
    try {
      const data = await postJson('/api/sympathy', { path: currentPath(), visitorId });
      const count = Number(data.count);
      if (Number.isFinite(count)) serverSympathy = Math.max(serverSympathy, count);
      else serverSympathy += 1;
      sympathyReady = true;
    } catch (error) {
      console.warn('ثبت همدردی ناموفق بود:', error.message);
    } finally {
      pendingSympathy = Math.max(0, pendingSympathy - 1);
      renderSympathy();
    }
  });
});

els.sympathyBtn.addEventListener('animationend', (event) => {
  if (event.animationName === 'heartBreak') els.sympathyBtn.classList.remove('is-clicked');
});

els.sympathyCount.addEventListener('animationend', (event) => {
  if (event.animationName === 'countPop') els.sympathyCount.classList.remove('is-bumped');
});

// هر ۳۰ ثانیه شمارنده‌ی جهانی رو تازه کن تا کلیک بقیه هم دیده بشه
window.setInterval(() => {
  if (!document.hidden) loadSympathyStats();
}, 30000);

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) loadSympathyStats();
});

/* ---------- افکت کلاسیک: مربع‌های مشکی پس از کلیک روی اجرام سه‌بعدی ---------- */
function classicBurst(x, y) {
  if (reduceMotion.matches || !els.classicFx) return;

  const fragment = document.createDocumentFragment();

  // سه قاب مربعی هم‌مرکز که مثل مهر کلاسیک باز و محو می‌شن
  const ringSizes = [116, 174, 232];
  const ringRotations = [0, 22, 0];
  for (let i = 0; i < ringSizes.length; i++) {
    const ring = document.createElement('i');
    ring.className = 'square-ring';
    ring.style.setProperty('--x', `${x}px`);
    ring.style.setProperty('--y', `${y}px`);
    ring.style.setProperty('--ring', `${ringSizes[i]}px`);
    ring.style.setProperty('--rot', `${ringRotations[i]}deg`);
    ring.style.setProperty('--delay', `${(i * 0.055).toFixed(3)}s`);
    ring.addEventListener('animationend', () => ring.remove(), { once: true });
    fragment.appendChild(ring);
  }

  // پانزده مربع مشکی با حاشیه‌ی سفید + سه مربع سفید برای کنتراست
  const count = 18;
  for (let i = 0; i < count; i++) {
    const bit = document.createElement('i');
    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.36;
    const distance = 64 + Math.random() * 96;
    const size = 9 + Math.random() * 10;
    const inverted = i % 6 === 5;

    bit.className = 'square-bit';
    bit.style.setProperty('--x', `${x}px`);
    bit.style.setProperty('--y', `${y}px`);
    bit.style.setProperty('--size', `${size.toFixed(1)}px`);
    bit.style.setProperty('--dx', `${(Math.cos(angle) * distance).toFixed(0)}px`);
    bit.style.setProperty('--dy', `${(Math.sin(angle) * distance).toFixed(0)}px`);
    bit.style.setProperty('--rot', `${((Math.random() < 0.5 ? -1 : 1) * (120 + Math.random() * 300)).toFixed(0)}deg`);
    bit.style.setProperty('--duration', `${(0.7 + Math.random() * 0.28).toFixed(2)}s`);
    bit.style.setProperty('--delay', `${(Math.random() * 0.045).toFixed(3)}s`);
    bit.style.setProperty('--fill', inverted ? '#fafafa' : '#050505');
    bit.style.setProperty('--border', inverted ? '#050505' : '#ffffff');
    bit.addEventListener('animationend', () => bit.remove(), { once: true });
    fragment.appendChild(bit);
  }

  els.classicFx.appendChild(fragment);
}

/* ---------- پس‌زمینه‌ی سه‌بعدی ---------- */
if (els.scene) {
  import('./scene.js')
    .then(({ initBackground }) => {
      initBackground(els.scene, {
        onActivate: (x, y) => classicBurst(x, y),
      });
    })
    .catch((error) => {
      console.warn('پس‌زمینه‌ی سه‌بعدی بارگذاری نشد؛ صفحه بدون اون هم کار می‌کنه.', error);
    });
}
