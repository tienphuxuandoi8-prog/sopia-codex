/**
 * SOPHIA-WEBSITE-REPORT v2.3 (TRACKED CI/CLOUD + LOCAL CANONICAL):
 * AUTOMATED HEALTH, DRIFT & LIVE VERIFICATION CHECKER
 * Tự động rà soát trạng thái đồng bộ dữ liệu, cú pháp JS, bảo mật RFC 9309, Async GA4,
 * chống hồi quy SEO (Drift) và kiểm tra trực tiếp HTTP (batched concurrency + auto-retry)
 * (--live [--base=http://localhost:3000]) trên Sophia Codex (46+ Clean URLs / 87+ checks).
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT_DIR = process.cwd();
const args = process.argv.slice(2);
const runLive = args.includes('--live');
const baseArg = args.find(a => a.startsWith('--base='));
const LIVE_BASE = (baseArg ? baseArg.slice('--base='.length) : 'https://www.vusitien.click').replace(/\/$/, '');

let totalChecks = 0;
let passedChecks = 0;
let warnings = [];

function assertCheck(desc, condition, failNote = '') {
  totalChecks++;
  if (condition) {
    passedChecks++;
    console.log(`  ✓ [PASS] ${desc}`);
  } else {
    warnings.push(`${desc}: ${failNote}`);
    console.log(`  ✗ [FAIL] ${desc} — ${failNote}`);
  }
}

async function fetchWithRetry(url, options = { redirect: 'manual' }, retries = 1) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fetch(url, options);
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise(r => setTimeout(r, 400));
      }
    }
  }
  throw lastErr;
}

async function runBatched(items, concurrency, fn) {
  const results = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await fn(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return results;
}

async function main() {
  console.log('🏛️ [SOPHIA-WEBSITE-REPORT v2.3] Khởi động hệ thống kiểm toán tự động...\n');

  // 1. Kiểm tra sự tồn tại của các file cấu hình sống còn
  console.log('--- 1. TÌNH TRẠNG FILE HỆ THỐNG & DEPLOYMENT ---');
  const criticalFiles = [
    'vercel.json',
    'sitemap.xml',
    'robots.txt',
    'llms.txt',
    'llms-full.txt',
    'public/sitemap.xml',
    'public/robots.txt',
    'public/index.html',
    'public/library.html',
    'public/pricing.html',
    'public/privacy.html',
    'public/terms.html',
    'public/assets/images/logo.png'
  ];

  criticalFiles.forEach(f => {
    const exists = fs.existsSync(path.join(ROOT_DIR, f));
    assertCheck(`File ${f}`, exists, `Không tìm thấy file ${f}`);
  });
  assertCheck('Bảo mật: public/admin.html không tồn tại công khai', !fs.existsSync(path.join(ROOT_DIR, 'public/admin.html')), 'Xóa public/admin.html để ép qua requireAdminSession');

  // 2. Kiểm toán Vercel Routing & Chống Hồi quy (Drift Check)
  console.log('\n--- 2. KIỂM TOÁN VERCEL ROUTING & 301 REDIRECTS ---');
  try {
    const vercelCfg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'vercel.json'), 'utf8'));
    assertCheck('cleanUrls không xung đột serverless (/api/index.js)', vercelCfg.cleanUrls !== true, 'cleanUrls: true làm chết rewrite /api/index.js & /thu-vien');
    assertCheck('Trailing Slash được tắt', vercelCfg.trailingSlash === false, 'Cần set trailingSlash: false');

    const hasApexRedirect = vercelCfg.redirects && vercelCfg.redirects.some(r =>
      r.has && r.has.some(h => h.value === 'vusitien.click') && r.destination.includes('www.vusitien.click')
    );
    assertCheck('Quy tắc cưỡng chế 301 Apex domain (vusitien.click -> www)', hasApexRedirect, 'Thiếu rule chuyển hướng apex host');

    const hasLibraryRedirect = vercelCfg.redirects && vercelCfg.redirects.some(r =>
      r.source === '/library.html' && r.destination === '/thu-vien'
    );
    assertCheck('301 Redirect /library.html -> /thu-vien (1 hop)', hasLibraryRedirect, 'Thiếu rule redirect /library.html');

    const hasPricingRedirect = vercelCfg.redirects && vercelCfg.redirects.some(r =>
      r.source === '/pricing.html' && r.destination === '/pricing'
    );
    assertCheck('301 Redirect /pricing.html -> /pricing', hasPricingRedirect, 'Thiếu rule redirect /pricing.html');

    const hasAdminExpress = vercelCfg.rewrites && vercelCfg.rewrites.some(r =>
      r.source === '/admin' && r.destination === '/api/index.js'
    );
    assertCheck('Rewrite /admin đi qua Express requireAdminSession', hasAdminExpress, 'Cần route /admin tới /api/index.js');

    const hasBlogExpress = vercelCfg.rewrites && vercelCfg.rewrites.some(r =>
      r.source === '/blog' && r.destination === '/api/index.js'
    );
    assertCheck('Rewrite /blog đi qua Express SSR', hasBlogExpress, 'Thiếu rewrite /blog -> /api/index.js');
  } catch (e) {
    assertCheck('Đọc file vercel.json', false, e.message);
  }

  // 3. Kiểm toán Thẻ Canonical, Async GA4, Đường dẫn Root-Relative & Cú pháp JS
  console.log('\n--- 3. KIỂM TOÁN CANONICAL, ASYNC GA4, ROOT-RELATIVE PATHS & JS SYNTAX ---');
  const canonicalPages = [
    { file: 'public/index.html', expected: 'https://www.vusitien.click/' },
    { file: 'public/library.html', expected: 'https://www.vusitien.click/thu-vien' },
    { file: 'public/pricing.html', expected: 'https://www.vusitien.click/pricing' },
    { file: 'public/privacy.html', expected: 'https://www.vusitien.click/privacy' },
    { file: 'public/terms.html', expected: 'https://www.vusitien.click/terms' }
  ];

  canonicalPages.forEach(p => {
    const full = path.join(ROOT_DIR, p.file);
    if (fs.existsSync(full)) {
      const html = fs.readFileSync(full, 'utf8');
      const hasCanonical = html.includes(`<link rel="canonical" href="${p.expected}">`);
      assertCheck(`Canonical ${p.file} -> ${p.expected}`, hasCanonical, 'Thẻ canonical chưa khớp URL chuẩn');
    }
  });

  const idxHtml = fs.readFileSync(path.join(ROOT_DIR, 'public/index.html'), 'utf8');
  const relRefs = idxHtml.match(/(?:href|src)="(?:css\/|js\/|assets\/|login\.html|library\.html|pricing\.html)/g) || [];
  assertCheck('public/index.html không còn đường dẫn tương đối vỡ subpath', relRefs.length === 0, `Còn ${relRefs.length} đường dẫn`);
  assertCheck('public/index.html nạp GA4 trực tiếp bằng <script async> (Mobile/iOS safe)', idxHtml.includes('<script async src="https://www.googletagmanager.com/gtag/js?id=G-S9D1Q8DP1L"></script>'), 'Không trì hoãn gtag/js sau window.load');

  let authSyntaxOk = true;
  try {
    execFileSync(process.execPath, ['--check', path.join(ROOT_DIR, 'public/js/core/auth.js')], { stdio: 'pipe' });
  } catch (e) {
    authSyntaxOk = false;
  }
  assertCheck('Cú pháp JS hợp lệ trên public/js/core/auth.js', authSyntaxOk, 'Lỗi SyntaxError trong auth.js');

  // 4. Kiểm toán Sitemap XML & Robots.txt (RFC 9309)
  console.log('\n--- 4. KIỂM TOÁN SITEMAP.XML & ROBOTS.TXT (RFC 9309) ---');
  const sitemapPath = path.join(ROOT_DIR, 'sitemap.xml');
  let sitemapUrls = [];
  if (fs.existsSync(sitemapPath)) {
    const sitemapXml = fs.readFileSync(sitemapPath, 'utf8');
    assertCheck('Sitemap không chứa đuôi .html thô', !sitemapXml.includes('.html'), 'Vẫn còn URL chứa đuôi .html trong sitemap');
    assertCheck('Sitemap không chứa tham số thô ?book=', !sitemapXml.includes('?book='), 'Vẫn còn URL chứa query string ?book=');
    assertCheck('Sitemap chứa clean URL /thu-vien', sitemapXml.includes('https://www.vusitien.click/thu-vien'), 'Thiếu URL /thu-vien');
    assertCheck('Sitemap chứa clean URL /pricing', sitemapXml.includes('https://www.vusitien.click/pricing'), 'Thiếu URL /pricing');
    sitemapUrls = [...sitemapXml.matchAll(/<loc>(https:\/\/www\.vusitien\.click[^<]*)<\/loc>/g)].map(m => m[1]);
  }
  const robotsRoot = fs.readFileSync(path.join(ROOT_DIR, 'robots.txt'), 'utf8');
  const robotsPub = fs.readFileSync(path.join(ROOT_DIR, 'public/robots.txt'), 'utf8');
  const bingSection = (robotsRoot.split(/User-agent:\s*Bingbot/i)[1] || '').split(/User-agent:/i)[0] || '';
  assertCheck('RFC 9309: Bingbot đồng bộ đầy đủ Disallow /admin & /api/admin/', bingSection.includes('Disallow: /admin') && bingSection.includes('Disallow: /api/admin/'), 'Thiếu Disallow trong block Bingbot');
  assertCheck('robots.txt đồng bộ 100% giữa root và public/', robotsRoot === robotsPub, 'robots.txt và public/robots.txt bị lệch');

  // 5. LIVE HTTP VERIFICATION MODE (--live, batched concurrency = 6 + auto-retry)
  if (runLive) {
    console.log(`\n--- 5. KIỂM TRA TRỰC TIẾP HTTP LIVE (${LIVE_BASE}) ---`);
    const blogCount = sitemapUrls.filter(u => u.includes('/blog/')).length;

    const liveChecks = await runBatched(sitemapUrls, 6, async (origUrl) => {
      const relPath = origUrl.replace('https://www.vusitien.click', '') || '/';
      const target = `${LIVE_BASE}${relPath}`;
      try {
        const res = await fetchWithRetry(target, { redirect: 'manual' }, 1);
        const body = res.status === 200 ? await res.text() : '';
        if (relPath === '/thu-vien') {
          const ok = res.status === 200 && body.includes('https://www.vusitien.click/thu-vien');
          return { desc: `LIVE GET ${relPath} (đúng library.html)`, ok, note: `status=${res.status}, canonical không khớp /thu-vien` };
        }
        if (relPath.startsWith('/kinh-dien/') || relPath.startsWith('/triet-gia/')) {
          const ok = res.status === 200 && body.includes(`href="${origUrl}"`);
          return { desc: `LIVE GET ${relPath} (SSR canonical riêng)`, ok, note: `status=${res.status}, thiếu canonical ${origUrl}` };
        }
        if (relPath.startsWith('/blog/')) {
          const title = (body.match(/<title>([\s\S]*?)<\/title>/i) || ['', ''])[1];
          const noDupBrand = !title.includes('Sophia Codex — Sophia Codex');
          const artBody = (body.match(/<div class="article-body">([\s\S]*?)<!-- FAQ SECTION/i) || ['', ''])[1];
          const h2Count = (artBody.match(/<h2\b/gi) || []).length;
          const ok = res.status === 200 && noDupBrand && h2Count >= 2;
          return { desc: `LIVE GET ${relPath} -> 200 OK (H2=${h2Count}, 0 dup-brand)`, ok, note: `status=${res.status}, H2=${h2Count}, dupBrand=${!noDupBrand}` };
        }
        return { desc: `LIVE GET ${relPath} -> 200 OK`, ok: res.status === 200, note: `status=${res.status}` };
      } catch (e) {
        return { desc: `LIVE GET ${relPath}`, ok: false, note: e.message };
      }
    });

    liveChecks.forEach(r => assertCheck(r.desc, r.ok, r.note));

    // Kiểm tra SSR Pagination /blog?page=2 khi vượt 24 bài
    if (blogCount > 24) {
      try {
        const p2 = await fetchWithRetry(`${LIVE_BASE}/blog?page=2`, { redirect: 'manual' }, 1);
        const p2Body = p2.status === 200 ? await p2.text() : '';
        assertCheck('LIVE GET /blog?page=2 -> 200 OK (SSR Pagination rel="prev")', p2.status === 200 && p2Body.includes('rel="prev"'), `status=${p2.status}`);
      } catch (e) {
        assertCheck('LIVE GET /blog?page=2', false, e.message);
      }
    }

    // Kiểm tra 301 dọn query thừa (?book=), bảo vệ Socrates Deep-Link (?chat=socrates), /api/v1/health, /admin 302 và 404 thật
    const extraProbes = [
      {
        desc: 'LIVE GET /kinh-dien/dao-duc-kinh?book=dao-duc-kinh -> 301 Clean URL',
        url: `${LIVE_BASE}/kinh-dien/dao-duc-kinh?book=dao-duc-kinh`,
        check: (res) => res.status === 301 && res.headers.get('location') === '/kinh-dien/dao-duc-kinh',
        note: (res) => `status=${res.status}, location=${res.headers.get('location')}`
      },
      {
        desc: 'LIVE GET /?chat=socrates&book=suy-tuong&prompt=test -> 200 OK (Socrates Deep-Link)',
        url: `${LIVE_BASE}/?chat=socrates&book=suy-tuong&prompt=test`,
        check: (res) => res.status === 200,
        note: (res) => `status=${res.status}`
      },
      {
        desc: 'LIVE GET /api/v1/health -> 200 OK',
        url: `${LIVE_BASE}/api/v1/health`,
        check: (res) => res.status === 200,
        note: (res) => `status=${res.status}`
      },
      {
        desc: 'LIVE GET /admin -> 302 Redirect (yêu cầu đăng nhập)',
        url: `${LIVE_BASE}/admin`,
        check: (res) => res.status === 302,
        note: (res) => `status=${res.status}`
      },
      {
        desc: 'LIVE GET /nonexistent-live-qa-check -> 404 thật',
        url: `${LIVE_BASE}/nonexistent-live-qa-check`,
        check: (res) => res.status === 404,
        note: (res) => `status=${res.status} (Soft-404!)`
      }
    ];

    for (const probe of extraProbes) {
      try {
        const res = await fetchWithRetry(probe.url, { redirect: 'manual' }, 1);
        assertCheck(probe.desc, probe.check(res), probe.note(res));
      } catch (e) {
        assertCheck(probe.desc, false, e.message);
      }
    }
  }

  // 6. Kết luận
  console.log('\n====================================================');
  console.log(`KẾT QUẢ KIỂM TOÁN: ${passedChecks}/${totalChecks} PASSED (${((passedChecks / totalChecks) * 100).toFixed(0)}%).`);
  if (warnings.length === 0) {
    console.log('🎉 TẤT CẢ TIÊU CHUẨN KỸ THUẬT & CHỐNG HỒI QUY ĐẠT 100%! HỆ THỐNG SẴN SÀNG!');
  } else {
    console.log(`⚠️ PHÁT HIỆN ${warnings.length} CẢNH BÁO CẦN XỬ LÝ:`);
    warnings.forEach(w => console.log('  - ' + w));
    process.exit(1);
  }
  console.log('====================================================\n');
}

main();
