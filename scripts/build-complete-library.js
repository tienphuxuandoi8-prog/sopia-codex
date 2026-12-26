/**
 * SOPHIA CODEX - MASTER LIBRARY BUILDER
 * Tổng hợp toàn bộ 100% nội dung sách kinh điển (124 chương)
 * và phân phối tới toàn bộ hệ thống: Web Frontend (Offline & Online), API và Database SQLite.
 */

const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const { DAO_DUC_KINH_CHAPTERS } = require('./data-dao-duc-kinh');
const { SUY_TUONG_CHAPTERS } = require('./data-suy-tuong');
const { CONG_HOA_CHAPTERS } = require('./data-cong-hoa');
const { ZARATHUSTRA_CHAPTERS } = require('./data-zarathustra');
const { BAN_VE_TU_DO_CHAPTERS } = require('./data-ban-ve-tu-do');

console.log('🏛️ Bắt đầu tổng hợp Thư viện Triết học Sophia Codex...');
console.log(`- Đạo Đức Kinh: ${DAO_DUC_KINH_CHAPTERS.length} chương`);
console.log(`- Suy Tưởng: ${SUY_TUONG_CHAPTERS.length} quyển`);
console.log(`- Cộng Hòa: ${CONG_HOA_CHAPTERS.length} quyển`);
console.log(`- Zarathustra: ${ZARATHUSTRA_CHAPTERS.length} chương`);
console.log(`- Bàn Về Tự Do: ${BAN_VE_TU_DO_CHAPTERS.length} chương`);

const totalChapters = DAO_DUC_KINH_CHAPTERS.length + SUY_TUONG_CHAPTERS.length + CONG_HOA_CHAPTERS.length + ZARATHUSTRA_CHAPTERS.length + BAN_VE_TU_DO_CHAPTERS.length;
console.log(`👉 TỔNG CỘNG: ${totalChapters} CHƯƠNG TOÀN VĂN!`);

// 1. Ghi các file chuyên biệt trong js/books-data/ và prisma/seed-data/
const booksDataDir = path.join(__dirname, '..', 'js', 'books-data');
const prismaSeedDir = path.join(__dirname, '..', 'prisma', 'seed-data');

if (!fs.existsSync(booksDataDir)) fs.mkdirSync(booksDataDir, { recursive: true });
if (!fs.existsSync(prismaSeedDir)) fs.mkdirSync(prismaSeedDir, { recursive: true });

function writeBookModule(fileName, varName, chapters) {
  const content = `/**
 * SOPHIA CODEX - TOÀN VĂN KINH ĐIỂN
 * ${fileName} - Đầy đủ ${chapters.length} chương mục chuẩn xác 100%
 */

if (typeof window !== 'undefined') {
  window.${varName} = ${JSON.stringify(chapters, null, 2)};
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ${JSON.stringify(chapters, null, 2)};
}
`;
  fs.writeFileSync(path.join(booksDataDir, fileName), content, 'utf8');
  fs.writeFileSync(path.join(prismaSeedDir, fileName), content, 'utf8');
  console.log(`  ✓ Đã cập nhật ${fileName} (${chapters.length} chương) vào js/books-data và prisma/seed-data`);
}

writeBookModule('dao-duc-kinh.js', 'DAO_DUC_KINH_FULL_CHAPTERS', DAO_DUC_KINH_CHAPTERS);
writeBookModule('suy-tuong.js', 'SUY_TUONG_FULL_CHAPTERS', SUY_TUONG_CHAPTERS);
writeBookModule('cong-hoa.js', 'CONG_HOA_FULL_CHAPTERS', CONG_HOA_CHAPTERS);
writeBookModule('zarathustra.js', 'ZARATHUSTRA_FULL_CHAPTERS', ZARATHUSTRA_CHAPTERS);
writeBookModule('ban-ve-tu-do.js', 'BAN_VE_TU_DO_FULL_CHAPTERS', BAN_VE_TU_DO_CHAPTERS);

// 2. Tạo đối tượng PHILOSOPHY_DATA đầy đủ cho js/pages/data.js và js/data.js
const PHILOSOPHY_DATA = {
  stats: {
    totalBooks: 5,
    totalChapters: totalChapters,
    totalAudioHours: "24.0 giờ",
    readersCount: "88,500+"
  },

  categories: [
    { id: "all", name: "Tất cả trường phái", icon: "book-open", count: 5 },
    { id: "stoicism", name: "Chủ nghĩa Khắc Kỷ", icon: "shield", count: 1 },
    { id: "eastern", name: "Triết học Phương Đông", icon: "sun", count: 1 },
    { id: "existentialism", name: "Chủ nghĩa Hiện sinh", icon: "compass", count: 1 },
    { id: "classical", name: "Hy Lạp & La Mã Cổ Đại", icon: "landmark", count: 1 },
    { id: "enlightenment", name: "Thời kỳ Khai Sáng", icon: "feather", count: 1 }
  ],

  philosophers: [
    {
      id: "marcus-aurelius",
      name: "Marcus Aurelius",
      title: "Hoàng đế Triết gia La Mã",
      era: "121 – 180 SCN",
      school: "Chủ nghĩa Khắc Kỷ (Stoicism)",
      avatar: "/assets/philosophers/marcus-aurelius.jpg",
      fallbackAvatar: "/assets/philosophers/marcus-aurelius.jpg",
      quote: "Hạnh phúc cuộc đời bạn phụ thuộc vào chất lượng những suy nghĩ của bạn.",
      bio: "Vị hoàng đế cuối cùng trong thời kỳ 'Năm vị minh quân' của Đế quốc La Mã. Giữa sa trường và đại dịch Antonine, ông viết 'Suy Tưởng' như một tấm gương soi chiếu nội tâm.",
      bookId: "suy-tuong",
      color: "from-emerald-900 to-stone-900"
    },
    {
      id: "socrates",
      name: "Plato & Socrates",
      title: "Cội nguồn Triết học Phương Tây",
      era: "428 – 348 TCN",
      school: "Triết học Cổ điển Hy Lạp",
      avatar: "/assets/philosophers/socrates-plato.jpg",
      fallbackAvatar: "/assets/philosophers/socrates-plato.jpg",
      quote: "Một cuộc đời không có sự chất vấn và tự soi chiếu là một cuộc đời không đáng sống.",
      bio: "Học trò xuất sắc của Socrates và thầy của Aristotle. Ông sáng lập Viện Hàn lâm Athens - cơ sở giáo dục đại học đầu tiên của thế giới phương Tây.",
      bookId: "cong-hoa",
      color: "from-blue-950 to-slate-900"
    },
    {
      id: "lao-tzu",
      name: "Lão Tử",
      title: "Bậc thầy Đạo Gia",
      era: "Thế kỷ 6 TCN",
      school: "Triết học Phương Đông",
      avatar: "/assets/philosophers/lao-tzu.jpg",
      fallbackAvatar: "/assets/philosophers/lao-tzu.jpg",
      quote: "Biết người là thông minh, biết mình mới là bậc đại giác ngộ.",
      bio: "Triết gia huyền thoại của Trung Hoa cổ đại, người sáng lập trường phái Đạo gia với tư tưởng Vô vi (thuận theo quy luật tự nhiên, không cưỡng cầu tư lợi).",
      bookId: "dao-duc-kinh",
      color: "from-teal-950 to-stone-900"
    },
    {
      id: "nietzsche",
      name: "Friedrich Nietzsche",
      title: "Nhà tư tưởng Hiện sinh Đức",
      era: "1844 – 1900",
      school: "Chủ nghĩa Hiện sinh",
      avatar: "/assets/philosophers/nietzsche.jpg",
      fallbackAvatar: "/assets/philosophers/nietzsche.jpg",
      quote: "Kẻ nào có một lý do 'Tại sao' để sống, kẻ đó có thể chịu đựng hầu hết mọi 'Như thế nào'.",
      bio: "Nhà triết học văn hóa người Đức với những tư tưởng chấn động về cái chết của Thượng đế, Ý chí quyền lực và hình mẫu Con người siêu việt (Übermensch).",
      bookId: "zarathustra",
      color: "from-rose-950 to-neutral-900"
    },
    {
      id: "john-stuart-mill",
      name: "John Stuart Mill",
      title: "Nhà tư tưởng Tự do & Khai Sáng",
      era: "1806 – 1873",
      school: "Thời kỳ Khai Sáng",
      avatar: "/assets/philosophers/john-stuart-mill.jpg",
      fallbackAvatar: "/assets/philosophers/john-stuart-mill.jpg",
      quote: "Tự do tư tưởng và tự do tranh luận là điều kiện tiên quyết cho sự tiến bộ của toàn thể nhân loại.",
      bio: "Triết gia kinh tế học chính trị người Anh, người đặt nền móng vĩ đại bảo vệ quyền tự do cá nhân trước sự độc đoán của số đông xã hội.",
      bookId: "ban-ve-tu-do",
      color: "from-indigo-950 to-slate-900"
    }
  ],

  books: [
    {
      id: "dao-duc-kinh",
      title: "Đạo Đức Kinh (Tao Te Ching)",
      originalTitle: "道德經",
      author: "Lão Tử",
      authorRole: "Bậc thầy Đạo Gia Phương Đông",
      school: "Triết học Phương Đông",
      category: "eastern",
      readTime: "180 phút",
      audioDuration: "4 giờ 15 phút",
      year: "Thế kỷ 6 TCN",
      rating: 5.0,
      readersCount: "48,500+",
      featured: true,
      tagline: "Tuyệt tác triết học về Đạo tự nhiên, Vô vi và sự hài hòa tối thượng",
      coverImage: "/assets/covers/dao-duc-kinh.svg",
      fallbackCover: "/assets/covers/dao-duc-kinh.svg",
      bgmTheme: "Giai điệu Sáo Trúc & Chuông Thiền Ngũ Cung",
      studioAudioUrl: "",
      coverTheme: {
        bg: "linear-gradient(135deg, #0A2114 0%, #030D07 100%)",
        accent: "#48CAE4",
        textColor: "#FFFFFF",
        badge: "Kinh Điển Đông Phương • Đủ 81 Chương"
      },
      summary: "Với trọn bộ 81 chương chia làm Thượng Kinh (Đạo Kinh) và Hạ Kinh (Đức Kinh), Đạo Đức Kinh của Lão Tử cô đọng những quy luật vận hành kỳ diệu của vũ trụ và đời người. Triết lý 'Vô vi' (thuận theo tự nhiên, không cưỡng ép tư lợi) và hình tượng 'Nước' mang lại cho con người đương đại liều thuốc an định giữa cuộc sống xô bồ, đua chen danh lợi.",
      annotation: "Kiệt tác triết học cổ đại phương Đông đúc kết bản thể luận về Đạo và thực hành Đức vô vi, dĩ nhu thắng cương, thuận theo quy luật vận hành vĩnh hằng của trời đất.",
      historicalContext: "Tác phẩm xuất hiện vào thời Xuân Thu - Chiến Quốc (thế kỷ 6 TCN) tại Trung Hoa cổ đại khi các chư hầu tương tàn, nhân tâm tha hóa. Khi Lão Tử từ quan cưỡi trâu qua ải Hàm Cốc, quan lệnh Doãn Hỷ khẩn thiết xin ông để lại sách chỉ dẫn cho đời, từ đó 81 thiên Đạo Đức Kinh được ghi lại cho muôn đời sau.",
      coreThesis: "Vô vi nhi vô bất vi (Không làm điều gượng gạo vụ lợi thì việc gì cũng thành tựu trọn vẹn). Thượng thiện nhược thủy: Đỉnh cao của đạo đức và trí tuệ ví như nước, luôn khiêm nhường ở chỗ thấp, nuôi dưỡng vạn vật mà không tranh giành.",
      modernRelevance: "Giúp con người hiện đại giải tỏa áp lực cạnh tranh độc hại và kiệt sức (burnout), học nghệ thuật lãnh đạo thuận tự nhiên, giữ tâm an tĩnh trước mọi đảo điên danh lợi.",
      chapters: DAO_DUC_KINH_CHAPTERS
    },
    {
      id: "suy-tuong",
      title: "Suy Tưởng (Meditations)",
      originalTitle: "Τὰ εἰς ἑαυτόν",
      author: "Marcus Aurelius",
      authorRole: "Hoàng đế Triết gia La Mã",
      school: "Chủ nghĩa Khắc Kỷ (Stoicism)",
      category: "stoicism",
      readTime: "210 phút",
      audioDuration: "4 giờ 45 phút",
      year: "170 – 180 SCN",
      rating: 4.98,
      readersCount: "38,200+",
      featured: true,
      tagline: "Nhật ký tự rèn luyện nội tâm của vị Hoàng đế vĩ đại nhất thành Rome",
      coverImage: "/assets/covers/suy-tuong.svg",
      fallbackCover: "/assets/covers/suy-tuong.svg",
      bgmTheme: "Giai điệu Đàn Hạc Thư Phòng & Sa Trường",
      studioAudioUrl: "",
      coverTheme: {
        bg: "linear-gradient(135deg, #0F2318 0%, #06100B 100%)",
        accent: "#C59B4B",
        textColor: "#FFFFFF",
        badge: "Tuyệt Tác Khắc Kỷ • Đủ 12 Quyển"
      },
      summary: "Cuốn sách không được viết ra để xuất bản hay giảng dạy cho người khác, mà là những ghi chép chân thực nhất của Marcus Aurelius gửi gắm cho chính bản thân mình giữa sa trường Carnuntum và dịch bệnh Antonine hiểm nghèo. Tác phẩm dạy ta nghệ thuật làm chủ tâm trí, phân biệt những gì thuộc về quyền kiểm soát của ta và những gì nằm ngoài, từ đó đạt được sự an tĩnh nội tại tối thượng trước mọi giông bão cuộc đời.",
      annotation: "Nhật ký tu dưỡng tâm trí và bản lĩnh của vị Hoàng đế Khắc Kỷ vĩ đại nhất La Mã, chỉ dẫn cách xây dựng pháo đài nội tâm bất khả xâm phạm trước mọi nghịch cảnh.",
      historicalContext: "Được ghi chép trong khoảng 170 – 180 SCN khi Marcus Aurelius chỉ huy quân đội La Mã tại biên cương sông Danube (Carnuntum), giữa chiến tranh Marcomanni khốc liệt, sự phản bội của tướng lĩnh và đại dịch Antonine cướp đi sinh mạng hàng triệu người dân.",
      coreThesis: "Dichotomy of Control (Phân đôi quyền kiểm soát): Phân biệt rạch ròi giữa điều ta kiểm soát được (tư duy, đạo đức, phản ứng) và điều ta không kiểm soát được (ngoại cảnh, tiếng tăm, cái chết). Tinh thần Amor Fati (Yêu lấy số phận) và Memento Mori (Nhớ rằng ta sẽ chết).",
      modernRelevance: "Phương pháp trị liệu tâm lý kinh điển chống lo âu, kiểm soát cảm xúc, giúp nhà lãnh đạo và người trẻ giữ vững sự điềm tĩnh và chính trực tuyệt đối.",
      chapters: SUY_TUONG_CHAPTERS
    },
    {
      id: "cong-hoa",
      title: "Cộng Hòa (The Republic)",
      originalTitle: "Πολιτεία",
      author: "Plato",
      authorRole: "Triết gia Cổ điển Athens",
      school: "Triết học Cổ điển Hy Lạp",
      category: "classical",
      readTime: "270 phút",
      audioDuration: "6 giờ 30 phút",
      year: "375 TCN",
      rating: 4.94,
      readersCount: "44,600+",
      featured: true,
      tagline: "Khảo sát vĩ đại nhất về Công lý, Nhà nước lý tưởng và Chân lý tối thượng",
      coverImage: "/assets/covers/cong-hoa.svg",
      fallbackCover: "/assets/covers/cong-hoa.svg",
      bgmTheme: "Giai điệu Đàn Lia Hy Lạp Cổ",
      studioAudioUrl: "",
      coverTheme: {
        bg: "linear-gradient(135deg, #131E2E 0%, #080D14 100%)",
        accent: "#64B5F6",
        textColor: "#FFFFFF",
        badge: "Nền Tảng Văn Minh • Đủ 10 Quyển"
      },
      summary: "Tác phẩm đối thoại kinh điển của Plato dưới lời dẫn của Socrates. Cuốn sách khảo sát bản chất sâu xa của Công lý trong linh hồn con người và trong cấu trúc của một quốc gia lý tưởng. Đỉnh cao của tác phẩm là Dụ ngôn Hang Động — ẩn dụ bất hủ về hành trình giải phóng con người khỏi xiềng xích của định kiến và ảo ảnh để bước ra ánh sáng chân lý, cùng học thuyết Vua Triết gia (Philosopher King).",
      annotation: "Kiệt tác nền tảng của triết học phương Tây khảo sát bản chất của Công lý, mô hình nhà nước lý tưởng và sự giải phóng linh hồn con người qua Dụ ngôn Hang Động.",
      historicalContext: "Hoàn thành khoảng năm 375 TCN tại Athens sau bi kịch nền dân chủ thành bang kết án tử hình oan sai người thầy Socrates. Plato lập nên Viện Hàn lâm Athens và viết tác phẩm để tìm kiếm nền tảng đạo đức và công lý vĩnh cửu cho xã hội.",
      coreThesis: "Công lý là sự hài hòa giữa 3 phần linh hồn (Lý trí - Dũng khí - Dục vọng) và 3 giai tầng xã hội. Dụ ngôn Hang Động minh chứng con người bị giam trong bóng tối của định kiến giác quan và sứ mệnh giải phóng tư duy để vươn tới Ánh sáng Thiện.",
      modernRelevance: "Cung cấp năng lực tư duy phản biện sắc bén, nhận diện sự thao túng của truyền thông và thuật mị dân số đông, xây dựng đạo đức lãnh đạo có trách nhiệm.",
      chapters: CONG_HOA_CHAPTERS
    },
    {
      id: "zarathustra",
      title: "Zarathustra Đã Nói Như Thế",
      originalTitle: "Also sprach Zarathustra",
      author: "Friedrich Nietzsche",
      authorRole: "Triết gia Khai phá nước Đức",
      school: "Chủ nghĩa Hiện sinh & Ý chí Quyền lực",
      category: "existentialism",
      readTime: "200 phút",
      audioDuration: "4 giờ 45 phút",
      year: "1883 – 1885",
      rating: 4.91,
      readersCount: "31,200+",
      featured: false,
      tagline: "Bản hùng ca triết học về sự thức tỉnh, lòng can đảm và Siêu nhân (Übermensch)",
      coverImage: "/assets/covers/zarathustra.svg",
      fallbackCover: "/assets/covers/zarathustra.svg",
      bgmTheme: "Giai điệu Vĩ Cầm Trầm Mặc Đỉnh Núi Tuyết",
      studioAudioUrl: "",
      coverTheme: {
        bg: "linear-gradient(135deg, #2A1010 0%, #0E0505 100%)",
        accent: "#FF7B54",
        textColor: "#FFFFFF",
        badge: "Khai Phóng Hiện Sinh • 16 Bài Giảng"
      },
      summary: "Cuốn sách chấn động nhất của Friedrich Nietzsche theo chân nhà tiên tri Zarathustra từ đỉnh núi tuyết trở về với nhân gian sau mười năm ẩn dật. Tác phẩm thúc giục mỗi cá nhân vượt thoát khỏi thói mòn bầy đàn, dũng cảm đối diện với hư vô và tự tôi luyện chính mình thành hình mẫu Con Người Siêu Việt (Übermensch) với ngọn lửa Ý chí Quyền lực và tinh thần Amor Fati.",
      annotation: "Thi ca triết học hiện sinh kinh điển thúc giục con người đập tan tâm lý bầy đàn, vượt qua sự hư vô để tự kiến tạo giá trị sống và trở thành Con Người Siêu Việt.",
      historicalContext: "Sáng tác từ năm 1883 đến 1885 tại Thụy Sĩ và bờ biển Địa Trung Hải, giữa thời kỳ Nietzsche chịu đựng nỗi cô đơn tột cùng và những cơn đau đầu hành hạ nhưng trí lực và ngọn lửa sáng tạo bùng cháy rực rỡ nhất.",
      coreThesis: "Hình tượng Siêu Nhân (Übermensch) tự mình vượt lên giới hạn bản thân (Self-overcoming); Ý chí Quyền lực (Will to Power) như sức mạnh hoàn thiện chính mình; và Sự trở lại vĩnh cửu (Eternal Recurrence) như tiêu chuẩn tối hậu cho một cuộc đời đáng sống.",
      modernRelevance: "Đánh thức nội lực tiềm tàng, khuyến khích sự độc lập can trường, giúp độc giả vượt qua khủng hoảng hiện sinh và biến nghịch cảnh thành bệ phóng vươn lên tầm vóc cao hơn.",
      chapters: ZARATHUSTRA_CHAPTERS
    },
    {
      id: "ban-ve-tu-do",
      title: "Bàn Về Tự Do (On Liberty)",
      originalTitle: "On Liberty",
      author: "John Stuart Mill",
      authorRole: "Nhà tư tưởng Khai sáng Anh",
      school: "Thời kỳ Khai Sáng",
      category: "enlightenment",
      readTime: "150 phút",
      audioDuration: "3 giờ 45 phút",
      year: "1859",
      rating: 4.92,
      readersCount: "25,600+",
      featured: false,
      tagline: "Tuyên ngôn bất hủ bảo vệ quyền tự do tư tưởng và giới hạn quyền lực xã hội",
      coverImage: "/assets/covers/ban-ve-tu-do.svg",
      fallbackCover: "/assets/covers/ban-ve-tu-do.svg",
      bgmTheme: "Giai điệu Thính Phòng Cổ Điển Oxford",
      studioAudioUrl: "",
      coverTheme: {
        bg: "linear-gradient(135deg, #15222E 0%, #080E14 100%)",
        accent: "#E2B659",
        textColor: "#FFFFFF",
        badge: "Khai Minh Nhân Loại • Đủ 5 Chương"
      },
      summary: "Tác phẩm đặt ra nguyên lý tối thượng về quyền tự do cá nhân: Xã hội chỉ có quyền can thiệp vào tự do của một người nhằm mục đích duy nhất là tự vệ, ngăn chặn điều gây hại cho người khác (The Harm Principle). Tự do tư tưởng, tự do thảo luận và tranh biện là điều kiện tiên quyết cho sự tiến bộ và phẩm giá của nền văn minh nhân loại, cảnh giác trước Sự Độc tài của Số đông.",
      annotation: "Tuyên ngôn triết học chính trị bất hủ bảo vệ tự do ngôn luận, quyền tự quyết của cá nhân và cảnh báo về mối hiểm họa từ sự độc tài của số đông.",
      historicalContext: "Xuất bản năm 1859 tại nước Anh thời Victoria, cùng viết với người bạn đời Harriet Taylor Mill. Tác phẩm cảnh báo rằng khi xã hội dân chủ phát triển, áp lực định kiến bầy đàn của dư luận có thể trở thành thứ quyền lực bóp nghẹt tính sáng tạo của cá nhân.",
      coreThesis: "Nguyên lý Gây hại (Harm Principle): Xã hội chỉ được phép can thiệp vào tự do của một cá nhân nhằm mục đích duy nhất là ngăn ngừa hành vi gây hại cho người khác. Tự do tư tưởng và tranh luận mở là điều kiện sống còn để chân lý luôn sống động và phát triển.",
      modernRelevance: "Tấm khiên bảo vệ quyền tự do biểu đạt và sự đa dạng ý kiến trong thời đại mạng xã hội phân cực và văn hóa triệt hạ (cancel culture), thúc đẩy tinh thần khoan dung và tôn trọng cá nhân.",
      chapters: BAN_VE_TU_DO_CHAPTERS
    }
  ],

  dailyQuotes: [
    {
      quote: "Hạnh phúc của cuộc đời không phụ thuộc vào những gì xảy đến với bạn, mà vào cách bạn lựa chọn phản ứng với chúng.",
      author: "Epictetus",
      school: "Chủ nghĩa Khắc Kỷ",
      context: "Lời răn trong Sách Cẩm Nang Của Epictetus"
    },
    {
      quote: "Kẻ biết người là người thông minh, nhưng kẻ biết rõ chính mình mới là bậc đại giác ngộ.",
      author: "Lão Tử",
      school: "Triết học Phương Đông",
      context: "Đạo Đức Kinh • Chương 33"
    },
    {
      quote: "Một cuộc đời không có sự chất vấn và tự soi chiếu là một cuộc đời không đáng sống.",
      author: "Socrates",
      school: "Triết học Hy Lạp Cổ Đại",
      context: "Lời biện hộ của Socrates trước tòa án Athens"
    },
    {
      quote: "Kẻ nào có một lý do 'Tại sao' để sống, kẻ đó có thể chịu đựng hầu hết mọi 'Như thế nào'.",
      author: "Friedrich Nietzsche",
      school: "Chủ nghĩa Hiện sinh",
      context: "Hoàng hôn của những thần tượng"
    },
    {
      quote: "Tự do tư tưởng và tự do tranh luận là điều kiện tiên quyết cho sự tiến bộ của toàn thể nhân loại.",
      author: "John Stuart Mill",
      school: "Thời kỳ Khai Sáng",
      context: "Bàn Về Tự Do • Chương 2"
    }
  ]
};

// Tạo bản nhẹ (Metadata + Chương 1 preview + chaptersCount) cho frontend để giảm payload trang chủ từ ~395KB xuống ~25KB (CWV Mobile)
// Toàn văn 124 chương vẫn được lưu đầy đủ trong SQLite (API /api/v1/books/:id) và public/js/books-data/*.js để lazy-load theo nhu cầu
const LIGHTWEIGHT_PHILOSOPHY_DATA = {
  ...PHILOSOPHY_DATA,
  books: PHILOSOPHY_DATA.books.map(b => ({
    ...b,
    chaptersCount: Array.isArray(b.chapters) ? b.chapters.length : 0,
    chapters: Array.isArray(b.chapters) ? b.chapters.slice(0, 1) : []
  }))
};

const masterContentJs = `/**
 * SOPHIA CODEX - PHILOSOPHY DATABASE (LIGHTWEIGHT INITIAL PAYLOAD - CWV OPTIMIZED)
 * Sách triết học kinh điển toàn văn: ${totalChapters} chương mục được lazy-load theo nhu cầu qua API & /js/books-data/*.js
 */

const PHILOSOPHY_DATA = ${JSON.stringify(LIGHTWEIGHT_PHILOSOPHY_DATA)};

if (typeof window !== 'undefined') {
  window.PHILOSOPHY_DATA = PHILOSOPHY_DATA;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = PHILOSOPHY_DATA;
}
`;

fs.writeFileSync(path.join(__dirname, '..', 'js', 'pages', 'data.js'), masterContentJs, 'utf8');
fs.writeFileSync(path.join(__dirname, '..', 'js', 'data.js'), masterContentJs, 'utf8');
console.log(`  ✓ Đã cập nhật js/pages/data.js và js/data.js bản nhẹ CWV (${(Buffer.byteLength(masterContentJs, 'utf8') / 1024).toFixed(1)} KB, tổng ${totalChapters} chương)`);

// 3. Reseed cơ sở dữ liệu SQLite sophia.db
const dbPath = path.join(__dirname, '..', 'data', 'sophia.db');
if (fs.existsSync(dbPath)) {
  console.log('⚡ Đang đồng bộ cơ sở dữ liệu SQLite sophia.db...');
  const db = new DatabaseSync(dbPath);
  try { db.exec('ALTER TABLE books ADD COLUMN annotation TEXT;'); } catch(e) {}
  try { db.exec('ALTER TABLE books ADD COLUMN historical_context TEXT;'); } catch(e) {}
  try { db.exec('ALTER TABLE books ADD COLUMN core_thesis TEXT;'); } catch(e) {}
  try { db.exec('ALTER TABLE books ADD COLUMN modern_relevance TEXT;'); } catch(e) {}

  db.exec('PRAGMA foreign_keys = OFF;');
  db.exec('DELETE FROM chapters;');
  db.exec('DELETE FROM books;');
  db.exec('PRAGMA foreign_keys = ON;');

  const insertBook = db.prepare(`
    INSERT OR REPLACE INTO books (
      id, title, original_title, author, author_role, school, category_id,
      read_time, audio_duration, year, rating, readers_count, featured, tagline,
      cover_image, fallback_cover, bgm_theme, studio_audio_url, cover_theme_json,
      summary, annotation, historical_context, core_thesis, modern_relevance, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')
  `);

  const insertChapter = db.prepare(`
    INSERT OR REPLACE INTO chapters (
      id, book_id, chapter_index, chapter_number, title, subtitle, paragraphs_json, reading_time_minutes, audio_url, takeaways_json, is_published
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  for (const b of PHILOSOPHY_DATA.books) {
    insertBook.run(
      b.id,
      b.title,
      b.originalTitle || '',
      b.author,
      b.authorRole || '',
      b.school || '',
      b.category || '',
      b.readTime || '60 phút',
      b.audioDuration || '2 giờ',
      b.year || '',
      b.rating || 5.0,
      b.readersCount || '10,000+',
      b.featured ? 1 : 0,
      b.tagline || '',
      b.coverImage || '',
      b.fallbackCover || '',
      b.bgmTheme || '',
      b.studioAudioUrl || '',
      JSON.stringify(b.coverTheme || {}),
      b.summary || '',
      b.annotation || b.summary || '',
      b.historicalContext || '',
      b.coreThesis || '',
      b.modernRelevance || ''
    );

    b.chapters.forEach((c, idx) => {
      insertChapter.run(
        c.id,
        b.id,
        idx + 1,
        c.number || `Chương ${idx + 1}`,
        c.title,
        c.subtitle || '',
        JSON.stringify(c.paragraphs),
        5,
        c.audioUrl || '',
        JSON.stringify(c.takeaways || [])
      );
    });
  }

  // Đồng bộ bảng philosophers (ảnh local, bio, quote) vào SQLite
  const upsertPhil = db.prepare(`
    INSERT OR REPLACE INTO philosophers (id, name, title, era, school, avatar, fallback_avatar, quote, bio, book_id, color)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const p of PHILOSOPHY_DATA.philosophers) {
    upsertPhil.run(
      p.id,
      p.name,
      p.title || '',
      p.era || '',
      p.school || '',
      p.avatar || '',
      p.fallbackAvatar || '',
      p.quote || '',
      p.bio || '',
      p.bookId || '',
      p.color || ''
    );
  }
  console.log(`  ✓ Đã đồng bộ thành công ${totalChapters} chương và ${PHILOSOPHY_DATA.philosophers.length} triết gia vào SQLite sophia.db!`);
}

// 5. Đồng bộ sang thư mục public/ (nếu tồn tại)
const publicDir = path.join(__dirname, '..', 'public');
if (fs.existsSync(publicDir)) {
  const pubJsPages = path.join(publicDir, 'js', 'pages');
  const pubJs = path.join(publicDir, 'js');
  const pubBooksData = path.join(publicDir, 'js', 'books-data');
  const pubCore = path.join(publicDir, 'js', 'core');
  if (!fs.existsSync(pubJsPages)) fs.mkdirSync(pubJsPages, { recursive: true });
  if (!fs.existsSync(pubBooksData)) fs.mkdirSync(pubBooksData, { recursive: true });
  if (!fs.existsSync(pubCore)) fs.mkdirSync(pubCore, { recursive: true });
  
  fs.writeFileSync(path.join(pubJsPages, 'data.js'), masterContentJs, 'utf8');
  fs.writeFileSync(path.join(pubJs, 'data.js'), masterContentJs, 'utf8');

  ['dao-duc-kinh.js', 'suy-tuong.js', 'cong-hoa.js', 'zarathustra.js', 'ban-ve-tu-do.js'].forEach(f => {
    fs.copyFileSync(path.join(booksDataDir, f), path.join(pubBooksData, f));
  });

  // Đồng bộ app.js, reader.js, audio.js, quote-card.js, admin.js, ai-chat.js, bgm.js từ js/pages sang public và js/
  const jsPagesDir = path.join(__dirname, '..', 'js', 'pages');
  const rootJsDir = path.join(__dirname, '..', 'js');
  ['app.js', 'reader.js'].forEach(f => {
    const srcF = path.join(jsPagesDir, f);
    if (fs.existsSync(srcF)) {
      fs.copyFileSync(srcF, path.join(pubJsPages, f));
      fs.copyFileSync(srcF, path.join(pubJs, f));
      fs.copyFileSync(srcF, path.join(rootJsDir, f));
    }
  });
  ['audio.js', 'quote-card.js', 'admin.js', 'ai-chat.js', 'bgm.js'].forEach(f => {
    const srcF = path.join(jsPagesDir, f);
    if (fs.existsSync(srcF)) {
      fs.copyFileSync(srcF, path.join(pubJsPages, f));
    }
  });

  // Đồng bộ CSS (style.css & tailwind.min.css mirror từ app.css)
  const rootCssDir = path.join(__dirname, '..', 'css');
  const pubCssDir = path.join(publicDir, 'css');
  if (fs.existsSync(path.join(rootCssDir, 'style.css'))) {
    fs.copyFileSync(path.join(rootCssDir, 'style.css'), path.join(pubCssDir, 'style.css'));
  }
  if (fs.existsSync(path.join(pubCssDir, 'app.css'))) {
    fs.copyFileSync(path.join(pubCssDir, 'app.css'), path.join(pubCssDir, 'tailwind.min.css'));
    fs.copyFileSync(path.join(pubCssDir, 'app.css'), path.join(rootCssDir, 'app.css'));
    fs.copyFileSync(path.join(pubCssDir, 'app.css'), path.join(rootCssDir, 'tailwind.min.css'));
  }

  // Đồng bộ core scripts
  const rootCoreDir = path.join(__dirname, '..', 'js', 'core');
  if (fs.existsSync(rootCoreDir)) {
    fs.readdirSync(rootCoreDir).forEach(f => {
      fs.copyFileSync(path.join(rootCoreDir, f), path.join(pubCore, f));
    });
  }

  // Đồng bộ index.html
  const rootIndexHtml = path.join(__dirname, '..', 'index.html');
  const pubIndexHtml = path.join(publicDir, 'index.html');
  if (fs.existsSync(rootIndexHtml)) {
    let rootHtml = fs.readFileSync(rootIndexHtml, 'utf8');
    rootHtml = rootHtml.replace(/<span id="stat-chapters-count">\d+ Chương Kinh Điển<\/span>/, `<span id="stat-chapters-count">${totalChapters} Chương Kinh Điển</span>`);
    fs.writeFileSync(rootIndexHtml, rootHtml, 'utf8');
    fs.writeFileSync(pubIndexHtml, rootHtml, 'utf8');
  }

  // Đồng bộ các file tĩnh quan trọng sang public/ (SEO, GEO, AEO, Library, Auth; TUYỆT ĐỐI KHÔNG copy admin.html vào public/)
  const syncFiles = [
    'library.html', 'sitemap.xml', 'robots.txt', 'llms.txt', 'llms-full.txt',
    'pricing.html', 'privacy.html', 'terms.html', '404.html',
    'login.html', 'register.html', 'forgot-password.html', 'reset-password.html',
    'verify-email.html', 'account.html', 'payment-result.html', 'sw.js',
    'favicon-32x32.png', 'favicon-16x16.png'
  ];
  syncFiles.forEach(f => {
    const src = path.join(__dirname, '..', f);
    const dest = path.join(publicDir, f);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest);
    }
  });

  console.log(`  ✓ Đã đồng bộ toàn bộ file HTML, JS sang thư mục public/ thành công!`);
}

console.log('🎉 TOÀN BỘ DỮ LIỆU ĐÃ ĐƯỢC CẬP NHẬT HOÀN HẢO 100%!');
