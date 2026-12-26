const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');
const fs = require('fs');
const { securityMiddleware } = require('./middleware/security');
const { sessionMiddleware } = require('./middleware/session');
const { csrfProtection, csrfToken } = require('./middleware/csrf');
const { errorHandler } = require('./middleware/errorHandler');
const logger = require('./lib/logger');

// Import route modules
const healthRoutes = require('./modules/health/routes');
const overviewRoutes = require('./modules/overview/routes');
const bookRoutes = require('./modules/books/routes');
const chapterRoutes = require('./modules/chapters/routes');
const quoteRoutes = require('./modules/quotes/routes');
const philosopherRoutes = require('./modules/philosophers/routes');
const categoryRoutes = require('./modules/categories/routes');
const authRoutes = require('./modules/auth/routes');
const accountRoutes = require('./modules/account/routes');
const usersRoutes = require('./modules/users/routes');
const rolesRoutes = require('./modules/roles/routes');
const auditRoutes = require('./modules/audit/routes');
const adminContentRoutes = require('./modules/admin-content/routes');
const readerRoutes = require('./modules/reader/routes');
const communityRoutes = require('./modules/community/routes');
const gamificationRoutes = require('./modules/gamification/routes');
const aiRoutes = require('./modules/ai/routes');
const paymentsRoutes = require('./modules/payments/routes');
const blogRoutes = require('./modules/blog/routes');
const seoRoutes = require('./modules/seo/routes');
const { prisma } = require('./lib/prisma');

// Khởi tạo Express app
const app = express();
app.set('trust proxy', 1);

// --- 1. Security & Core Middleware ---
app.use(securityMiddleware());
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// --- 2. Logging Middleware ---
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info({
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      reqId: req.id
    });
  });
  next();
});

// --- 3. SEO & AI Engine Routes (Ưu tiên động cho sitemap.xml, robots.txt, llms.txt) ---
app.use('/', seoRoutes);

// --- 3.05 Chuyển hướng 301 URL tham số cũ (?book=, ?philosopher=) sang Clean URL trước static index.html ---
// Giữ nguyên luồng Socrates Deep-Link (?chat=socrates&book=...)
const VALID_LEGACY_BOOKS = new Set(['dao-duc-kinh', 'suy-tuong', 'cong-hoa', 'zarathustra', 'ban-ve-tu-do']);
const VALID_LEGACY_PHILS = new Set(['marcus-aurelius', 'socrates', 'lao-tzu', 'nietzsche', 'john-stuart-mill']);
app.use((req, res, next) => {
  if ((req.path === '/' || req.path === '/index.html') && !req.query.chat) {
    if (req.query.book && VALID_LEGACY_BOOKS.has(String(req.query.book))) {
      return res.redirect(301, `/kinh-dien/${encodeURIComponent(String(req.query.book))}`);
    }
    if (req.query.philosopher && VALID_LEGACY_PHILS.has(String(req.query.philosopher))) {
      return res.redirect(301, `/triet-gia/${encodeURIComponent(String(req.query.philosopher))}`);
    }
  }
  next();
});

// --- 3.1 Static Assets (phục vụ frontend từ public/) ---
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
app.use(express.static(PUBLIC_DIR, {
  maxAge: process.env.NODE_ENV === 'production' ? '1d' : 0,
  etag: true,
}));

// --- 4. Authentication & Session ---
app.use(sessionMiddleware);

// --- 5. API V1 Routes ---
const apiV1Router = express.Router();

// Route cấp CSRF token (công khai, GET)
apiV1Router.get('/auth/csrf', csrfToken);

// Áp dụng bảo vệ CSRF cho các thao tác ghi (POST/PUT/PATCH/DELETE)
apiV1Router.use(csrfProtection);

// Mount modules vào API v1
apiV1Router.use('/admin', adminContentRoutes);
apiV1Router.use('/payments', paymentsRoutes);
apiV1Router.use('/reader', readerRoutes);
apiV1Router.use('/community', communityRoutes);
apiV1Router.use('/gamification', gamificationRoutes);
apiV1Router.use('/ai', aiRoutes);
apiV1Router.use('/auth', authRoutes);
apiV1Router.use('/account', accountRoutes);
apiV1Router.use('/users', usersRoutes);
apiV1Router.use('/roles', rolesRoutes);
apiV1Router.use('/audit-logs', auditRoutes);
apiV1Router.use('/health', healthRoutes);
apiV1Router.use('/overview', overviewRoutes);
apiV1Router.use('/books', bookRoutes);
apiV1Router.use('/chapters', chapterRoutes);
apiV1Router.use('/quotes', quoteRoutes);
apiV1Router.use('/philosophers', philosopherRoutes);
apiV1Router.use('/categories', categoryRoutes);

// Daily Cron Job (bảo vệ bởi CRON_SECRET)
apiV1Router.get('/cron/daily', async (req, res) => {
  const authHeader = req.headers['authorization'];
  const expectedSecret = process.env.CRON_SECRET;
  if (expectedSecret && authHeader !== `Bearer ${expectedSecret}`) {
    return res.status(401).json({ error: 'Unauthorized cron request' });
  }

  try {
    const now = new Date();
    let cleanedOrders = 0;
    if (process.env.DATABASE_URL && prisma && prisma.order) {
      // 1. Hủy đơn hàng pending quá hạn
      const expiredOrders = await prisma.order.updateMany({
        where: {
          status: 'PENDING',
          expiresAt: { lt: now }
        },
        data: { status: 'EXPIRED' }
      });
      cleanedOrders = expiredOrders.count;

      // 2. Dọn dẹp token email đã hết hạn
      await prisma.emailToken.deleteMany({
        where: { expiresAt: { lt: now } }
      });

      // 3. Dọn dẹp session đã hết hạn
      await prisma.session.deleteMany({
        where: { expiresAt: { lt: now } }
      });
    }

    // 4. Tự động dọn dẹp các mục trong Thùng Rác SQLite đã quá hạn 30 ngày
    let purgedTrash = { purgedBooks: 0, purgedChapters: 0 };
    try {
      const dbService = require('../server/db');
      purgedTrash = dbService.purgeExpiredTrash();
    } catch (e) {
      logger.warn({ e }, 'Không thể dọn dẹp thùng rác SQLite trong cron');
    }

    res.json({
      success: true,
      timestamp: now,
      cleanedOrders,
      purgedTrash
    });
  } catch (err) {
    logger.error({ err }, 'Lỗi khi chạy Daily Cron');
    res.status(500).json({ error: err.message });
  }
});

// Gắn API v1 Router
app.use('/api/v1', apiV1Router);

// --- 5.1 Blog Routes ---
app.use('/blog', blogRoutes);

// --- 6. SQLite API Router (hỗ trợ toàn bộ Admin Studio & REST API) ---
const sqliteApiRouter = require('./modules/sqlite-api');
app.use('/api', sqliteApiRouter);

// --- 7. Trang Quản trị (Admin Studio) ---
// Admin HTML nằm trong views/ — bảo vệ bằng server-side session check + client-side guard
function requireAdminSession(req, res, next) {
  const user = req.user;
  const isAdmin = user && (
    user.isSuperAdmin === true ||
    (Array.isArray(user.permissions) && (
      user.permissions.includes('*') ||
      user.permissions.includes('admin') ||
      user.permissions.some(p => typeof p === 'string' && p.startsWith('admin.'))
    )) ||
    (Array.isArray(user.roles) && user.roles.includes('admin'))
  );

  if (!isAdmin) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    return res.redirect('/login?next=/admin&reason=auth_required');
  }
  next();
}

app.get('/admin', requireAdminSession, (req, res) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.sendFile(path.join(__dirname, '..', 'views', 'admin.html'));
});

app.get('/admin.html', requireAdminSession, (req, res) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.sendFile(path.join(__dirname, '..', 'views', 'admin.html'));
});

// --- 8. Clean URL Routing, SSR SEO Metadata & Real HTTP 404 ---
const CANONICAL_BASE = 'https://www.vusitien.click';
const BOOK_IMAGE_MAP = {
  'dao-duc-kinh': `${CANONICAL_BASE}/assets/philosophers/lao-tzu.jpg?v=2`,
  'suy-tuong': `${CANONICAL_BASE}/assets/philosophers/marcus-aurelius.jpg?v=2`,
  'cong-hoa': `${CANONICAL_BASE}/assets/philosophers/socrates-plato.jpg?v=2`,
  'zarathustra': `${CANONICAL_BASE}/assets/philosophers/nietzsche.jpg?v=2`,
  'ban-ve-tu-do': `${CANONICAL_BASE}/assets/philosophers/john-stuart-mill.jpg?v=2`,
};
const BOOK_WIKIDATA_MAP = {
  'dao-duc-kinh': 'https://www.wikidata.org/wiki/Q129772',
  'suy-tuong': 'https://www.wikidata.org/wiki/Q660086',
  'cong-hoa': 'https://www.wikidata.org/wiki/Q123397',
  'zarathustra': 'https://www.wikidata.org/wiki/Q193630',
  'ban-ve-tu-do': 'https://www.wikidata.org/wiki/Q1053913',
};
const PHILOSOPHER_IMAGE_MAP = {
  'marcus-aurelius': `${CANONICAL_BASE}/assets/philosophers/marcus-aurelius.jpg?v=2`,
  'socrates': `${CANONICAL_BASE}/assets/philosophers/socrates-plato.jpg?v=2`,
  'lao-tzu': `${CANONICAL_BASE}/assets/philosophers/lao-tzu.jpg?v=2`,
  'nietzsche': `${CANONICAL_BASE}/assets/philosophers/nietzsche.jpg?v=2`,
  'john-stuart-mill': `${CANONICAL_BASE}/assets/philosophers/john-stuart-mill.jpg?v=2`,
};
const PHILOSOPHER_WIKIDATA_MAP = {
  'marcus-aurelius': ['https://www.wikidata.org/wiki/Q1430', 'https://vi.wikipedia.org/wiki/Marcus_Aurelius'],
  'socrates': ['https://www.wikidata.org/wiki/Q859', 'https://vi.wikipedia.org/wiki/Plato'],
  'lao-tzu': ['https://www.wikidata.org/wiki/Q9333', 'https://vi.wikipedia.org/wiki/L%C3%A3o_T%E1%BB%AD'],
  'nietzsche': ['https://www.wikidata.org/wiki/Q9358', 'https://vi.wikipedia.org/wiki/Friedrich_Nietzsche'],
  'john-stuart-mill': ['https://www.wikidata.org/wiki/Q50020', 'https://vi.wikipedia.org/wiki/John_Stuart_Mill'],
};

function escapeAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function sendNotFoundHtml(res) {
  res.status(404);
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  const notFoundPath = path.join(PUBLIC_DIR, '404.html');
  if (fs.existsSync(notFoundPath)) {
    return res.sendFile(notFoundPath);
  }
  return res.type('text/plain').send('404 - Trang không tồn tại');
}

function renderIndexWithSeo(res, { title, description, canonicalUrl, ogImage, schemaObj }) {
  const indexPath = path.join(PUBLIC_DIR, 'index.html');
  let html = fs.readFileSync(indexPath, 'utf8');
  const safeTitle = escapeAttr(title);
  const safeDesc = escapeAttr(description);
  const safeUrl = escapeAttr(canonicalUrl);
  const safeImg = escapeAttr(ogImage || `${CANONICAL_BASE}/assets/philosophers/marcus-aurelius.jpg?v=2`);

  html = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, `<meta name="description" content="${safeDesc}">`)
    .replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${safeUrl}">`)
    .replace(/<link\s+rel="alternate"\s+hreflang="vi"\s+href="[^"]*"\s*\/?>/i, `<link rel="alternate" hreflang="vi" href="${safeUrl}">`)
    .replace(/<link\s+rel="alternate"\s+hreflang="x-default"\s+href="[^"]*"\s*\/?>/i, `<link rel="alternate" hreflang="x-default" href="${safeUrl}">`)
    .replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${safeUrl}">`)
    .replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${safeTitle}">`)
    .replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${safeDesc}">`)
    .replace(/<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${safeImg}">`)
    .replace(/<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${safeTitle}">`)
    .replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:description" content="${safeDesc}">`)
    .replace(/<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:image" content="${safeImg}">`);

  if (schemaObj) {
    const extraScript = `\n  <!-- SSR Page-Specific Structured Data -->\n  <script type="application/ld+json">\n${JSON.stringify(schemaObj, null, 2)}\n  </script>\n</head>`;
    html = html.replace('</head>', extraScript);
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.send(html);
}

app.get('/library', (req, res) => {
  res.redirect(301, '/thu-vien');
});

app.get('/thu-vien', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'library.html'));
});

app.get('/pricing', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'pricing.html'));
});

app.get('/privacy', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'privacy.html'));
});

app.get('/terms', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'terms.html'));
});

const NOINDEX_PAGES = [
  { route: '/login', file: 'login.html' },
  { route: '/register', file: 'register.html' },
  { route: '/forgot-password', file: 'forgot-password.html' },
  { route: '/reset-password', file: 'reset-password.html' },
  { route: '/verify-email', file: 'verify-email.html' },
  { route: '/account', file: 'account.html' },
  { route: '/payment-result', file: 'payment-result.html' },
];
NOINDEX_PAGES.forEach(({ route, file }) => {
  app.get(route, (req, res) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.sendFile(path.join(PUBLIC_DIR, file));
  });
});

app.get('/kinh-dien/:bookId', (req, res) => {
  try {
    const dbService = require('../server/db');
    const bookId = String(req.params.bookId || '').trim();
    const book = dbService.getBookById ? dbService.getBookById(bookId) : null;
    if (!book || (book.status && book.status !== 'published')) {
      return sendNotFoundHtml(res);
    }

    // Dọn query thừa (?book= / ?philosopher=) do Vercel redirect mang theo, vẫn bảo vệ ?chat=socrates
    if ((req.query.book || req.query.philosopher) && !req.query.chat) {
      return res.redirect(301, `/kinh-dien/${encodeURIComponent(book.id)}`);
    }

    const canonicalUrl = `${CANONICAL_BASE}/kinh-dien/${encodeURIComponent(book.id)}`;
    const ogImage = BOOK_IMAGE_MAP[book.id] || `${CANONICAL_BASE}/assets/philosophers/marcus-aurelius.jpg?v=2`;
    const title = `${book.title} — ${book.author} | Bản Dịch Toàn Văn | Sophia Codex`;
    const description = (book.summary || book.tagline || `Đọc trọn bộ tác phẩm ${book.title} của ${book.author} kèm âm thanh thiền định và đối thoại Socrates AI tại Sophia Codex.`).slice(0, 160);
    const schemaObj = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Book',
          '@id': `${canonicalUrl}#book`,
          name: book.title,
          alternateName: book.originalTitle || undefined,
          author: { '@type': 'Person', name: book.author },
          url: canonicalUrl,
          inLanguage: 'vi',
          image: ogImage,
          description,
          sameAs: BOOK_WIKIDATA_MAP[book.id] || undefined,
          publisher: { '@type': 'Organization', '@id': `${CANONICAL_BASE}/#organization`, name: 'Sophia Codex' }
        },
        {
          '@type': 'BreadcrumbList',
          '@id': `${canonicalUrl}#breadcrumb`,
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: `${CANONICAL_BASE}/` },
            { '@type': 'ListItem', position: 2, name: 'Thư viện Kinh điển', item: `${CANONICAL_BASE}/thu-vien` },
            { '@type': 'ListItem', position: 3, name: book.title, item: canonicalUrl }
          ]
        }
      ]
    };

    return renderIndexWithSeo(res, { title, description, canonicalUrl, ogImage, schemaObj });
  } catch (err) {
    logger.error({ err }, 'Lỗi render SSR /kinh-dien/:bookId');
    return sendNotFoundHtml(res);
  }
});

app.get('/triet-gia/:philosopherId', (req, res) => {
  try {
    const dbService = require('../server/db');
    const philId = String(req.params.philosopherId || '').trim();
    const philosophers = dbService.getAllPhilosophers ? dbService.getAllPhilosophers() : [];
    const phil = philosophers.find(p => p.id === philId);
    if (!phil) {
      return sendNotFoundHtml(res);
    }

    // Dọn query thừa (?philosopher= / ?book=) do Vercel redirect mang theo, vẫn bảo vệ ?chat=socrates
    if ((req.query.philosopher || req.query.book) && !req.query.chat) {
      return res.redirect(301, `/triet-gia/${encodeURIComponent(phil.id)}`);
    }

    const canonicalUrl = `${CANONICAL_BASE}/triet-gia/${encodeURIComponent(phil.id)}`;
    const ogImage = PHILOSOPHER_IMAGE_MAP[phil.id] || `${CANONICAL_BASE}/assets/philosophers/marcus-aurelius.jpg?v=2`;
    const title = `${phil.name} — ${phil.title || 'Triết Gia Kinh Điển'} | Sophia Codex`;
    const description = (phil.bio || `Khám phá cuộc đời, tư tưởng và tác phẩm kinh điển của ${phil.name} tại Thư viện Triết học Sophia Codex.`).slice(0, 160);
    const schemaObj = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Person',
          '@id': `${canonicalUrl}#person`,
          name: phil.name,
          description,
          url: canonicalUrl,
          image: ogImage,
          sameAs: PHILOSOPHER_WIKIDATA_MAP[phil.id] || undefined,
          mainEntityOfPage: canonicalUrl
        },
        {
          '@type': 'BreadcrumbList',
          '@id': `${canonicalUrl}#breadcrumb`,
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: `${CANONICAL_BASE}/` },
            { '@type': 'ListItem', position: 2, name: 'Triết gia', item: `${CANONICAL_BASE}/thu-vien` },
            { '@type': 'ListItem', position: 3, name: phil.name, item: canonicalUrl }
          ]
        }
      ]
    };

    return renderIndexWithSeo(res, { title, description, canonicalUrl, ogImage, schemaObj });
  } catch (err) {
    logger.error({ err }, 'Lỗi render SSR /triet-gia/:philosopherId');
    return sendNotFoundHtml(res);
  }
});

app.get('/bai-viet/:slug', (req, res) => {
  res.redirect(301, '/blog/' + req.params.slug);
});

app.get('/', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

// Fallback 404 thực cho các đường dẫn không tồn tại (chấm dứt Soft-404)
app.use((req, res) => {
  if (req.originalUrl.startsWith('/api')) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'API endpoint không tồn tại' } });
  }
  return sendNotFoundHtml(res);
});

// --- 9. Xử lý lỗi tập trung ---
app.use(errorHandler);

module.exports = app;
