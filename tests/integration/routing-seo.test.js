import { describe, it, expect } from 'vitest';
import request from 'supertest';
import fs from 'fs';
import path from 'path';
import app from '../../src/app.js';

describe('Routing, SSR SEO Metadata, Security & Anti-Regression Tests', () => {
  it('GET /thu-vien returns library.html with self-referencing canonical (NOT index.html)', async () => {
    const res = await request(app).get('/thu-vien');
    expect(res.status).toBe(200);
    expect(res.text).toContain('<link rel="canonical" href="https://www.vusitien.click/thu-vien">');
    expect(res.text).toContain('Tủ Sách Tri Thức');
  });

  it('GET /kinh-dien/suy-tuong returns SSR HTML with unique title, canonical and Book JSON-LD', async () => {
    const res = await request(app).get('/kinh-dien/suy-tuong');
    expect(res.status).toBe(200);
    expect(res.text).toContain('<link rel="canonical" href="https://www.vusitien.click/kinh-dien/suy-tuong">');
    expect(res.text).toContain('Suy Tưởng');
    expect(res.text).toContain('"@type": "Book"');
  });

  it('GET /triet-gia/marcus-aurelius returns SSR HTML with unique title, canonical and Person JSON-LD', async () => {
    const res = await request(app).get('/triet-gia/marcus-aurelius');
    expect(res.status).toBe(200);
    expect(res.text).toContain('<link rel="canonical" href="https://www.vusitien.click/triet-gia/marcus-aurelius">');
    expect(res.text).toContain('Marcus Aurelius');
    expect(res.text).toContain('"@type": "Person"');
  });

  it('Invalid subpath slugs & unknown routes return real HTTP 404 (no Soft-404 crawl traps)', async () => {
    for (const badPath of ['/kinh-dien/login.html', '/kinh-dien/does-not-exist', '/triet-gia/fake-id', '/a/b/c/d']) {
      const res = await request(app).get(badPath);
      expect(res.status, `Expected 404 for ${badPath}`).toBe(404);
      expect(res.headers['x-robots-tag']).toContain('noindex');
    }
  });

  it('GET /admin redirects unauthenticated users to /login and public/admin.html does not exist', async () => {
    expect(fs.existsSync(path.join(process.cwd(), 'public', 'admin.html'))).toBe(false);
    const res = await request(app).get('/admin');
    expect(res.status).toBe(302);
    expect(res.headers.location).toContain('/login?next=/admin');
  });

  it('GET /blog allows GA4 in Content-Security-Policy header', async () => {
    const res = await request(app).get('/blog');
    expect(res.status).toBe(200);
    const csp = res.headers['content-security-policy'] || '';
    expect(csp).toContain('https://www.googletagmanager.com');
    expect(csp).toContain('https://www.google-analytics.com');
  });

  it('GET /api/philosophers serves local /assets/philosophers/*.jpg avatars (zero Wikimedia 400 URLs)', async () => {
    const res = await request(app).get('/api/philosophers');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(5);
    for (const p of res.body) {
      expect(p.avatar).toMatch(/^\/assets\/philosophers\/.+\.jpg$/);
    }
  });

  it('Utility/Auth routes include X-Robots-Tag: noindex, nofollow', async () => {
    for (const u of ['/login', '/register', '/account', '/payment-result']) {
      const res = await request(app).get(u);
      expect(res.status, `Expected 200 for ${u}`).toBe(200);
      expect(res.headers['x-robots-tag']).toContain('noindex');
      expect(res.text).toContain('noindex, nofollow');
    }
  });

  it('Legacy query URLs (?book=, ?philosopher=) redirect 301 to Clean URLs while preserving Socrates Deep-Link (?chat=socrates)', async () => {
    const rBook = await request(app).get('/?book=suy-tuong');
    expect(rBook.status).toBe(301);
    expect(rBook.headers.location).toBe('/kinh-dien/suy-tuong');

    const rPhil = await request(app).get('/?philosopher=lao-tzu');
    expect(rPhil.status).toBe(301);
    expect(rPhil.headers.location).toBe('/triet-gia/lao-tzu');

    // Clean URL nhận query thừa từ Vercel redirect phải 301 dọn sạch query
    const rCleanBookQuery = await request(app).get('/kinh-dien/dao-duc-kinh?book=dao-duc-kinh');
    expect(rCleanBookQuery.status).toBe(301);
    expect(rCleanBookQuery.headers.location).toBe('/kinh-dien/dao-duc-kinh');

    const rCleanPhilQuery = await request(app).get('/triet-gia/marcus-aurelius?philosopher=marcus-aurelius');
    expect(rCleanPhilQuery.status).toBe(301);
    expect(rCleanPhilQuery.headers.location).toBe('/triet-gia/marcus-aurelius');

    const rChat = await request(app).get('/?chat=socrates&book=suy-tuong&prompt=test');
    expect(rChat.status).toBe(200);
  });

  it('Upgraded Quick-Win & SC-04..08 blog posts render clean Title (no duplicate brand), AEO, H2 Dynamic TOC, Organization author & FAQPage schema', async () => {
    const checks = [
      { slug: 'y-chi-hung-cuong-amor-fati-nietzsche-nghe-thuat-yeu-nghich-canh', needle: 'Amor Fati Là Gì?' },
      { slug: 'dao-duc-kinh-triet-ly-vo-vi-nghe-thuat-song-thuan-tu-nhien', needle: 'Vô Vi Nhi Vô Bất Vi' },
      { slug: 'an-du-hang-dong-plato-thuc-tai-hay-ao-anh-thuat-toan', needle: 'Cái hang Plato' },
      { slug: 'nghe-thuat-khac-ky-trong-doi-song-so', needle: 'Nghệ Thuật Khắc Kỷ Trong Đời Sống Số' },
      { slug: 'khac-ky-tri-chung-overthinking-phao-dai-noi-tam-marcus-aurelius', needle: 'Overthinking' },
      { slug: 'triet-ly-vo-vi-quan-tri-nang-luong-ca-nhan-nghe-thuat-buong-bo', needle: 'Vô Vi' },
      { slug: 'marcus-aurelius-nghe-thuat-yeu-thuong-tha-nhan-tinh-yeu-khac-ky', needle: 'Marcus Aurelius' },
      { slug: 'nguyen-ly-gay-hai-john-stuart-mill-ranh-gioi-tu-do-ca-nhan', needle: 'John Stuart Mill' },
      { slug: 'chu-nghia-khac-ky-la-gi-toan-tap', needle: 'Chủ Nghĩa Khắc Kỷ Là Gì?' },
      { slug: 'sach-triet-hoc-kinh-dien-nen-doc', needle: 'Top 5 Cuốn Sách Triết Học Kinh Điển' },
      { slug: 'tom-tat-12-quyen-suy-tuong-marcus-aurelius', needle: 'Tóm Tắt 12 Quyển Suy Tưởng' },
      { slug: 'phuong-phap-truy-van-socrates-tu-duy-phan-bien', needle: 'Phương Pháp Truy Vấn Socrates' },
      { slug: 'giai-nghia-chuong-1-dao-duc-kinh-dao-kha-dao', needle: 'Đạo Khả Đạo' },
      { slug: 'memento-mori-la-gi-triet-ly-khac-ky', needle: 'Memento Mori' },
      { slug: '6-nhom-cau-hoi-socrates-ren-luyen-tu-duy', needle: '6 Nhóm Câu Hỏi Socrates' },
      { slug: 'trich-dan-hay-suy-tuong-marcus-aurelius', needle: '25 Trích Dẫn Hay Nhất Trong Sách Suy Tưởng' },
      { slug: 'triet-gia-cai-tri-plato-cong-ly-nha-nuoc', needle: 'Triết Gia Cai Trị' },
      { slug: 'nhap-mon-triet-hoc-cho-nguoi-moi', needle: 'Nhập Môn Triết Học Cho Người Mới' },
      { slug: 'so-sanh-dao-giao-va-phat-giao', needle: 'Đạo Giáo Và Phật Giáo' },
      { slug: 'ung-dung-khac-ky-trong-cong-viec', needle: 'Khắc Kỷ Ứng Dụng Trong Công Việc' },
      { slug: 'ky-luat-noi-tam-marcus-aurelius', needle: 'Kỷ Luật Bản Thân Từ Marcus Aurelius' },
      { slug: 'cac-cap-do-cua-tu-duy-phan-bien-va-cach-ren-luyen', needle: 'Tư Duy Phản Biện' },
      { slug: 'so-sanh-triet-hoc-dong-tay-co-dai', needle: 'Triết Học Cổ Đại Phương Tây Và Phương Đông' },
      { slug: 'sieu-nhan-ubermensch-nietzsche-y-nghia-hien-dai', needle: 'Übermensch' },
      { slug: 'so-sanh-tu-tuong-khong-tu-va-lao-tu', needle: 'Khổng Tử Và Lão Tử' },
      { slug: 'huong-dan-doc-suy-tuong-marcus-aurelius-cho-nguoi-moi', needle: 'Cách Đọc Sách Suy Tưởng' },
      { slug: 'doi-thoai-triet-hoc-voi-socrates-ai-sophia-codex', needle: 'Đối Thoại Triết Học Với AI' },
      { slug: 'cac-truong-phai-triet-hoc-kinh-dien', needle: '5 Trường Phái Triết Học Lớn' },
      { slug: 'nhi-phan-quyen-kiem-soat-marcus-aurelius-va-epictetus', needle: 'Nhị Phân Quyền Kiểm Soát' },
      { slug: 'trai-nghiem-thu-vien-triet-hoc-toan-van-audio-socrates-ai', needle: 'Nghe Sách Nói Triết Học' },
    ];
    for (const c of checks) {
      const res = await request(app).get(`/blog/${c.slug}`);
      expect(res.status).toBe(200);
      expect(res.text).toContain(c.needle);
      expect(res.text).not.toContain('Sophia Codex — Sophia Codex');
      expect(res.text).toContain('Định nghĩa nhanh (AEO)');
      expect(res.text).toContain('FAQPage');
      expect(res.text).toContain('"width": 256');
      expect(res.text).toContain('socrates_cta_clicked');
      const bodyMatch = res.text.match(/<div class="article-body">([\s\S]*?)<!-- FAQ SECTION/i);
      const bodyH2Count = bodyMatch ? (bodyMatch[1].match(/<h2\b/gi) || []).length : 0;
      expect(bodyH2Count, `Expected >=2 H2 in .article-body for ${c.slug}`).toBeGreaterThanOrEqual(2);
    }

    // SC-12 Hub đa tác phẩm phải mentions đủ 5 kinh điển
    const hubRes = await request(app).get('/blog/sach-triet-hoc-kinh-dien-nen-doc');
    expect(hubRes.text).toContain('Triết học kinh điển Đông – Tây');
    expect(hubRes.text).toContain('Bàn Về Tự Do (On Liberty)');
  });

  it('GET /blog renders SSR Pagination (page 1 -> rel=next, page 2 -> rel=prev) and dynamic canonical', async () => {
    const p1 = await request(app).get('/blog');
    expect(p1.status).toBe(200);
    expect(p1.text).toContain('<link rel="canonical" href="https://www.vusitien.click/blog">');
    expect(p1.text).toContain('aria-label="Phân trang Blog"');
    expect(p1.text).toContain('href="/blog?page=2"');
    expect(p1.text).toContain('<link rel="next" href="https://www.vusitien.click/blog?page=2">');

    const p2 = await request(app).get('/blog?page=2');
    expect(p2.status).toBe(200);
    expect(p2.text).toContain('<link rel="canonical" href="https://www.vusitien.click/blog?page=2">');
    expect(p2.text).toContain('<link rel="prev" href="https://www.vusitien.click/blog">');
    expect(p2.text).toContain('aria-current="page"');
    expect(p2.text).toContain('rel="prev"');
    expect(p2.text).toContain('href="/blog"');
  });

  it('GET /blog/cong-ly-la-gi-theo-plato-trong-cong-hoa parses nested bold/italic, ordered lists, ISO date and strips duplicate boxes', async () => {
    const res = await request(app).get('/blog/cong-ly-la-gi-theo-plato-trong-cong-hoa');
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/<meta property="article:published_time" content="\d{4}-\d{2}-\d{2}T/);
    expect(res.text).toContain('<strong>Công lý theo Plato (<em>Dikaiosyne</em>)</strong>');
    expect(res.text).not.toContain('Epithymia*');
    expect(res.text).toContain('<ol>');
    expect(res.text).not.toContain('font-family: \'"Playfair Display"\'');
    const takeawayMatches = res.text.match(/Điểm cốt lõi/g) || [];
    expect(takeawayMatches.length).toBe(1);
    const citationBoxMatches = res.text.match(/Trích Dẫn Học Thuật \(Academic Citation\)/g) || [];
    expect(citationBoxMatches.length).toBe(1);
  });

  it('GET /blog/:nonexistent returns real HTTP 404 with X-Robots-Tag noindex', async () => {
    const res = await request(app).get('/blog/bai-viet-khong-ton-tai-xyz');
    expect(res.status).toBe(404);
    expect(res.headers['x-robots-tag']).toContain('noindex');
  });
});
