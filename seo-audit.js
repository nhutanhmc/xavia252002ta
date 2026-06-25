// Mini on-page SEO audit logic. Export runAudit(url).
// Node 18+ (native fetch). Dep: cheerio.  Install: npm i cheerio

import * as cheerio from 'cheerio';

const C = { red: '\x1b[31m', yel: '\x1b[33m', grn: '\x1b[32m', dim: '\x1b[2m', rst: '\x1b[0m' };

// Returns true if all checks pass (no FAIL), false otherwise.
export async function runAudit(url) {
  const checks = [];
  const ok   = (m) => checks.push(['PASS', m]);
  const warn = (m) => checks.push(['WARN', m]);
  const fail = (m) => checks.push(['FAIL', m]);

  const t0 = Date.now();
  let res;
  try {
    res = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 SEO-Audit' } });
  } catch (e) { console.error('Fetch failed:', e.message); return false; }
  const ms = Date.now() - t0;
  const html = await res.text();
  const $ = cheerio.load(html);

  // --- HTTP / perf ---
  res.ok ? ok(`HTTP ${res.status}`) : fail(`HTTP ${res.status}`);
  res.url !== url && warn(`Redirected -> ${res.url}`);
  ms < 1000 ? ok(`TTFB+download ${ms}ms`) : warn(`Slow load ${ms}ms`);
  Buffer.byteLength(html) > 1.5e6 && warn(`Large HTML ${(Buffer.byteLength(html)/1e6).toFixed(1)}MB`);

  // --- Title ---
  const title = $('title').first().text().trim();
  if (!title) fail('Missing <title>');
  else {
    ok(`Title: "${title}"`);
    (title.length < 30 || title.length > 60) ? warn(`Title length ${title.length} (ideal 30-60)`) : ok(`Title length ${title.length}`);
    $('title').length > 1 && warn(`${$('title').length} <title> tags`);
  }

  // --- Meta description ---
  const desc = $('meta[name="description"]').attr('content')?.trim();
  if (!desc) fail('Missing meta description');
  else {
    ok(`Description: "${desc.slice(0, 80)}${desc.length > 80 ? '…' : ''}"`);
    (desc.length < 70 || desc.length > 160) ? warn(`Description length ${desc.length} (ideal 70-160)`) : ok(`Description length ${desc.length}`);
  }

  // --- Headings ---
  const h1 = $('h1');
  if (h1.length === 0) fail('No <h1>');
  else if (h1.length > 1) warn(`${h1.length} <h1> tags (prefer 1)`);
  else ok(`H1: "${h1.first().text().trim().slice(0, 70)}"`);
  ok(`Headings: h1=${$('h1').length} h2=${$('h2').length} h3=${$('h3').length}`);

  // --- Canonical / robots / lang ---
  const canon = $('link[rel="canonical"]').attr('href');
  canon ? ok(`Canonical: ${canon}`) : warn('No canonical link');
  const robots = $('meta[name="robots"]').attr('content') || '';
  /noindex/i.test(robots) ? fail(`Robots meta: ${robots} (NOINDEX!)`) : ok(`Robots: ${robots || 'index,follow (default)'}`);
  $('html').attr('lang') ? ok(`lang="${$('html').attr('lang')}"`) : warn('Missing <html lang>');
  $('meta[name="viewport"]').length ? ok('Viewport meta present') : fail('Missing viewport meta (mobile)');

  // --- Social ---
  const og = $('meta[property^="og:"]').length;
  const tw = $('meta[name^="twitter:"]').length;
  og ? ok(`Open Graph tags: ${og}`) : warn('No Open Graph tags');
  tw ? ok(`Twitter Card tags: ${tw}`) : warn('No Twitter Card tags');

  // --- Images ---
  const imgs = $('img');
  const noAlt = imgs.filter((_, el) => !($(el).attr('alt') || '').trim()).length;
  imgs.length === 0 ? warn('No <img> tags') :
    (noAlt ? warn(`${noAlt}/${imgs.length} images missing alt`) : ok(`All ${imgs.length} images have alt`));

  // --- Links ---
  const links = $('a[href]');
  let internal = 0, external = 0;
  const host = new URL(res.url).host;
  links.each((_, el) => {
    try { (new URL($(el).attr('href'), res.url).host === host ? internal++ : external++); } catch {}
  });
  ok(`Links: ${internal} internal, ${external} external`);

  // --- Structured data ---
  const ld = $('script[type="application/ld+json"]').length;
  ld ? ok(`JSON-LD blocks: ${ld}`) : warn('No JSON-LD structured data');

  // --- Word count (thin content) ---
  const words = $('body').text().replace(/\s+/g, ' ').trim().split(' ').filter(Boolean).length;
  words < 300 ? warn(`Thin content ${words} words (<300)`) : ok(`Body ~${words} words`);

  // --- Report ---
  const color = { PASS: C.grn, WARN: C.yel, FAIL: C.red };
  const tally = { PASS: 0, WARN: 0, FAIL: 0 };
  console.log(`\n${C.dim}On-page SEO audit — ${res.url}${C.rst}\n`);
  for (const [lvl, msg] of checks) {
    tally[lvl]++;
    console.log(`${color[lvl]}${lvl}${C.rst}  ${msg}`);
  }
  console.log(`\n${C.grn}${tally.PASS} pass${C.rst}  ${C.yel}${tally.WARN} warn${C.rst}  ${C.red}${tally.FAIL} fail${C.rst}`);
  return tally.FAIL === 0;
}
