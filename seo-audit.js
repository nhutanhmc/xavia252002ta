// =============================================================================
//  FILE: seo-audit.js  —  "BỘ NÃO" KIỂM TRA SEO
// =============================================================================
//  File này KHÔNG chạy trực tiếp. Nó chứa hàm runAudit() để file index.js gọi.
//
//  runAudit(url) làm 4 việc:
//    1. Tải nội dung trang web về (giống như "Xem nguồn trang" trong trình duyệt).
//    2. "Đọc hiểu" nội dung HTML đó để tìm các thẻ quan trọng (tiêu đề, mô tả...).
//    3. Chấm điểm từng yếu tố SEO: tốt (PASS) / cảnh báo (WARN) / lỗi (FAIL).
//    4. In bảng kết quả ra màn hình.
//
//  SEO là gì? = các yếu tố giúp Google hiểu & xếp hạng trang web của bạn cao hơn.
// =============================================================================

// "cheerio" là thư viện giúp đọc HTML giống như trình duyệt:
// thay vì coi HTML là 1 đống chữ, nó hiểu được "đây là thẻ tiêu đề", "đây là ảnh"...
// Nhờ vậy đếm thẻ chính xác (kể cả khi thẻ viết xuống nhiều dòng).
import * as cheerio from 'cheerio';

// Bảng "mã màu" cho chữ in ra terminal: đỏ, vàng, xanh lá, mờ, và "reset" (tắt màu).
// Đây là mã đặc biệt, người dùng chỉ thấy chữ đổi màu chứ không thấy mấy ký tự này.
const C = { red: '\x1b[31m', yel: '\x1b[33m', grn: '\x1b[32m', dim: '\x1b[2m', rst: '\x1b[0m' };

// "export" = cho phép file khác (index.js) mượn hàm này dùng.
// "async" = hàm này có bước phải CHỜ (chờ tải trang web về), nên đánh dấu bất đồng bộ.
// Hàm trả về: true nếu KHÔNG có lỗi đỏ nào; false nếu có ít nhất 1 lỗi.
export async function runAudit(url) {

  // --- Chuẩn bị: "cuốn sổ" ghi lại từng kết quả kiểm tra ---
  // Mỗi dòng trong sổ gồm: mức độ ('PASS'/'WARN'/'FAIL') và lời mô tả.
  const checks = [];
  const ok   = (m) => checks.push(['PASS', m]); // ghi 1 mục TỐT
  const warn = (m) => checks.push(['WARN', m]); // ghi 1 mục CẢNH BÁO (nên sửa)
  const fail = (m) => checks.push(['FAIL', m]); // ghi 1 mục LỖI (cần sửa)

  // --- Bước 1: Tải trang web về ---
  const t0 = Date.now();   // bấm giờ bắt đầu, để đo trang tải nhanh hay chậm
  let res;
  try {
    // fetch = đi lấy nội dung trang web ở địa chỉ url.
    // redirect:'follow' = nếu trang chuyển hướng sang link khác thì đi theo.
    // User-Agent = tự giới thiệu "tôi là trình duyệt", để web không chặn.
    res = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 SEO-Audit' } });
  } catch (e) {
    // Nếu không tải được (sai link, mất mạng...) -> báo lỗi và dừng.
    console.error('Fetch failed:', e.message);
    return false;
  }
  const ms = Date.now() - t0;       // số mili-giây đã tốn để tải xong
  const html = await res.text();    // lấy ra toàn bộ mã HTML của trang (dạng chữ)
  const $ = cheerio.load(html);     // đưa HTML cho cheerio "đọc hiểu". Từ đây dùng $('...') để tìm thẻ.

  // --- Bước 2: Lần lượt kiểm tra từng yếu tố SEO ---

  // === Mã trạng thái HTTP & tốc độ ===
  // res.ok = true nếu trang trả về mã 200 (OK). Mã 404/500 = lỗi.
  res.ok ? ok(`HTTP ${res.status}`) : fail(`HTTP ${res.status}`);
  // Nếu link cuối khác link ban đầu nghĩa là đã bị chuyển hướng -> nhắc nhẹ.
  res.url !== url && warn(`Redirected -> ${res.url}`);
  // Trang tải dưới 1 giây = tốt; trên 1 giây = chậm, cảnh báo.
  ms < 1000 ? ok(`TTFB+download ${ms}ms`) : warn(`Slow load ${ms}ms`);
  // HTML quá nặng (>1.5MB) cũng làm trang chậm -> cảnh báo.
  Buffer.byteLength(html) > 1.5e6 && warn(`Large HTML ${(Buffer.byteLength(html)/1e6).toFixed(1)}MB`);

  // === Thẻ Tiêu đề <title> ===
  // Đây là dòng chữ hiện trên tab trình duyệt VÀ là dòng xanh to trên Google. Rất quan trọng!
  const title = $('title').first().text().trim();  // lấy chữ trong thẻ <title> đầu tiên
  if (!title) fail('Missing <title>');             // không có tiêu đề = lỗi nặng
  else {
    ok(`Title: "${title}"`);
    // Tiêu đề nên dài 30-60 ký tự: ngắn quá thì sơ sài, dài quá thì Google cắt mất.
    (title.length < 30 || title.length > 60) ? warn(`Title length ${title.length} (ideal 30-60)`) : ok(`Title length ${title.length}`);
    // Chỉ nên có 1 thẻ <title>. Có 2 cái trở lên là lỗi cấu hình -> cảnh báo.
    $('title').length > 1 && warn(`${$('title').length} <title> tags`);
  }

  // === Thẻ Mô tả <meta name="description"> ===
  // Đây là đoạn mô tả ngắn hiện DƯỚI tiêu đề trên kết quả Google. Giúp người ta quyết định bấm vào.
  const desc = $('meta[name="description"]').attr('content')?.trim();
  if (!desc) fail('Missing meta description');     // thiếu = lỗi (Google tự bịa đoạn mô tả, thường xấu)
  else {
    ok(`Description: "${desc.slice(0, 80)}${desc.length > 80 ? '…' : ''}"`);
    // Mô tả nên dài 70-160 ký tự vì cùng lý do với tiêu đề.
    (desc.length < 70 || desc.length > 160) ? warn(`Description length ${desc.length} (ideal 70-160)`) : ok(`Description length ${desc.length}`);
  }

  // === Các thẻ Tiêu đề trong nội dung: H1, H2, H3 ===
  // H1 = tiêu đề lớn nhất của bài (nên có ĐÚNG 1 cái). H2, H3 = tiêu đề phụ.
  // Chúng giúp Google hiểu bố cục nội dung.
  const h1 = $('h1');
  if (h1.length === 0) fail('No <h1>');                          // không có H1 = lỗi
  else if (h1.length > 1) warn(`${h1.length} <h1> tags (prefer 1)`); // nhiều H1 = cảnh báo
  else ok(`H1: "${h1.first().text().trim().slice(0, 70)}"`);     // đúng 1 H1 = tốt
  ok(`Headings: h1=${$('h1').length} h2=${$('h2').length} h3=${$('h3').length}`); // liệt kê số lượng

  // === Canonical / Robots / Ngôn ngữ / Mobile ===
  // Canonical = thẻ báo cho Google biết "đây là bản chính" (tránh bị coi là nội dung trùng lặp).
  const canon = $('link[rel="canonical"]').attr('href');
  canon ? ok(`Canonical: ${canon}`) : warn('No canonical link');
  // Robots = lệnh cho Google. Nếu có chữ "noindex" tức là CẤM Google hiện trang -> lỗi rất nặng!
  const robots = $('meta[name="robots"]').attr('content') || '';
  /noindex/i.test(robots) ? fail(`Robots meta: ${robots} (NOINDEX!)`) : ok(`Robots: ${robots || 'index,follow (default)'}`);
  // lang = khai báo ngôn ngữ trang (ví dụ "vi" = tiếng Việt). Giúp Google phục vụ đúng người.
  $('html').attr('lang') ? ok(`lang="${$('html').attr('lang')}"`) : warn('Missing <html lang>');
  // viewport = thẻ giúp trang hiển thị đẹp trên điện thoại. Thiếu là lỗi (Google ưu tiên mobile).
  $('meta[name="viewport"]').length ? ok('Viewport meta present') : fail('Missing viewport meta (mobile)');

  // === Thẻ chia sẻ mạng xã hội (Open Graph & Twitter) ===
  // Khi dán link lên Facebook/Zalo/Twitter, các thẻ này quyết định ảnh + tiêu đề hiện ra.
  const og = $('meta[property^="og:"]').length;     // đếm thẻ Open Graph (Facebook, Zalo...)
  const tw = $('meta[name^="twitter:"]').length;    // đếm thẻ Twitter Card
  og ? ok(`Open Graph tags: ${og}`) : warn('No Open Graph tags');
  tw ? ok(`Twitter Card tags: ${tw}`) : warn('No Twitter Card tags');

  // === Ảnh và thuộc tính "alt" ===
  // "alt" = dòng chữ mô tả ảnh. Giúp Google hiểu ảnh + hỗ trợ người khiếm thị. Mọi ảnh nên có alt.
  const imgs = $('img');
  const noAlt = imgs.filter((_, el) => !($(el).attr('alt') || '').trim()).length; // đếm ảnh THIẾU alt
  imgs.length === 0 ? warn('No <img> tags') :
    (noAlt ? warn(`${noAlt}/${imgs.length} images missing alt`) : ok(`All ${imgs.length} images have alt`));

  // === Liên kết (links) ===
  // Đếm link nội bộ (trỏ trong cùng website) và link ra ngoài (sang web khác).
  const links = $('a[href]');
  let internal = 0, external = 0;
  const host = new URL(res.url).host;  // "tên miền" của trang đang kiểm tra, ví dụ: vidu.com
  links.each((_, el) => {
    try {
      // Nếu link trỏ về cùng tên miền -> nội bộ; khác -> ra ngoài.
      (new URL($(el).attr('href'), res.url).host === host ? internal++ : external++);
    } catch {} // bỏ qua các link hỏng / không đọc được
  });
  ok(`Links: ${internal} internal, ${external} external`);

  // === Dữ liệu có cấu trúc (JSON-LD / Schema) ===
  // Đây là đoạn dữ liệu ẩn giúp Google hiển thị "kết quả giàu" (sao đánh giá, giá, FAQ...).
  const ld = $('script[type="application/ld+json"]').length;
  ld ? ok(`JSON-LD blocks: ${ld}`) : warn('No JSON-LD structured data');

  // === Độ dài nội dung (tránh "nội dung mỏng") ===
  // Lấy toàn bộ chữ trong trang, đếm số từ. Dưới 300 từ thường bị Google coi là sơ sài.
  const words = $('body').text().replace(/\s+/g, ' ').trim().split(' ').filter(Boolean).length;
  words < 300 ? warn(`Thin content ${words} words (<300)`) : ok(`Body ~${words} words`);

  // --- Bước 3: In bảng kết quả ra màn hình ---
  const color = { PASS: C.grn, WARN: C.yel, FAIL: C.red }; // mỗi mức 1 màu
  const tally = { PASS: 0, WARN: 0, FAIL: 0 };             // "bộ đếm" để cộng tổng cuối bài

  console.log(`\n${C.dim}On-page SEO audit — ${res.url}${C.rst}\n`); // dòng tiêu đề (màu mờ)
  for (const [lvl, msg] of checks) {   // duyệt qua từng mục đã ghi trong "cuốn sổ"
    tally[lvl]++;                      // cộng vào bộ đếm tương ứng
    console.log(`${color[lvl]}${lvl}${C.rst}  ${msg}`); // in: [MỨC màu] + lời mô tả
  }
  // Dòng tổng kết: bao nhiêu tốt / cảnh báo / lỗi.
  console.log(`\n${C.grn}${tally.PASS} pass${C.rst}  ${C.yel}${tally.WARN} warn${C.rst}  ${C.red}${tally.FAIL} fail${C.rst}`);

  // Trả về true nếu KHÔNG có lỗi đỏ nào (số FAIL = 0), ngược lại false.
  return tally.FAIL === 0;
}
