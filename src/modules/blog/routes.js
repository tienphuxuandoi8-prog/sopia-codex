const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const marked = require('../../lib/markdown');
const dbService = require('../../../server/db');

// Đọc template blog-detail.html và blog-list.html
const viewsDir = path.join(__dirname, '..', '..', '..', 'views');

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatCoverUrl(rawUrl) {
  const url = rawUrl || '/assets/blog/blog-default.jpg';
  if (url.includes('/assets/philosophers/') && !url.includes('?')) {
    return `${url}?v=2`;
  }
  return url;
}

function stripDuplicateTemplateBlocks(rawMd) {
  if (!rawMd) return '';
  let md = rawMd.replace(/\r\n/g, '\n');
  // Strip leading Key Takeaways blockquote (template renders its own styled Key Takeaways box)
  md = md.replace(/^\s*>\s*\*\*✦\s*Điểm cốt lõi\s*\(Key Takeaways\):?\*\*[ \t]*(?:\n>.*)*(?:\n+)?/i, '');
  // Strip trailing horizontal rule + Academic Citation blockquote (template renders interactive citation box)
  md = md.replace(/\n+(?:---\s*\n+)?\s*>\s*\*\*🔖\s*Trích Dẫn Học Thuật\s*\(Academic Citation\):?\*\*[ \t]*(?:\n>.*)*\s*$/i, '');
  return md.trim();
}

function formatBrandTitle(rawTitle) {
  const cleaned = String(rawTitle || '')
    .trim()
    .replace(/\s*(?:—|–|-|\|)\s*Sophia Codex\s*$/i, '')
    .trim();
  if (/Sophia Codex$/i.test(cleaned)) {
    return cleaned;
  }
  return `${cleaned} — Sophia Codex`;
}

// 1. Trang danh sách bài viết /blog
router.get('/', (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = 24;
    const offset = (page - 1) * limit;
    const category = req.query.category || 'ALL';
    const search = req.query.q || '';

    const allMatching = dbService.getAllBlogPosts({
      status: 'PUBLISHED',
      category: category === 'ALL' ? null : category,
      limit: 1000,
      offset: 0,
      search: search || null
    });
    const totalPosts = allMatching.length;
    const totalPages = Math.max(1, Math.ceil(totalPosts / limit));
    const currentPage = Math.min(page, totalPages);
    const posts = allMatching.slice((currentPage - 1) * limit, currentPage * limit);

    // Lấy template danh sách blog
    const templatePath = path.join(viewsDir, 'blog-list.html');
    let html = fs.readFileSync(templatePath, 'utf8');

    // Render danh sách bài viết dưới dạng HTML chuẩn SEO
    let cardsHtml = '';
    if (posts.length === 0) {
      cardsHtml = `
        <div class="col-span-full text-center py-16 bg-stone-100/60 dark:bg-emerald-950/30 rounded-2xl border border-stone-200 dark:border-emerald-800/60">
          <p class="text-stone-500 dark:text-stone-400 font-serif text-lg">Chưa có bài viết nào phù hợp.</p>
          <a href="/blog" class="inline-block mt-4 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline">Quay lại tất cả bài viết &rarr;</a>
        </div>
      `;
    } else {
      cardsHtml = posts.map(post => {
        const coverImg = formatCoverUrl(post.cover_image);
        const imgPosClass = coverImg.includes('/assets/philosophers/') ? 'object-cover object-top' : 'object-cover';
        const dateStr = new Date(post.created_at).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
        return `
          <article class="group bg-white dark:bg-emerald-950/40 rounded-2xl border border-stone-200 dark:border-emerald-800/60 overflow-hidden shadow-sm hover:shadow-xl transition-all flex flex-col h-full">
            <a href="/blog/${escapeHtml(post.slug)}" class="block aspect-video overflow-hidden relative">
              <img src="${escapeHtml(coverImg)}" alt="${escapeHtml(post.title)}" onerror="this.onerror=null; this.src='/assets/blog/blog-default.jpg';" class="w-full h-full ${imgPosClass} group-hover:scale-105 transition-transform duration-500" loading="lazy">
              <span class="absolute top-3 left-3 px-2.5 py-1 text-[11px] font-semibold bg-emerald-950/80 backdrop-blur-md text-amber-300 rounded-full border border-amber-500/30">
                ${escapeHtml(post.category)}
              </span>
            </a>
            <div class="p-6 flex-1 flex flex-col justify-between">
              <div>
                <div class="flex items-center gap-3 text-xs text-stone-500 dark:text-stone-400 mb-2.5">
                  <span>${dateStr}</span>
                  <span>•</span>
                  <span>${post.reading_time || 5} phút đọc</span>
                </div>
                <h2 class="font-heading font-bold text-lg md:text-xl text-stone-900 dark:text-stone-100 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors line-clamp-2 mb-3">
                  <a href="/blog/${escapeHtml(post.slug)}">${escapeHtml(post.title)}</a>
                </h2>
                <p class="font-serif text-sm text-stone-600 dark:text-stone-400 line-clamp-3 leading-relaxed mb-4">
                  ${escapeHtml(post.summary || '')}
                </p>
              </div>
              <div class="pt-4 border-t border-stone-100 dark:border-emerald-900/60 flex items-center justify-between">
                <span class="text-xs font-medium text-stone-500 dark:text-stone-400">Tác giả: <strong class="text-stone-700 dark:text-stone-200">${escapeHtml(post.author || 'Sophia Codex')}</strong></span>
                <a href="/blog/${escapeHtml(post.slug)}" class="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1 hover:translate-x-1 transition-transform">
                  Đọc tiếp &rarr;
                </a>
              </div>
            </div>
          </article>
        `;
      }).join('\n');
    }

    let paginationHtml = '';
    const buildPageUrl = (p) => {
      const params = new URLSearchParams();
      if (p > 1) params.set('page', String(p));
      if (category && category !== 'ALL') params.set('category', category);
      if (search) params.set('q', search);
      const qs = params.toString();
      return qs ? `/blog?${qs}` : '/blog';
    };
    if (totalPages > 1) {
      const pageLinks = [];
      for (let p = 1; p <= totalPages; p++) {
        const activeClass = p === currentPage
          ? 'bg-emerald-950 text-amber-300 border-emerald-950 dark:bg-amber-500 dark:text-emerald-950 dark:border-amber-500 font-bold'
          : 'bg-white dark:bg-emerald-950/40 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-emerald-800 hover:border-amber-500';
        pageLinks.push(`<a href="${buildPageUrl(p)}" class="px-3.5 py-2 rounded-xl border text-xs transition-colors ${activeClass}"${p === currentPage ? ' aria-current="page"' : ''}>${p}</a>`);
      }
      paginationHtml = `
        <nav aria-label="Phân trang Blog" class="mt-12 flex items-center justify-center gap-2 flex-wrap">
          ${currentPage > 1 ? `<a href="${buildPageUrl(currentPage - 1)}" rel="prev" class="px-4 py-2 rounded-xl border border-stone-200 dark:border-emerald-800 bg-white dark:bg-emerald-950/40 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:border-amber-500 transition-colors">&larr; Trang trước</a>` : ''}
          ${pageLinks.join('\n          ')}
          ${currentPage < totalPages ? `<a href="${buildPageUrl(currentPage + 1)}" rel="next" class="px-4 py-2 rounded-xl border border-stone-200 dark:border-emerald-800 bg-white dark:bg-emerald-950/40 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:border-amber-500 transition-colors">Trang sau &rarr;</a>` : ''}
        </nav>
      `;
    }

    // Dynamic canonical & rel="prev"/"next" for paginated /blog?page=N
    const canonicalBase = 'https://www.vusitien.click';
    const selfCanonical = `${canonicalBase}${buildPageUrl(currentPage)}`;
    let paginationHeadLinks = '';
    if (totalPages > 1) {
      if (currentPage > 1) {
        paginationHeadLinks += `\n  <link rel="prev" href="${canonicalBase}${buildPageUrl(currentPage - 1)}">`;
      }
      if (currentPage < totalPages) {
        paginationHeadLinks += `\n  <link rel="next" href="${canonicalBase}${buildPageUrl(currentPage + 1)}">`;
      }
    }
    if (currentPage > 1 && !search && (!category || category === 'ALL')) {
      html = html.replace(
        /<link\s+rel="canonical"\s+href="https:\/\/www\.vusitien\.click\/blog"\s*\/?>/i,
        `<link rel="canonical" href="${escapeHtml(selfCanonical)}">`
      );
      html = html.replace(
        /<meta\s+property="og:url"\s+content="https:\/\/www\.vusitien\.click\/blog"\s*\/?>/i,
        `<meta property="og:url" content="${escapeHtml(selfCanonical)}">`
      );
    }
    if (paginationHeadLinks) {
      html = html.replace('</head>', `${paginationHeadLinks}\n</head>`);
    }

    html = html.replace('<!-- BLOG_CARDS_PLACEHOLDER -->', cardsHtml);
    html = html.replace('<!-- BLOG_PAGINATION_PLACEHOLDER -->', paginationHtml);
    html = html.replace('{{SEARCH_VALUE}}', escapeHtml(search));
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) {
    console.error('Lỗi khi render trang blog list:', err);
    res.status(500).send('Lỗi máy chủ khi tải danh sách blog');
  }
});

// 2. Trang chi tiết bài viết /blog/:slug (ĐẦY ĐỦ SEO & CHATGPT SCHEMA)
router.get('/:slug', (req, res) => {
  try {
    const slug = req.params.slug;
    const post = dbService.getBlogPostBySlug(slug);

    if (!post || post.status !== 'PUBLISHED') {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      return res.status(404).sendFile(path.join(__dirname, '..', '..', '..', 'public', '404.html'));
    }

    // Tăng lượt xem
    dbService.incrementPostViews(post.id);

    // Render Markdown nội dung sang HTML (khử trùng block Key Takeaways & Citation đã có ở template)
    const contentHtml = marked.parse(stripDuplicateTemplateBlocks(post.content || ''));

    // Tạo FAQ JSON-LD nếu có
    let faqList = [];
    try {
      if (post.faq_json) {
        faqList = JSON.parse(post.faq_json);
      }
    } catch(e) {}

    let faqHtml = '';
    let faqSchema = null;
    if (Array.isArray(faqList) && faqList.length > 0) {
      faqSchema = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": faqList.map(item => ({
          "@type": "Question",
          "name": item.q,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": item.a
          }
        }))
      };

      faqHtml = `
        <div class="mt-12 p-6 md:p-8 rounded-2xl bg-amber-500/5 border border-amber-500/20 dark:bg-emerald-950/40 dark:border-emerald-800/60">
          <h3 class="font-heading font-bold text-xl text-stone-900 dark:text-stone-100 mb-6 flex items-center gap-2">
            <span>❓</span> Những câu hỏi thường gặp (FAQ)
          </h3>
          <div class="space-y-4">
            ${faqList.map(item => `
              <div class="p-4 rounded-xl bg-white dark:bg-emerald-950/70 border border-stone-200 dark:border-emerald-800/50">
                <h4 class="font-semibold text-stone-900 dark:text-stone-100 text-sm md:text-base mb-2">${escapeHtml(item.q)}</h4>
                <p class="font-serif text-sm text-stone-600 dark:text-stone-300 leading-relaxed">${escapeHtml(item.a)}</p>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    const defaultHost = 'www.vusitien.click';
    const reqHost = req.get('host') || defaultHost;
    const isLocal = reqHost.includes('localhost') || reqHost.includes('127.0.0.1');
    const host = isLocal ? reqHost : defaultHost;
    const protocol = isLocal ? 'http' : 'https';
    const canonicalUrl = `${protocol}://${host}/blog/${post.slug}`;
    let rawCover = post.cover_image || '/assets/blog/blog-default.jpg';
    const baseCover = (rawCover.startsWith('http://') || rawCover.startsWith('https://'))
      ? rawCover
      : `${protocol}://${host}${rawCover.startsWith('/') ? '' : '/'}${rawCover}`;
    const coverImage = baseCover.includes('/assets/philosophers/') && !baseCover.includes('?')
      ? `${baseCover}?v=2`
      : baseCover;
    const publishDateIso = new Date(post.created_at).toISOString();
    const updateDateIso = new Date(post.updated_at || post.created_at).toISOString();

    // Dữ liệu có cấu trúc Schema.org Article
    const authorName = (post.author || 'Sophia Codex').trim();
    const isOrgAuthor = authorName.toLowerCase() === 'sophia codex';
    const articleSchema = {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      "headline": formatBrandTitle(post.meta_title || post.title).replace(/\s*—\s*Sophia Codex$/i, ''),
      "description": post.meta_desc || post.summary || "",
      "image": [coverImage],
      "datePublished": publishDateIso,
      "dateModified": updateDateIso,
      "author": isOrgAuthor
        ? {
            "@type": "Organization",
            "name": "Sophia Codex",
            "url": `${protocol}://${host}/`
          }
        : {
            "@type": "Person",
            "name": authorName
          },
      "publisher": {
        "@type": "Organization",
        "name": "Sophia Codex",
        "url": `${protocol}://${host}/`,
        "logo": {
          "@type": "ImageObject",
          "url": `${protocol}://${host}/assets/images/logo.png`,
          "width": 256,
          "height": 256
        }
      },
      "mainEntityOfPage": {
        "@type": "WebPage",
        "@id": canonicalUrl
      }
    };

    // Semantic Entity Grounding cho triết gia & tác phẩm (ưu tiên slug trước để link cầu nối Đông-Tây không làm lệch chủ đề)
    const slugLower = (post.slug || '').toLowerCase();
    const contentLower = ((post.title || '') + ' ' + (post.content || '')).toLowerCase();

    let socratesBookId = 'suy-tuong';
    let socratesPrompt = 'Socrates ơi, hãy giúp tôi phân tích sâu hơn góc nhìn triết học trong bài viết này!';

    const isMultiClassicHub =
      slugLower.includes('sach-triet-hoc-kinh-dien') ||
      slugLower.includes('nhap-mon-triet-hoc') ||
      slugLower.includes('cac-truong-phai') ||
      slugLower.includes('so-sanh-triet-hoc') ||
      slugLower.includes('thu-vien-triet-hoc');
    const isSocratesCluster =
      slugLower.includes('socrates') ||
      slugLower.includes('tu-duy-phan-bien') ||
      slugLower.includes('doi-thoai-triet-hoc');
    const isDaoCluster =
      slugLower.includes('dao-duc-kinh') ||
      slugLower.includes('vo-vi') ||
      slugLower.includes('dao-giao') ||
      slugLower.includes('lao-tu') ||
      slugLower.includes('khong-tu');
    const isPlatoCluster =
      slugLower.includes('hang-dong') ||
      slugLower.includes('plato') ||
      slugLower.includes('triet-gia-cai-tri');
    const isNietzscheCluster =
      slugLower.includes('nietzsche') ||
      slugLower.includes('amor-fati') ||
      slugLower.includes('hung-cuong') ||
      slugLower.includes('ubermensch') ||
      slugLower.includes('sieu-nhan');
    const isMillCluster =
      slugLower.includes('john-stuart-mill') ||
      slugLower.includes('gay-hai') ||
      slugLower.includes('ban-ve-tu-do');
    const isStoicCluster =
      slugLower.includes('khac-ky') ||
      slugLower.includes('suy-tuong') ||
      slugLower.includes('memento-mori') ||
      slugLower.includes('marcus-aurelius') ||
      slugLower.includes('epictetus') ||
      slugLower.includes('ky-luat');

    if (isMultiClassicHub) {
      socratesBookId = 'suy-tuong';
      socratesPrompt = 'Socrates ơi, với một người đang tìm cuốn sách triết học kinh điển đầu tiên để đọc trọn văn bản, tôi nên bắt đầu từ Suy Tưởng, Đạo Đức Kinh hay Cộng Hòa?';
      articleSchema.about = {
        "@type": "Thing",
        "name": "Triết học kinh điển Đông – Tây",
        "sameAs": ["https://www.wikidata.org/wiki/Q5891", "https://vi.wikipedia.org/wiki/Tri%E1%BA%BFt_h%E1%BB%8Dc"]
      };
      articleSchema.mentions = [
        { "@type": "Book", "name": "Suy Tưởng (Meditations)", "url": `${protocol}://${host}/kinh-dien/suy-tuong`, "sameAs": ["https://www.wikidata.org/wiki/Q660086"] },
        { "@type": "Book", "name": "Đạo Đức Kinh (Tao Te Ching)", "url": `${protocol}://${host}/kinh-dien/dao-duc-kinh`, "sameAs": ["https://www.wikidata.org/wiki/Q129772"] },
        { "@type": "Book", "name": "Cộng Hòa (The Republic)", "url": `${protocol}://${host}/kinh-dien/cong-hoa`, "sameAs": ["https://www.wikidata.org/wiki/Q123397"] },
        { "@type": "Book", "name": "Zarathustra Đã Nói Như Thế", "url": `${protocol}://${host}/kinh-dien/zarathustra`, "sameAs": ["https://www.wikidata.org/wiki/Q193630"] },
        { "@type": "Book", "name": "Bàn Về Tự Do (On Liberty)", "url": `${protocol}://${host}/kinh-dien/ban-ve-tu-do`, "sameAs": ["https://www.wikidata.org/wiki/Q1053913"] }
      ];
    } else if (isSocratesCluster) {
      socratesBookId = 'cong-hoa';
      socratesPrompt = 'Socrates ơi, hãy dùng phương pháp truy vấn Elenchus đặt cho tôi 3 câu hỏi phản biện sắc bén để kiểm tra một niềm tin tôi đang cho là hiển nhiên!';
      articleSchema.about = {
        "@type": "Person",
        "name": "Socrates",
        "sameAs": ["https://www.wikidata.org/wiki/Q913", "https://vi.wikipedia.org/wiki/Socrates"]
      };
      articleSchema.mentions = [
        {
          "@type": "Book",
          "name": "Cộng Hòa (The Republic)",
          "url": `${protocol}://${host}/kinh-dien/cong-hoa`,
          "sameAs": ["https://www.wikidata.org/wiki/Q123397"]
        }
      ];
    } else if (isDaoCluster) {
      socratesBookId = 'dao-duc-kinh';
      socratesPrompt = 'Socrates ơi, triết lý Vô vi của Lão Tử khuyên ta sống thuận tự nhiên như nước, điều này khác gì với sự thụ động hay trốn tránh thực tế?';
      articleSchema.about = {
        "@type": "Person",
        "name": "Lão Tử",
        "alternateName": "Laozi",
        "sameAs": ["https://www.wikidata.org/wiki/Q9333", "https://vi.wikipedia.org/wiki/L%C3%A3o_T%E1%BB%AD"]
      };
      articleSchema.mentions = [
        {
          "@type": "Book",
          "name": "Đạo Đức Kinh (Tao Te Ching)",
          "url": `${protocol}://${host}/kinh-dien/dao-duc-kinh`,
          "sameAs": ["https://www.wikidata.org/wiki/Q129772"]
        }
      ];
    } else if (isPlatoCluster) {
      socratesBookId = 'cong-hoa';
      socratesPrompt = 'Socrates ơi, trong ẩn dụ Hang động và Cộng Hòa của Plato, làm sao để một người phân biệt chân lý với ảo ảnh thuật toán và định kiến số?';
      articleSchema.about = {
        "@type": "Person",
        "name": "Plato",
        "sameAs": ["https://www.wikidata.org/wiki/Q859", "https://vi.wikipedia.org/wiki/Plato"]
      };
      articleSchema.mentions = [
        {
          "@type": "Book",
          "name": "Cộng Hòa (The Republic)",
          "url": `${protocol}://${host}/kinh-dien/cong-hoa`,
          "sameAs": ["https://www.wikidata.org/wiki/Q123397"]
        }
      ];
    } else if (isNietzscheCluster) {
      socratesBookId = 'zarathustra';
      socratesPrompt = 'Socrates ơi, triết lý Amor Fati và lý tưởng Siêu nhân (Übermensch) của Nietzsche dạy ta tự vượt thắng chính mình như thế nào khi gặp khủng hoảng?';
      articleSchema.about = {
        "@type": "Person",
        "name": "Friedrich Nietzsche",
        "sameAs": ["https://www.wikidata.org/wiki/Q9358", "https://vi.wikipedia.org/wiki/Friedrich_Nietzsche"]
      };
      articleSchema.mentions = [
        {
          "@type": "Book",
          "name": "Zarathustra Đã Nói Như Thế",
          "url": `${protocol}://${host}/kinh-dien/zarathustra`,
          "sameAs": ["https://www.wikidata.org/wiki/Q193630"]
        }
      ];
    } else if (isMillCluster) {
      socratesBookId = 'ban-ve-tu-do';
      socratesPrompt = 'Socrates ơi, Nguyên lý gây hại của John Stuart Mill định hình ranh giới tự do cá nhân ra sao trong một xã hội đầy rẫy dư luận và phán xét?';
      articleSchema.about = {
        "@type": "Person",
        "name": "John Stuart Mill",
        "sameAs": ["https://www.wikidata.org/wiki/Q50020", "https://vi.wikipedia.org/wiki/John_Stuart_Mill"]
      };
      articleSchema.mentions = [
        {
          "@type": "Book",
          "name": "Bàn Về Tự Do (On Liberty)",
          "url": `${protocol}://${host}/kinh-dien/ban-ve-tu-do`,
          "sameAs": ["https://www.wikidata.org/wiki/Q1053913"]
        }
      ];
    } else if (isStoicCluster || contentLower.includes('marcus aurelius') || contentLower.includes('khắc kỷ')) {
      socratesBookId = 'suy-tuong';
      socratesPrompt = 'Socrates ơi, Marcus Aurelius dạy về Pháo đài nội tâm và buông bỏ điều bất như ý, trong hoàn cảnh áp lực hiện đại thì ta nên rèn luyện tâm trí thế nào?';
      articleSchema.about = {
        "@type": "Person",
        "name": "Marcus Aurelius",
        "sameAs": ["https://www.wikidata.org/wiki/Q1430", "https://vi.wikipedia.org/wiki/Marcus_Aurelius"]
      };
      articleSchema.mentions = [
        {
          "@type": "Book",
          "name": "Suy Tưởng (Meditations)",
          "url": `${protocol}://${host}/kinh-dien/suy-tuong`,
          "sameAs": ["https://www.wikidata.org/wiki/Q660086"]
        }
      ];
    } else if (contentLower.includes('lão tử')) {
      socratesBookId = 'dao-duc-kinh';
      socratesPrompt = 'Socrates ơi, triết lý Vô vi của Lão Tử khuyên ta sống thuận tự nhiên như nước, điều này khác gì với sự thụ động hay trốn tránh thực tế?';
      articleSchema.about = {
        "@type": "Person",
        "name": "Lão Tử",
        "alternateName": "Laozi",
        "sameAs": ["https://www.wikidata.org/wiki/Q9333", "https://vi.wikipedia.org/wiki/L%C3%A3o_T%E1%BB%AD"]
      };
      articleSchema.mentions = [
        {
          "@type": "Book",
          "name": "Đạo Đức Kinh (Tao Te Ching)",
          "url": `${protocol}://${host}/kinh-dien/dao-duc-kinh`,
          "sameAs": ["https://www.wikidata.org/wiki/Q129772"]
        }
      ];
    }

    // Breadcrumb Schema
    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Trang chủ",
          "item": `${protocol}://${host}/`
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "Blog Minh Triết",
          "item": `${protocol}://${host}/blog`
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": post.title,
          "item": canonicalUrl
        }
      ]
    };

    const schemasHtml = `
      <script type="application/ld+json">
        ${JSON.stringify(articleSchema, null, 2)}
      </script>
      <script type="application/ld+json">
        ${JSON.stringify(breadcrumbSchema, null, 2)}
      </script>
      ${faqSchema ? `<script type="application/ld+json">${JSON.stringify(faqSchema, null, 2)}</script>` : ''}
    `;

    // Lấy danh sách 3 bài viết liên quan
    let relatedHtml = '';
    try {
      const allPosts = dbService.getAllBlogPosts({ status: 'PUBLISHED', limit: 100 });
      const related = allPosts
        .filter(p => p.id !== post.id && p.slug !== post.slug)
        .sort((a, b) => {
          const aMatch = a.category === post.category ? 1 : 0;
          const bMatch = b.category === post.category ? 1 : 0;
          return bMatch - aMatch;
        })
        .slice(0, 3);

      if (related.length > 0) {
        relatedHtml = `
        <section class="mt-14 pt-8 border-t border-stone-200 dark:border-emerald-900/60">
          <div class="flex items-center justify-between mb-6">
            <h3 class="font-heading font-bold text-xl text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <i data-lucide="compass" class="w-5 h-5 text-amber-600 dark:text-amber-400"></i>
              Chiêm Nghiệm Tiếp Theo Cùng Chủ Đề
            </h3>
            <a href="/blog" class="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1">
              Tất cả bài viết &rarr;
            </a>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            ${related.map(r => {
              const relCover = formatCoverUrl(r.cover_image);
              const relImgPos = relCover.includes('/assets/philosophers/') ? 'object-cover object-top' : 'object-cover';
              return `
              <article class="group bg-white dark:bg-emerald-950/40 rounded-xl border border-stone-200 dark:border-emerald-800/60 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col">
                <a href="/blog/${escapeHtml(r.slug)}" class="block aspect-video overflow-hidden relative">
                  <img src="${escapeHtml(relCover)}" alt="${escapeHtml(r.title)}" class="w-full h-full ${relImgPos} group-hover:scale-105 transition-transform duration-300" loading="lazy" onerror="this.src='/assets/blog/blog-default.jpg';">
                  <span class="absolute top-2 left-2 px-2 py-0.5 text-[10px] font-semibold bg-emerald-950/80 backdrop-blur-md text-amber-300 rounded-full border border-amber-500/30">
                    ${escapeHtml(r.category || 'Triết học')}
                  </span>
                </a>
                <div class="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h4 class="font-heading font-bold text-sm text-stone-900 dark:text-stone-100 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors line-clamp-2 mb-2">
                      <a href="/blog/${escapeHtml(r.slug)}">${escapeHtml(r.title)}</a>
                    </h4>
                    <p class="font-reading text-xs text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed">
                      ${escapeHtml(r.summary || '')}
                    </p>
                  </div>
                  <div class="pt-3 mt-3 border-t border-stone-100 dark:border-emerald-900/60 flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400">
                    <span>${r.reading_time || 5} phút đọc</span>
                    <a href="/blog/${escapeHtml(r.slug)}" class="font-bold text-amber-600 dark:text-amber-400 flex items-center gap-0.5">
                      Đọc tiếp &rarr;
                    </a>
                  </div>
                </div>
              </article>
            `;
            }).join('')}
          </div>
        </section>
        `;
      }
    } catch(e) {
      console.warn('Lỗi tạo related posts:', e.message);
    }

    // Đọc template blog-detail.html
    const templatePath = path.join(viewsDir, 'blog-detail.html');
    let html = fs.readFileSync(templatePath, 'utf8');

    // Thay thế các biến động vào template
    const dateFormatted = new Date(post.created_at).toLocaleDateString('vi-VN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    const socratesCtaUrl = `/?chat=socrates&book=${socratesBookId}&prompt=${encodeURIComponent(socratesPrompt)}`;

    html = html
      .replace(/{{PAGE_TITLE}}/g, escapeHtml(formatBrandTitle(post.meta_title || post.title)))
      .replace(/{{META_DESCRIPTION}}/g, escapeHtml(post.meta_desc || post.summary || ''))
      .replace(/{{CANONICAL_URL}}/g, canonicalUrl)
      .replace(/{{COVER_IMAGE}}/g, escapeHtml(coverImage))
      .replace(/{{POST_TITLE}}/g, escapeHtml(post.title))
      .replace(/{{POST_SUMMARY}}/g, escapeHtml(post.summary || ''))
      .replace(/{{POST_AUTHOR}}/g, escapeHtml(post.author || 'Sophia Codex'))
      .replace(/{{POST_DATE_ISO}}/g, publishDateIso)
      .replace(/{{POST_DATE}}/g, dateFormatted)
      .replace(/{{POST_READING_TIME}}/g, String(post.reading_time || 5))
      .replace(/{{POST_CATEGORY}}/g, escapeHtml(post.category || 'Triết học'))
      .replace(/{{POST_VIEWS}}/g, String(post.views || 0))
      .replace(/{{SOCRATES_CTA_URL}}/g, socratesCtaUrl)
      .replace(/{{CURRENT_BOOK_ID}}/g, socratesBookId)
      .replace('<!-- STRUCTURED_DATA_SCHEMA -->', schemasHtml)
      .replace('<!-- POST_CONTENT_HTML -->', contentHtml)
      .replace('<!-- FAQ_SECTION_HTML -->', faqHtml)
      .replace('<!-- RELATED_POSTS_SECTION_HTML -->', relatedHtml);

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) {
    console.error('Lỗi khi render bài viết blog:', err);
    res.status(500).send('Lỗi máy chủ khi tải nội dung bài viết');
  }
});

module.exports = router;