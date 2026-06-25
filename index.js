#!/usr/bin/env node
// =============================================================================
//  FILE: index.js  —  ĐÂY LÀ FILE BẠN CHẠY
// =============================================================================
//  Công cụ này làm gì?
//    Bạn đưa vào 1 đường link (URL) của 1 trang web (landing page),
//    nó sẽ tự kiểm tra các yếu tố SEO trên trang đó và in ra kết quả
//    màu xanh (tốt) / vàng (cảnh báo) / đỏ (lỗi cần sửa).
//
//  Cách chạy (gõ trong cửa sổ dòng lệnh - Terminal / PowerShell):
//    Cách 1:  node index.js
//             -> chương trình sẽ hỏi "Nhập URL landing page:", bạn gõ link rồi Enter.
//    Cách 2:  node index.js https://trang-web-cua-ban.com
//             -> chạy thẳng, không cần hỏi.
//
//  Lưu ý: lần đầu phải cài thư viện 1 lần bằng lệnh:  npm install
// =============================================================================

// --- Phần 1: "Nhập khẩu" các công cụ có sẵn mà chương trình cần dùng ---

// Lấy hàm runAudit (hàm kiểm tra SEO) từ file seo-audit.js bên cạnh.
// "import" nghĩa là mượn code đã viết ở file khác để dùng lại, khỏi viết lại.
import { runAudit } from './seo-audit.js';

// readline: công cụ có sẵn của Node giúp ĐỌC chữ người dùng gõ từ bàn phím.
import readline from 'node:readline/promises';

// stdin = luồng chữ ĐI VÀO (bàn phím), stdout = luồng chữ ĐI RA (màn hình).
import { stdin, stdout } from 'node:process';


// --- Phần 2: Hàm làm sạch / chuẩn hoá đường link người dùng gõ ---

// Người ta hay gõ thiếu "https://" (ví dụ chỉ gõ "google.com").
// Hàm này tự thêm vào cho đủ, và kiểm tra link có hợp lệ không.
function normalize(u) {
  u = u.trim();                                  // cắt bỏ khoảng trắng thừa đầu/cuối
  if (!u) return null;                           // nếu gõ rỗng -> trả về null (không hợp lệ)
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u; // nếu chưa có http/https thì thêm "https://"
  try {
    return new URL(u).href;                      // nếu là link đúng -> trả về link chuẩn
  } catch {
    return null;                                 // nếu không phải link -> trả về null
  }
}


// --- Phần 3: Lấy đường link cần kiểm tra ---

// process.argv[2] = chữ bạn gõ NGAY SAU "node index.js" (nếu có).
// Ví dụ gõ:  node index.js google.com   ->  url = "google.com"
let url = process.argv[2];

// Nếu bạn KHÔNG gõ link sẵn (chỉ gõ "node index.js"),
// thì chương trình sẽ hỏi và chờ bạn gõ vào.
if (!url) {
  const rl = readline.createInterface({ input: stdin, output: stdout }); // mở "kênh" hỏi-đáp
  url = await rl.question('Nhập URL landing page: ');  // in câu hỏi rồi chờ bạn gõ + Enter
  rl.close();                                          // đóng kênh lại
}


// --- Phần 4: Chạy kiểm tra và báo kết quả ---

const target = normalize(url);   // làm sạch link người dùng đưa vào

if (!target) {
  // Link không hợp lệ -> báo lỗi, thoát với mã 1 (mã 1 = có lỗi).
  console.error('URL không hợp lệ.');
  process.exitCode = 1;
} else {
  // Gọi hàm kiểm tra SEO. "await" = chờ nó tải trang & kiểm tra xong rồi mới đi tiếp.
  // pass = true nếu KHÔNG có lỗi đỏ nào, false nếu có ít nhất 1 lỗi đỏ.
  const pass = await runAudit(target);

  // Đặt mã thoát: 0 = mọi thứ ổn, 1 = có lỗi.
  // (Mã này hữu ích khi chạy tự động trong hệ thống, người dùng thường không cần để ý.)
  process.exitCode = pass ? 0 : 1;
}
