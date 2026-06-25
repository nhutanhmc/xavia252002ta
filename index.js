#!/usr/bin/env node
// Mini on-page SEO audit — interactive.
// Run: node index.js            -> nhập URL khi được hỏi
//  or: node index.js <url>      -> chạy thẳng

import { runAudit } from './seo-audit.js';
import readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

function normalize(u) {
  u = u.trim();
  if (!u) return null;
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u; // tự thêm https:// nếu thiếu
  try { return new URL(u).href; } catch { return null; }
}

let url = process.argv[2];
if (!url) {
  const rl = readline.createInterface({ input: stdin, output: stdout });
  url = await rl.question('Nhập URL landing page: ');
  rl.close();
}

const target = normalize(url);
if (!target) { console.error('URL không hợp lệ.'); process.exitCode = 1; }
else {
  const pass = await runAudit(target);
  process.exitCode = pass ? 0 : 1;
}
