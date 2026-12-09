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

    const rChat = await request(app).get('/?chat=socrates&book=suy-tuong&prompt=test');
    expect(rChat.status).toBe(200);
  });

  it('Upgraded Quick-Win SC-01..03 blog posts render AEO Direct Answer & FAQPage schema', async () => {
    const checks = [
      { slug: 'y-chi-hung-cuong-amor-fati-nietzsche-nghe-thuat-yeu-nghich-canh', needle: 'Amor Fati Là Gì?' },
      { slug: 'dao-duc-kinh-triet-ly-vo-vi-nghe-thuat-song-thuan-tu-nhien', needle: 'Vô Vi Nhi Vô Bất Vi' },
      { slug: 'an-du-hang-dong-plato-thuc-tai-hay-ao-anh-thuat-toan', needle: 'Cái hang Plato' },
      { slug: 'chu-nghia-khac-ky-la-gi-toan-tap', needle: 'Chủ Nghĩa Khắc Kỷ Là Gì?' },
      { slug: 'sach-triet-hoc-kinh-dien-nen-doc', needle: 'Top 5 Cuốn Sách Triết Học Kinh Điển' },
    ];
    for (const c of checks) {
      const res = await request(app).get(`/blog/${c.slug}`);
      expect(res.status).toBe(200);
      expect(res.text).toContain(c.needle);
      expect(res.text).toContain('Định nghĩa nhanh (AEO)');
      expect(res.text).toContain('FAQPage');
    }
  });
});
