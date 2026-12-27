import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

/*
  تصویر پیش‌نمایش (OG Image) را از خود سایت می‌سازد:
  - فقط عدد روزها نمایش داده می‌شه و ساعت/دقیقه/ثانیه به صورت -- هستن
  - شمارنده‌ی همدردی از API گرفته می‌شه
  - خروجی خام ۲۴۰۰×۱۲۶۰ هست و با resize-og.py به ۱۲۰۰×۶۳۰ تبدیل می‌شه
*/

const root = process.cwd();
const publicDir = path.join(root, 'public');
const rawOutput = path.join(root, process.argv[2] || 'og-raw.png');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
};

const server = http.createServer((req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    pathname = '/';
  }
  if (pathname === '/') pathname = '/index.html';
  const filePath = path.join(publicDir, pathname);
  if (!filePath.startsWith(publicDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('not found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;

async function fetchGlobalCount() {
  const bases = ['https://count-down.sinamz.workers.dev', 'https://sinamz.dpdns.org'];
  for (const base of bases) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const response = await fetch(`${base}/api/stats`, { cache: 'no-store', signal: controller.signal });
      clearTimeout(timeout);
      if (!response.ok) continue;
      const data = await response.json();
      const count = Number(data.sympathy);
      if (Number.isFinite(count)) return count;
    } catch {
      // try next base
    }
  }
  return null;
}

const globalCount = await fetchGlobalCount();
const faNumber = new Intl.NumberFormat('fa-IR', { useGrouping: false });
const countLabel = globalCount === null ? '— بار' : `${faNumber.format(globalCount)} بار`;

const chromeCandidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/opt/google/chrome/chrome',
].filter(Boolean);
const executablePath = chromeCandidates.find((candidate) => fs.existsSync(candidate));

const browser = await chromium.launch({
  ...(executablePath ? { executablePath } : { channel: 'chrome' }),
  headless: true,
  args: [
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--enable-webgl',
    '--hide-scrollbars',
    '--force-color-profile=srgb',
    '--font-render-hinting=none',
  ],
});

try {
  const context = await browser.newContext({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 2,
    colorScheme: 'dark',
  });
  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
  await page.waitForFunction(() => document.documentElement.classList.contains('scene-ready'), null, { timeout: 20000 }).catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1800);

  // تایمر را متوقف کن تا مقدارهای -- رو بازنویسی نکنه
  await page.evaluate(() => {
    window.setTimeout = () => 0;
  });
  await page.waitForTimeout(1250);

  const info = await page.evaluate((label) => {
    const days = document.getElementById('days').textContent;
    for (const id of ['hours', 'minutes', 'seconds']) {
      document.querySelectorAll(`#${id} .digit`).forEach((span) => {
        span.textContent = '-';
      });
    }
    document.getElementById('sympathy-count').textContent = label;
    return {
      days,
      hours: document.getElementById('hours').textContent,
      minutes: document.getElementById('minutes').textContent,
      seconds: document.getElementById('seconds').textContent,
      count: label,
    };
  }, countLabel);

  await page.waitForTimeout(160);
  await page.screenshot({ path: rawOutput, type: 'png' });
  console.log(`OG raw screenshot saved: ${rawOutput}`, JSON.stringify(info));
} finally {
  await browser.close();
  server.close();
}
