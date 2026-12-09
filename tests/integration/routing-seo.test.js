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
});
