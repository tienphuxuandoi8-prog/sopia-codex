/**
 * SOPHIA-WRITER v2.2 & SOPHIA-SEO v2.6:
 * Nâng cấp kỹ thuật & chiều sâu AEO/GEO cho 5 bài blog đợt cũ (SC-04 -> SC-08):
 *   1. Xóa hoàn toàn "## Mục Lục Bài Viết" viết cứng và chuẩn hóa toàn bộ đề mục chính sang ## (H2)
 *      (nâng #### -> ###) để kích hoạt Dynamic TOC (#article-toc-box) trên SC-05, SC-06, SC-07, SC-08.
 *   2. Sửa meta_title (48-58 ký tự, loại bỏ hậu tố "— Sophia Codex" bị lặp) & meta_desc (140-155 ký tự).
 *   3. Nâng cấp SC-04 (/blog/nghe-thuat-khac-ky-trong-doi-song-so) chuẩn AEO Direct Answer Box 45 từ
 *      và 4 giao thức thực hành số bám sát nguyên tác (Suy Tưởng II.1, Enchiridion §1 & §5, VI.6, De Ira III.36).
 *   4. Vá lỗi ký tự vỡ "[BBàn Về Tự Do" trên SC-08 và tăng Inbound Links tự nhiên về 2 Pillar Hub SC-09 & SC-12.
 */

const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const dbPath = path.join(__dirname, '..', 'data', 'sophia.db');
const db = new DatabaseSync(dbPath);
const nowIso = new Date().toISOString();

// 1. Nâng cấp toàn diện SC-04 (chưa có AEO Direct Answer Box, meta_title ngắn, bản cũ 2026-11-23)
const sc04 = {
  slug: 'nghe-thuat-khac-ky-trong-doi-song-so',
  title: 'Nghệ Thuật Khắc Kỷ Trong Đời Sống Số: Giữ Tâm Tĩnh Giữa Biển Thông Tin',
  meta_title: 'Nghệ Thuật Khắc Kỷ Trong Đời Sống Số: 4 Giao Thức',
  meta_desc: 'Ứng dụng triết học Khắc kỷ trong đời sống số qua 4 giao thức bám nguyên tác Marcus Aurelius, Epictetus và Seneca giúp thoát FOMO và giữ tâm tĩnh tại.',
  summary: 'Triết học Khắc kỷ trong đời sống số không phải sự vô cảm mà là 4 giao thức làm chủ lý tính trước thông báo, mạng xã hội, FOMO và bình luận khiêu khích — neo thẳng vào nguyên tác Suy Tưởng, Enchiridion và Seneca.',
  reading_time: 9,
  faq_json: JSON.stringify([
    {
      q: 'Vì sao triết học Khắc kỷ hơn 2.000 năm trước lại đặc biệt hữu ích trong kỷ nguyên số?',
      a: 'Nền kinh tế sự chú ý ngày nay liên tục khuấy động ham muốn so sánh (FOMO), phẫn nộ tức thời và cảm giác thiếu thốn. Triết học Khắc kỷ cung cấp bộ lọc lý tính giúp con người thu hồi quyền tự chủ trước thuật toán, tách rời thông báo ngoại cảnh khỏi sự bình an nội tâm.'
    },
    {
      q: 'Làm sao thực hành Nhị phân quyền kiểm soát khi dùng mạng xã hội hằng ngày?',
      a: 'Theo Epictetus (Enchiridion §1), lượt thích, thuật toán hiển thị và bình luận của đám đông nằm ngoài tầm kiểm soát của bạn; điều duy nhất bạn làm chủ là thời lượng mở ứng dụng, tiêu chuẩn chọn lọc thông tin và thái độ phản hồi tỉnh táo.'
    },
    {
      q: 'Nghi thức tự xét mình buổi tối kiểu Seneca (De Ira III.36) thực hiện thế nào?',
      a: 'Trước khi tắt đèn đi ngủ, Seneca dành 10 phút rà soát cả ngày qua 3 câu hỏi không phán xét khắc nghiệt: Hôm nay mình đã sửa được thói xấu nào? Mình đã cưỡng lại cơn nóng giận hay xao nhãng nào? Ngày mai mình sẽ tốt hơn ở điểm nào?'
    },
    {
      q: 'Sống Khắc kỷ trên mạng xã hội có khiến ta trở nên lạnh lùng, tách biệt cộng đồng không?',
      a: 'Hoàn toàn không. Marcus Aurelius khẳng định con người sinh ra để hợp tác và nâng đỡ lẫn nhau (Suy Tưởng II.1). Khắc kỷ chỉ giúp bạn loại bỏ phản ứng bốc đồng và thù hận trên mạng để giữ lại lòng nhân ái sáng suốt.'
    }
  ]),
  content: `> **✦ Điểm cốt lõi (Key Takeaways):**
> 1. **Kinh tế sự chú ý** khai thác phản xạ cảm xúc tức thời; **Khắc kỷ trong đời sống số** là kỷ luật tạo khoảng dừng giữa kích thích màn hình và phán đoán của lý tính.
> 2. **4 điểm chạm số trong ngày** (mở máy sáng, lướt bảng tin, gặp bình luận khiêu khích, tắt máy tối) đều có giao thức đối ứng trực tiếp từ nguyên tác *Suy Tưởng*, *Enchiridion* và *De Ira*.
> 3. **Mục tiêu cuối cùng** không phải sống vô cảm hay cắt đứt công nghệ, mà dùng công nghệ với tư cách người làm chủ thay vì kẻ bị dẫn dắt.

**Định nghĩa nhanh (AEO):** **Nghệ thuật Khắc kỷ trong đời sống số** là phương pháp ứng dụng triết học *Stoicism* (Marcus Aurelius, Epictetus, Seneca) để bảo vệ sự chú ý và bình an nội tâm trước thuật toán mạng xã hội, thông báo liên tục và áp lực FOMO thông qua kỷ luật phán đoán và nhị phân quyền kiểm soát.

## 1. Bản Đồ 4 Điểm Chạm Số Trong Ngày Và Điểm Tựa Nguyên Tác

Mỗi ngày, phần lớn sự xáo trộn tinh thần của con người hiện đại không đến từ những biến cố lớn lao mà rò rỉ qua bốn khoảnh khắc quen thuộc trên màn hình. Nếu bạn đã nắm bức tranh tổng thể về [Chủ nghĩa Khắc kỷ](/blog/chu-nghia-khac-ky-la-gi-toan-tap), bước tiếp theo là biến những nguyên lý ấy thành bốn giao thức cụ thể neo thẳng vào các văn bản gốc kinh điển của [Marcus Aurelius](/triet-gia/marcus-aurelius), Epictetus và Seneca:

| Điểm chạm số trong ngày | Bẫy tâm lý phổ biến | Giao thức Khắc kỷ đối ứng | Nguyên tác tham chiếu |
| :--- | :--- | :--- | :--- |
| **1. Mở điện thoại buổi sáng** | Quá tải tin tức tiêu cực, mất chủ động ngày mới | Dự liệu nghịch cảnh (*Premeditatio Malorum*) | *Suy Tưởng*, Quyển II.1 |
| **2. Lướt bảng tin (Newsfeed)** | So sánh bản thân (FOMO), tin tiêu đề giật gân | Kỷ luật chấp thuận (*Assent*) & Nhị phân kiểm soát | *Enchiridion*, §1 & §5 |
| **3. Gặp bình luận khiêu khích** | Phản ứng nóng nảy, sa vào tranh cãi vô bổ | Khoảng đệm lý tính & không trở thành kẻ giống họ | *Suy Tưởng*, Quyển VI.6 |
| **4. Tắt máy buổi tối** | Mất ngủ vì nghĩ ngợi, kiệt sức vì màn hình xanh | Tự rà soát cuối ngày 10 phút (*Evening Review*) | Seneca, *De Ira* III.36 |

## 2. Giao Thức 1 & 2: Mở Máy Buổi Sáng Và Thanh Lọc Bảng Tin

Trong những dòng mở đầu Quyển II của kiệt tác [nguyên tác Suy Tưởng](/kinh-dien/suy-tuong) (II.1), Hoàng đế Marcus Aurelius tự nhắc nhở mình ngay khi thức dậy: *"Sáng sớm hãy tự nhủ: hôm nay ta sẽ gặp những kẻ tọc mạch, vô ơn, ngạo mạn, dối trá, đố kỵ và ích kỷ."* Đây không phải thái độ bi quan, mà là bài tập **Dự liệu nghịch cảnh (*Premeditatio Malorum*)** để tâm trí không bị bất ngờ trước sự ồn ào của thế giới.

### Câu Hỏi 5 Giây Trước Khi Tin Một Tiêu Đề Giật Gân

Khi bước vào dòng chảy mạng xã hội, hãy áp dụng kỷ luật *Chấp thuận ấn tượng* từ Epictetus (*Enchiridion* §1 và §5): *"Con người không bị khuấy động bởi bản thân sự việc, mà bởi quan niệm của họ về sự việc ấy."* Một tiêu đề gây phẫn nộ hay một bức ảnh khoe thành tích chỉ là **ấn tượng thô (*phantasia*)**. Trước khi nhấn thích, chia sẻ hoặc cảm thấy tự ti, hãy dừng đúng 5 giây để tự hỏi: *"Đây là sự thật đã kiểm chứng hay chỉ là góc nhìn được thuật toán phóng đại nhằm câu tương tác?"*

### Đặt Ranh Giới Ấn Tượng Để Hóa Giải FOMO

Nỗi sợ bỏ lỡ (*FOMO*) bắt nguồn từ việc ta đặt giá trị bản thân vào miền nằm ngoài tầm kiểm soát — lượt xem, xu hướng nhất thời và nhịp sống của người khác. Bằng cách tắt toàn bộ thông báo không khẩn cấp và quy định khung giờ kiểm tra tin nhắn cố định, bạn thu hồi lại không gian im lặng để nuôi dưỡng sự tập trung sâu. Nếu tâm trí vẫn dễ trượt vào vòng xoáy lo âu kéo dài, hãy kết hợp thêm [phương pháp trị overthinking](/blog/khac-ky-tri-chung-overthinking-phao-dai-noi-tam-marcus-aurelius) để dựng vững Pháo đài nội tâm.

## 3. Giao Thức 3: Phản Hồi Chậm Khi Gặp Bình Luận Khiêu Khích

Không gian ẩn danh trên mạng khiến những lời mỉa mai và công kích xuất hiện dễ dàng hơn bao giờ hết. Phản xạ tự nhiên của bản ngã là lập tức phản pháo để chứng minh mình đúng. Thế nhưng trong *Suy Tưởng* (Quyển VI.6), Marcus Aurelius để lại một nguyên tắc ngắn gọn mà sắc bén: *"Cách trả thù tốt nhất là đừng trở nên giống kẻ đã làm hại ta."*

Mỗi khi đối diện một tin nhắn gay gắt hay bình luận ác ý, hãy áp dụng **quy tắc trì hoãn phản hồi**:
1. **Không trả lời ngay trong 10 phút đầu:** Ghi nhận nhịp tim và cơn bốc đồng như một hiện tượng sinh học tạm thời, không đồng hóa nó với lý trí của bạn.
2. **Tách thông tin hữu ích khỏi thái độ thô lỗ:** Nếu lời góp ý có một phần sự thật, tiếp thu phần sự thật và bỏ qua sự cay nghiệt. Nếu chỉ là công kích vô căn cứ, im lặng là cách bảo toàn năng lượng hiệu quả nhất.
3. **Giữ lòng nhân ái sáng suốt:** Bảo vệ sự tĩnh tại không có nghĩa là khinh miệt đám đông; cốt lõi vẫn là tinh thần [tình yêu tha nhân Khắc kỷ](/blog/marcus-aurelius-nghe-thuat-yeu-thuong-tha-nhan-tinh-yeu-khac-ky) — hiểu rằng người gieo tổn thương thường chính là người đang bất ổn nhất.

## 4. Giao Thức 4: Tự Rà Soát Cuối Ngày Kiểu Seneca Trong 10 Phút

Triết gia Khắc kỷ La Mã Seneca mô tả trong tác phẩm *Bàn Về Cơn Giận* (*De Ira*, Quyển III.36) thói quen quý giá nhất trước khi đi ngủ: khi ánh đèn đã tắt và không gian lắng xuống, ông xem xét lại toàn bộ lời nói và hành động trong ngày như một người bạn công minh đang tự soi gương.

Thay vì ôm điện thoại lướt video đến nửa đêm, hãy đặt máy ở chế độ nghỉ trước giờ ngủ 30 phút và viết ngắn gọn 3 câu vào sổ tay:
- **Hôm nay mình đã giữ được sự tỉnh táo trước cám dỗ hay nhiễu loạn số nào?**
- **Khoảnh khắc nào mình để thuật toán hoặc cơn nóng giận kéo đi xa khỏi giá trị cốt lõi?**
- **Ngày mai mình sẽ điều chỉnh một thói quen nhỏ nào để sống kỷ luật và thanh thản hơn?**

Nhịp điệu biết buông bỏ nhiễu động và giữ trọn sự tĩnh lặng nội tâm này cũng gặp gỡ sâu sắc với [triết lý Vô vi](/blog/dao-duc-kinh-triet-ly-vo-vi-nghe-thuat-song-thuan-tu-nhien) của Lão Tử ở phương Đông — cả hai đều dạy con người ngừng chống chọi vô ích với sóng dữ bên ngoài để tìm thấy trọng tâm vững vàng từ bên trong.

## 5. Khắc Kỷ Là Nghệ Thuật Làm Chủ Công Nghệ Thay Vì Bị Dẫn Dắt

Triết học Khắc kỷ chưa bao giờ kêu gọi con người quay lưng với thế giới hay sống khắc nghiệt với chính mình. Giữa kỷ nguyên số bùng nổ thông tin, sức mạnh thực sự không nằm ở tốc độ tiếp nhận tin tức nhanh nhất, mà ở năng lực giữ cho tâm trí trong sáng, tự do lựa chọn điều xứng đáng với sự chú ý của mình.

---

> **🔖 Trích Dẫn Học Thuật (Academic Citation):**  
> Sophia Codex. (2026). *"Nghệ Thuật Khắc Kỷ Trong Đời Sống Số: Giữ Tâm Tĩnh Giữa Biển Thông Tin"*. Thư Viện Triết Học Sophia Codex. Truy xuất từ: https://www.vusitien.click/blog/nghe-thuat-khac-ky-trong-doi-song-so`
};

const updateFullStmt = db.prepare(`
  UPDATE blog_posts
  SET title = ?, meta_title = ?, meta_desc = ?, summary = ?, content = ?, reading_time = ?, faq_json = ?, updated_at = ?
  WHERE slug = ?
`);

const r4 = updateFullStmt.run(
  sc04.title,
  sc04.meta_title,
  sc04.meta_desc,
  sc04.summary,
  sc04.content,
  sc04.reading_time,
  sc04.faq_json,
  nowIso,
  sc04.slug
);
console.log(`[SC-04] Updated ${sc04.slug}: changes=${r4.changes}`);

// 2. Nâng cấp chuẩn H2 Dynamic TOC, Meta Title/Desc sạch & Inbound Links tới Pillar SC-09, SC-12 cho SC-05..SC-08
function normalizeHeadingsAndToc(rawContent) {
  let content = rawContent;

  // Xóa khối "## Mục Lục Bài Viết" tĩnh cùng danh sách bullet liên kết #anchor bên dưới (và dấu --- ngay sau nếu có)
  content = content.replace(
    /\n*##\s*Mục Lục Bài Viết[\s\S]*?(?=\n---\n|\n###\s)/i,
    '\n'
  );

  // Nâng cấp heading trong thân bài: ### -> ## và #### -> ### (chỉ ở đầu dòng)
  content = content
    .split('\n')
    .map((line) => {
      if (/^####\s+/.test(line)) return line.replace(/^####\s+/, '### ');
      if (/^###\s+/.test(line)) return line.replace(/^###\s+/, '## ');
      return line;
    })
    .join('\n');

  // Chuẩn hóa nhãn AEO Direct Answer đồng bộ với test & quy chuẩn sophia-writer v2.2
  content = content.replace(
    /\*\*Định nghĩa AEO \(Featured Snippet\):\*\*/gi,
    '**Định nghĩa nhanh (AEO):**'
  );

  // Dọn khoảng trắng thừa
  content = content.replace(/\n{3,}/g, '\n\n').trim();
  return content;
}

const surgicalTargets = [
  {
    slug: 'khac-ky-tri-chung-overthinking-phao-dai-noi-tam-marcus-aurelius',
    meta_title: 'Khắc Kỷ Trị Overthinking: 5 Bước Pháo Đài Nội Tâm',
    meta_desc: 'Ứng dụng triết học Khắc kỷ của Marcus Aurelius trong Suy Tưởng để chấm dứt overthinking, làm chủ tâm trí và xây dựng pháo đài nội tâm kiên cố.',
    pillarAdditions: [
      {
        url: '/blog/chu-nghia-khac-ky-la-gi-toan-tap',
        sentence: '\n\nĐể nắm trọn nền tảng 4 đức hạnh và lịch sử trường phái đứng sau phương pháp này, bạn có thể đọc bài tổng hợp [Chủ nghĩa Khắc kỷ](/blog/chu-nghia-khac-ky-la-gi-toan-tap) trên Sophia Codex.'
      },
      {
        url: '/blog/sach-triet-hoc-kinh-dien-nen-doc',
        sentence: ' Ngoài ra, danh mục [sách triết học kinh điển](/blog/sach-triet-hoc-kinh-dien-nen-doc) sẽ giúp bạn chọn thêm tác phẩm gốc phù hợp để mở rộng chiều sâu tư duy.'
      }
    ],
    citationTitle: 'Khắc Kỷ Trị Chứng Overthinking: 5 Bước Thiết Lập Pháo Đài Nội Tâm Theo Marcus Aurelius'
  },
  {
    slug: 'triet-ly-vo-vi-quan-tri-nang-luong-ca-nhan-nghe-thuat-buong-bo',
    meta_title: 'Triết Lý Vô Vi & Quản Trị Năng Lượng: Nghệ Thuật Buông Bỏ',
    meta_desc: 'Ứng dụng triết lý Vô vi trong Đạo Đức Kinh của Lão Tử để quản trị năng lượng cá nhân, chấm dứt kiệt sức vì gồng ép và đạt hiệu suất thuận tự nhiên.',
    pillarAdditions: [
      {
        url: '/blog/sach-triet-hoc-kinh-dien-nen-doc',
        sentence: '\n\nNếu muốn đặt tư tưởng Đạo gia cạnh các kiệt tác phương Tây để xây dựng lộ trình đọc bền vững, hãy tham khảo danh mục [sách triết học kinh điển](/blog/sach-triet-hoc-kinh-dien-nen-doc).'
      }
    ],
    citationTitle: 'Triết Lý Vô Vi Trong Quản Trị Năng Lượng Cá Nhân: Nghệ Thuật Buông Bỏ Gồng Ép Giữa Thời Đại Quá Tải'
  },
  {
    slug: 'marcus-aurelius-nghe-thuat-yeu-thuong-tha-nhan-tinh-yeu-khac-ky',
    meta_title: 'Marcus Aurelius & Tình Yêu Khắc Kỷ: Không Hề Vô Cảm',
    meta_desc: 'Giải ảo hiểu lầm Khắc kỷ là vô cảm qua tư tưởng Marcus Aurelius trong Suy Tưởng: phân biệt Apatheia, Sympatheia và nghệ thuật yêu thương tha nhân.',
    pillarAdditions: [
      {
        url: '/blog/chu-nghia-khac-ky-la-gi-toan-tap',
        sentence: '\n\nĐể hệ thống hóa đầy đủ 4 đức hạnh và cách thực hành mỗi ngày, bạn nên đọc thêm bài trụ cột [Chủ nghĩa Khắc kỷ](/blog/chu-nghia-khac-ky-la-gi-toan-tap).'
      }
    ],
    citationTitle: 'Marcus Aurelius Và Nghệ Thuật Yêu Thương Tha Nhân: Vì Sao Chủ Nghĩa Khắc Kỷ Không Hề Vô Cảm?'
  },
  {
    slug: 'nguyen-ly-gay-hai-john-stuart-mill-ranh-gioi-tu-do-ca-nhan',
    meta_title: 'Nguyên Lý Gây Hại John Stuart Mill & Ranh Giới Tự Do',
    meta_desc: 'Nguyên lý gây hại (Harm Principle) của John Stuart Mill trong Bàn Về Tự Do là gì? Ranh giới tự do cá nhân, tự do ngôn luận và phép thử thời đại mạng.',
    pillarAdditions: [
      {
        url: '/blog/sach-triet-hoc-kinh-dien-nen-doc',
        sentence: '\n\n*Bàn Về Tự Do* là một trong năm trụ cột được tuyển chọn trong cẩm nang [sách triết học kinh điển](/blog/sach-triet-hoc-kinh-dien-nen-doc), đồng thời bổ trợ thú vị cho tinh thần tự chủ nội tâm của [Chủ nghĩa Khắc kỷ](/blog/chu-nghia-khac-ky-la-gi-toan-tap).'
      }
    ],
    citationTitle: 'Nguyên Lý Gây Hại Của John Stuart Mill: Ranh Giới Tự Do Cá Nhân Trong Kỷ Nguyên Mạng'
  }
];

const getStmt = db.prepare('SELECT id, slug, content FROM blog_posts WHERE slug = ?');
const patchStmt = db.prepare(`
  UPDATE blog_posts
  SET meta_title = ?, meta_desc = ?, content = ?, updated_at = ?
  WHERE slug = ?
`);

for (const item of surgicalTargets) {
  const row = getStmt.get(item.slug);
  if (!row) {
    console.warn(`[WARN] Not found: ${item.slug}`);
    continue;
  }

  let content = normalizeHeadingsAndToc(row.content);

  // Vá lỗi chính tả vỡ ngoặc "[BBàn Về Tự Do" trên SC-08
  content = content.replace(/\[BBàn Về Tự Do/g, 'Bàn Về Tự Do');

  // Bổ sung Pillar Inbound Links tự nhiên nếu chưa có trong bài
  for (const add of item.pillarAdditions) {
    if (!content.includes(add.url)) {
      content += add.sentence;
    }
  }

  // Đảm bảo có Khối Trích Dẫn Học Thuật chuẩn ở cuối bài nếu chưa có
  if (!content.includes('Trích Dẫn Học Thuật (Academic Citation)')) {
    content += `\n\n---\n\n> **🔖 Trích Dẫn Học Thuật (Academic Citation):**  \n> Sophia Codex. (2026). *"${item.citationTitle}"*. Thư Viện Triết Học Sophia Codex. Truy xuất từ: https://www.vusitien.click/blog/${item.slug}`;
  }

  const res = patchStmt.run(item.meta_title, item.meta_desc, content, nowIso, item.slug);
  const h2Count = (content.match(/^##\s+/gm) || []).length;
  const hardToc = /^##\s*Mục Lục/im.test(content);
  console.log(`[UPGRADED] ${item.slug} -> changes=${res.changes} | H2=${h2Count} | hardTOC=${hardToc}`);
}

// Checkpoint SQLite WAL
try {
  db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  console.log('✓ SQLite WAL Checkpoint completed.');
} catch (e) {
  console.warn('WAL checkpoint note:', e.message);
}
db.close();
