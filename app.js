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
      document.title = 'رسید پسر!';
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

/* ---------- دکمه‌ی همدردی 💔 ---------- */
const SYMPATHY_KEY = 'konkur-sympathy-count-v1';
let sympathyCount = 0;

try {
  const stored = Number.parseInt(window.localStorage.getItem(SYMPATHY_KEY) || '0', 10);
  if (Number.isFinite(stored) && stored > 0) sympathyCount = stored;
} catch (error) {
  // اگه localStorage در دسترس نبود، شمارنده فقط توی همین صفحه کار می‌کنه.
}

function renderSympathy(value) {
  els.sympathyCount.textContent = `${faNumber.format(value)} بار`;
}

function saveSympathy(value) {
  try {
    window.localStorage.setItem(SYMPATHY_KEY, String(value));
  } catch (error) {
    // بی‌خیال؛ ذخیره‌نشدن شمارنده چیزی رو خراب نمی‌کنه.
  }
}

function restartAnimation(element, className) {
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
}

renderSympathy(sympathyCount);

els.sympathyBtn.addEventListener('click', () => {
  sympathyCount += 1;
  renderSympathy(sympathyCount);
  saveSympathy(sympathyCount);
  restartAnimation(els.sympathyBtn, 'is-clicked');
  restartAnimation(els.sympathyCount, 'is-bumped');
});

els.sympathyBtn.addEventListener('animationend', (event) => {
  if (event.animationName === 'heartBreak') els.sympathyBtn.classList.remove('is-clicked');
});

els.sympathyCount.addEventListener('animationend', (event) => {
  if (event.animationName === 'countPop') els.sympathyCount.classList.remove('is-bumped');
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
