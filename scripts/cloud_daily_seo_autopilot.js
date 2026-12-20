#!/usr/bin/env node
/**
 * SOPHIA CODEX — CLOUD DAILY SEO AUTOPILOT ENGINE
 * Chạy tự động 24/7 trên GitHub Actions Cloud (01:00 UTC = 08:00 AM Asia/Ho_Chi_Minh)
 * kể cả khi máy tính cá nhân tắt nguồn hoàn toàn.
 *
 * Tính năng:
 * 1. Đọc hàng đợi bài viết chuẩn SEO/AEO/GEO (scripts/scheduled-posts/SC-*.json)
 * 2. Tự động chọn tối đa 1 bài chưa xuất bản đến hạn theo ngày Việt Nam (hoặc --force-next)
 * 3. Nạp bài mới vào data/sophia.db + chèn liên kết chiều ngược Zero-Orphan (idempotent)
 * 4. Đồng bộ SQLite WAL, Sitemap XML (root & public/), llms.txt & llms-full.txt
 * 5. Chạy đủ 9 Quality Gates (Internal Link Audit/Graph, Schema, Vitest 149+ tests, 8 Quality Gates, Live HTTP)
 * 6. Xuất báo cáo hằng ngày docs/daily-seo-reports/YYYY-MM-DD.md
 * 7. Hỗ trợ --simulate-all để mô phỏng tuần tự toàn bộ hàng đợi trên DB tạm (os.tmpdir) không chạm DB thật
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { DatabaseSync } = require('node:sqlite');

const ROOT_DIR = path.resolve(__dirname, '..');
const DB_PATH = path.join(ROOT_DIR, 'data', 'sophia.db');
const QUEUE_DIR = path.join(ROOT_DIR, 'scripts', 'scheduled-posts');
const REPORTS_DIR = path.join(ROOT_DIR, 'docs', 'daily-seo-reports');

const args = process.argv.slice(2);
const forceNext = args.includes('--force-next');
const skipLive = args.includes('--skip-live');
const simulateAll = args.includes('--simulate-all');
const dateArg = args.find(a => a.startsWith('--date='));

function getVietnamToday() {
  if (dateArg) return dateArg.slice('--date='.length);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
}

function getVietnamTimestamp() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).format(new Date());
}

function runCmd(bin, cmdArgs, label, allowFail = false) {
  console.log(`\n▶ [${label}] ${bin} ${cmdArgs.join(' ')}`);
  try {
    const out = execFileSync(bin, cmdArgs, {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 10 * 1024 * 1024,
      shell: process.platform === 'win32' && bin.endsWith('.cmd')
    });
    console.log(out.trim().split('\n').slice(-12).join('\n'));
    return { ok: true, output: out };
  } catch (err) {
    const combined = `${err.stdout || ''}\n${err.stderr || ''}`.trim();
    console.error(`❌ [${label}] FAILED (exit ${err.status}):\n${combined.slice(-2000)}`);
    if (!allowFail) {
      throw new Error(`Step failed: ${label}`);
    }
    return { ok: false, output: combined, status: err.status };
  }
}

function loadQueue() {
  if (!fs.existsSync(QUEUE_DIR)) return [];
  const files = fs.readdirSync(QUEUE_DIR)
    .filter(f => /^SC-\d+\.json$/i.test(f))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  return files.map(file => {
    const fullPath = path.join(QUEUE_DIR, file);
    const data = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    return { file, fullPath, data };
  });
}

function publishOnePostIntoDb(dbPath, post, nowIso) {
  const db = new DatabaseSync(dbPath);
  try {
    const checkStmt = db.prepare('SELECT id FROM blog_posts WHERE slug = ?');
    const existing = checkStmt.get(post.slug);
    let action = 'SKIPPED_EXISTS';

    if (!existing) {
      const faqJson = typeof post.faq_json === 'string'
        ? post.faq_json
        : JSON.stringify(post.faq || []);

      const insertStmt = db.prepare(`
        INSERT INTO blog_posts (
          id, title, slug, summary, content, cover_image, author, category,
          tags, status, reading_time, meta_title, meta_desc, faq_json, views, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
      `);
      insertStmt.run(
        post.id,
        post.title,
        post.slug,
        post.summary,
        post.content,
        post.cover_image,
        post.author || 'Sophia Codex',
        post.category,
        post.tags,
        post.status || 'PUBLISHED',
        post.reading_time || 9,
        post.meta_title,
        post.meta_desc,
        faqJson,
        nowIso,
        nowIso
      );
      action = 'INSERTED';
      console.log(`✅ [DB] Inserted ${post.post_id}: /blog/${post.slug}`);
    } else {
      console.log(`ℹ️ [DB] Already exists ${post.post_id}: /blog/${post.slug}`);
    }

    const appliedReverseLinks = [];
    const getPostStmt = db.prepare('SELECT content FROM blog_posts WHERE slug = ?');
    const updateContentStmt = db.prepare('UPDATE blog_posts SET content = ?, updated_at = ? WHERE slug = ?');

    for (const rl of (post.reverseLinks || [])) {
      const row = getPostStmt.get(rl.sourceSlug);
      if (!row) {
        throw new Error(`Reverse-link source slug not found in DB: ${rl.sourceSlug}`);
      }
      if (row.content.includes(rl.targetUrl)) {
        appliedReverseLinks.push(`${rl.sourceSlug} -> ${rl.targetUrl} (already present)`);
        continue;
      }
      let updated = row.content;
      const citeMarker = '\n---\n\n> **🔖 Trích Dẫn Học Thuật';
      if (updated.includes(citeMarker)) {
        updated = updated.replace(citeMarker, rl.addition + '\n' + citeMarker);
      } else {
        updated += rl.addition;
      }
      updateContentStmt.run(updated, nowIso, rl.sourceSlug);
      appliedReverseLinks.push(`${rl.sourceSlug} -> ${rl.targetUrl}`);
      console.log(`🔗 [REVERSE-LINK] ${rl.sourceSlug} -> ${rl.targetUrl}`);
    }

    try {
      db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
    } catch (e) {
      console.warn('WAL checkpoint note:', e.message);
    }

    return { action, appliedReverseLinks };
  } finally {
    db.close();
  }
}

function validateDatabaseIntegrity(dbPath) {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const posts = db.prepare("SELECT slug, title, meta_title, content, cover_image FROM blog_posts WHERE status = 'PUBLISHED'").all();
    const validRoutes = new Set([
      '/', '/thu-vien', '/blog', '/pricing', '/pricing.html', '/privacy', '/privacy.html', '/terms', '/terms.html',
      '/kinh-dien/suy-tuong', '/kinh-dien/dao-duc-kinh', '/kinh-dien/cong-hoa', '/kinh-dien/zarathustra', '/kinh-dien/ban-ve-tu-do',
      '/triet-gia/marcus-aurelius', '/triet-gia/lao-tzu', '/triet-gia/socrates', '/triet-gia/nietzsche', '/triet-gia/john-stuart-mill',
      ...posts.map(p => '/blog/' + p.slug)
    ]);

    const inbound = {};
    posts.forEach(p => { inbound['/blog/' + p.slug] = 0; });
    const errors = [];

    for (const p of posts) {
      if (/^##\s*Mục Lục/im.test(p.content || '')) {
        errors.push(`[TOC] ${p.slug} contains hardcoded Mục Lục`);
      }
      const h2Count = ((p.content || '').match(/^##\s+/gm) || []).length;
      if (h2Count < 2) {
        errors.push(`[H2] ${p.slug} has < 2 H2 headings (${h2Count})`);
      }
      if (/\s*(?:—|–|-|\|)\s*Sophia Codex\s*$/i.test(p.meta_title || '')) {
        errors.push(`[META_TITLE] ${p.slug} duplicates brand suffix`);
      }
      if (p.cover_image && p.cover_image.startsWith('/assets/')) {
        const localImg = path.join(ROOT_DIR, 'public', p.cover_image.replace(/^\//, ''));
        if (!fs.existsSync(localImg)) {
          errors.push(`[IMG] ${p.slug} missing cover image ${p.cover_image}`);
        }
      }

      const links = [...(p.content || '').matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)]
        .map(m => ({ text: m[1], url: m[2], words: m[1].trim().split(/\s+/).length }))
        .filter(l => !l.url.startsWith('#'));

      const seenUrls = new Set();
      for (const l of links) {
        if (l.words > 6) {
          errors.push(`[ANCHOR>6] ${p.slug}: "${l.text}" (${l.words} words) -> ${l.url}`);
        }
        if (!validRoutes.has(l.url)) {
          errors.push(`[BROKEN_LINK] ${p.slug}: ${l.url}`);
        }
        if (seenUrls.has(l.url)) {
          errors.push(`[DUP_URL] ${p.slug}: ${l.url}`);
        }
        seenUrls.add(l.url);
        if (inbound[l.url] !== undefined) {
          inbound[l.url]++;
        }
      }

      if (!links.some(l => l.url.startsWith('/kinh-dien/'))) {
        errors.push(`[NO_PILLAR] ${p.slug} missing /kinh-dien/ link`);
      }
      if (!links.some(l => l.url.startsWith('/triet-gia/'))) {
        errors.push(`[NO_ENTITY] ${p.slug} missing /triet-gia/ link`);
      }
      if (!links.some(l => l.url.startsWith('/blog/'))) {
        errors.push(`[NO_BLOG] ${p.slug} missing /blog/ link`);
      }
    }

    const orphans = Object.entries(inbound).filter(([, c]) => c === 0).map(([u]) => u);
    if (orphans.length > 0) {
      errors.push(`[ORPHAN] ${orphans.join(', ')}`);
    }

    return { totalPosts: posts.length, orphans, errors };
  } finally {
    db.close();
  }
}

function runSimulateAll() {
  const queue = loadQueue();
  if (queue.length === 0) {
    console.error('❌ No queued posts found in scripts/scheduled-posts/');
    process.exit(1);
  }
  const tmpDb = path.join(os.tmpdir(), `sophia-cloud-sim-${Date.now()}.db`);
  fs.copyFileSync(DB_PATH, tmpDb);
  console.log(`🧪 [SIMULATE-ALL] Testing ${queue.length} queued posts sequentially on temp DB: ${tmpDb}`);

  try {
    for (const item of queue) {
      const p = item.data;
      const nowIso = `${p.scheduled_date}T01:00:00.000Z`;
      publishOnePostIntoDb(tmpDb, p, nowIso);
      const check = validateDatabaseIntegrity(tmpDb);
      if (check.errors.length > 0) {
        console.error(`❌ [SIMULATE FAIL at ${p.post_id}] Errors:\n - ${check.errors.join('\n - ')}`);
        process.exit(1);
      }
      console.log(`   ✓ Day ${p.scheduled_date} (${p.post_id}): ${check.totalPosts} posts, 0 orphans, 0 errors PASS!`);
    }
    console.log(`\n🎉 [SIMULATE-ALL] ALL ${queue.length} SCHEDULED DAYS PASSED 100% ZERO-ORPHAN & QUALITY CHECKS!`);
  } finally {
    try { fs.unlinkSync(tmpDb); } catch (_) {}
    try { fs.unlinkSync(tmpDb + '-wal'); } catch (_) {}
    try { fs.unlinkSync(tmpDb + '-shm'); } catch (_) {}
  }
}

function extractSummaryLine(text, regex, fallback = 'PASS') {
  const m = (text || '').match(regex);
  return m ? m[0].trim() : fallback;
}

function main() {
  if (simulateAll) {
    runSimulateAll();
    return;
  }

  const today = getVietnamToday();
  const timestamp = getVietnamTimestamp();
  const nowIso = new Date().toISOString();

  console.log('====================================================================');
  console.log(`🏛️ SOPHIA CODEX — CLOUD DAILY SEO AUTOPILOT (${today} | ${timestamp} +07:00)`);
  console.log('====================================================================');

  // 1. Live Production Pre-Check
  let preLiveResult = { ok: true, output: 'Skipped (--skip-live)' };
  if (!skipLive) {
    preLiveResult = runCmd(
      process.execPath,
      ['.agent/skills/sophia-website-report/scripts/generate-report.js', '--live'],
      'Gate 9 Pre-Check Live HTTP',
      true
    );
  }

  // 2. Determine next unpublished due post from queue
  const queue = loadQueue();
  const dbRead = new DatabaseSync(DB_PATH, { readOnly: true });
  const liveSlugs = new Set(
    dbRead.prepare("SELECT slug FROM blog_posts WHERE status = 'PUBLISHED'").all().map(r => r.slug)
  );
  dbRead.close();

  const remainingQueue = queue.filter(item => !liveSlugs.has(item.data.slug));
  const candidate = remainingQueue.find(item => forceNext || item.data.scheduled_date <= today);

  let publishedPost = null;
  let publishDetails = null;

  if (candidate) {
    console.log(`\n📝 Selected queued post: ${candidate.data.post_id} (scheduled ${candidate.data.scheduled_date}) -> /blog/${candidate.data.slug}`);
    publishDetails = publishOnePostIntoDb(DB_PATH, candidate.data, nowIso);
    publishedPost = candidate.data;
  } else {
    console.log(`\nℹ️ No due queued post for ${today} (remaining queued: ${remainingQueue.length}). Running full audit & drift sync.`);
  }

  // 3. Full Sync & 8 Quality Gates + Vitest Verification
  runCmd(process.execPath, ['scripts/sophia_internal_link_engine.js', '--checkpoint'], 'SQLite WAL Checkpoint');
  const linkAudit = runCmd(process.execPath, ['scripts/sophia_internal_link_engine.js', '--audit'], '4D Internal Link Audit');
  const linkGraph = runCmd(process.execPath, ['scripts/sophia_internal_link_engine.js', '--graph'], 'Internal Link PageRank Graph');

  const integrity = validateDatabaseIntegrity(DB_PATH);
  if (integrity.errors.length > 0) {
    throw new Error(`Database integrity failed:\n${integrity.errors.join('\n')}`);
  }

  const sitemapRes = runCmd(process.execPath, ['scripts/generate-sitemap.js'], 'Generate Sitemap XML');
  runCmd(process.execPath, ['scripts/update_llms_manifest.js'], 'Sync llms.txt & llms-full.txt');
  runCmd(process.execPath, ['scripts/inspect_schemas.js'], 'Inspect Schema JSON-LD');

  const npmBin = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const vitestRes = runCmd(npmBin, ['test'], 'Vitest Full Test Suite');
  const gatesRes = runCmd(process.execPath, ['scripts/audit_quality_gates.js'], '8 Quality Gates SOP');

  // 4. Write Daily SEO Report
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const reportPath = path.join(REPORTS_DIR, `${today}.md`);
  const preLiveSummary = skipLive
    ? 'Bỏ qua (--skip-live)'
    : extractSummaryLine(preLiveResult.output, /KẾT QUẢ KIỂM TOÁN:\s*\d+\/\d+\s*PASSED[^\n]*/i, preLiveResult.ok ? 'PASS' : 'WARNING');
  const gatesSummary = extractSummaryLine(gatesRes.output, /KẾT QUẢ KIỂM TOÁN:\s*\d+\s*PASSED,\s*\d+\s*FAILED\./i, '100% PASS');
  const vitestSummary = extractSummaryLine(vitestRes.output, /Tests\s+\d+\s+passed[^\n]*/i, '100% PASS');
  const sitemapSummary = extractSummaryLine(sitemapRes.output, /lập chỉ mục\s+\d+\s+Clean URLs/i, `${integrity.totalPosts + 16} Clean URLs`);
  const nextQueued = remainingQueue.filter(i => !publishedPost || i.data.slug !== publishedPost.slug)[0];

  const reportMd = `# Báo Cáo SEO Tự Động (Cloud Autopilot) — Sophia Codex (${today})

> **Môi trường chạy ngầm:** GitHub Actions Cloud (\`01:00 UTC\` = \`08:00 AM Asia/Ho_Chi_Minh\`) — hoạt động độc lập kể cả khi tắt máy cá nhân.  
> **Thời điểm thực thi:** \`${timestamp} +07:00\`  
> **Tên miền Canonical:** \`https://www.vusitien.click/\`

---

## 1. Trạng Thái Xuất Bản Tự Động Trong Ngày

${publishedPost ? `- **Bài viết vừa xuất bản:** **\`${publishedPost.post_id}\`** — *${publishedPost.title}*
- **URL Live (sau khi Vercel hoàn tất build):** \`https://www.vusitien.click/blog/${publishedPost.slug}\`
- **Thao tác CSDL:** \`${publishDetails.action}\`
- **Liên kết nội bộ chiều ngược (Zero-Orphan):**
${publishDetails.appliedReverseLinks.map(l => `  - \`${l}\``).join('\n')}` : `- **Trạng thái bài viết:** Không có bài mới đến hạn trong hàng đợi ngày \`${today}\` (chế độ kiểm toán & chống hồi quy SEO Drift).`}
- **Tổng số bài blog đang xuất bản:** **${integrity.totalPosts} bài** (**0 Orphan Pages**)
- **Bài kế tiếp trong hàng đợi:** ${nextQueued ? `\`${nextQueued.data.post_id}\` (dự kiến \`${nextQueued.data.scheduled_date}\` — \`/blog/${nextQueued.data.slug}\`)` : 'Đã hoàn thành 100% kế hoạch 30 bài (SC-01 → SC-30)!'}

---

## 2. Kết Quả Kiểm Định 9 Quality Gates \`[Dữ liệu thật]\`

| Cổng kiểm định | Kết quả | Trạng thái |
| :--- | :--- | :---: |
| **Gate 9 — Live HTTP Pre-Check** | ${preLiveSummary} | ${preLiveResult.ok ? '✅ PASS' : '⚠️ CẢNH BÁO'} |
| **Gates 1–8 — Quality Gates SOP** | ${gatesSummary} | ✅ PASS |
| **Vitest Full Suite (Temp DB cô lập)** | ${vitestSummary} | ✅ PASS |
| **4D Internal Link & Zero-Orphan** | ${integrity.totalPosts}/${integrity.totalPosts} bài PASS · 0 Orphan Pages | ✅ PASS |
| **Sitemap & AI Manifests** | Đã đồng bộ (${sitemapSummary}) · \`llms.txt\` & \`llms-full.txt\` | ✅ PASS |
| **Schema JSON-LD Inspector** | \`@graph\` hợp lệ 100% | ✅ PASS |

---

## 3. Ghi Chú Dữ Liệu GA4 & Google Search Console

- \`[Dữ liệu thiếu — Chế độ Cloud tắt máy]\`: Phiên chạy ngầm trên GitHub Actions không giữ phiên OAuth cục bộ của Tag Pilot GA4/GSC MCP. Khi bạn mở máy và chạy **\`Sophia Codex Daily SEO Autopilot\`** (hoặc \`/sophia-website-report\`), hệ thống sẽ tự động kéo bổ sung chỉ số thật từ GA4 (\`560198152\`) và GSC (\`sc-domain:vusitien.click\`) mà không xuất bản trùng bài.
`;

  fs.writeFileSync(reportPath, reportMd, 'utf8');
  console.log(`\n📄 Daily report written: ${reportPath}`);
  console.log('🎉 CLOUD DAILY SEO AUTOPILOT COMPLETED 100% SUCCESSFULLY!');
}

try {
  main();
} catch (err) {
  console.error('\n💥 CLOUD AUTOPILOT ABORTED:', err.message);
  process.exit(1);
}
