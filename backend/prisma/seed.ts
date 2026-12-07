import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { seedAuditLogs } from './seed-audit-logs';

const prisma = new PrismaClient();

const DEMO_PASSWORD = '123456';
// Giữ nguyên bcrypt hash thực tế của tài khoản hr@codegym.com (Nguyễn Văn Minh)
const CODEGYM_PASSWORD_HASH =
  '$2b$10$ybc27g9qw3VZKWSGAopbOuATc4V8nVk6rEU/Z0E5eueITVI6lJU6C';
const CODEGYM_LICENSE_URL =
  'https://res.cloudinary.com/dbvlsf9bi/image/upload/v1796451092/viecngon_business_licenses/fvs05rcmfr7aiui50im5.jpg';
const SAMPLE_LICENSE_URL =
  'https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg';

const now = new Date();
const hoursAgo = (hours: number): Date =>
  new Date(now.getTime() - hours * 3_600_000);
const daysAgo = (days: number): Date => {
  const d = new Date(now);
  d.setDate(d.getDate() - days);
  return d;
};
const daysAhead = (days: number): Date => {
  const d = new Date(now);
  d.setDate(d.getDate() + days);
  return d;
};
const dateOnly = (iso: string): Date => new Date(`${iso}T00:00:00.000Z`);

const buildAiAnalysisJson = (params: {
  matchScore: number;
  strengths: string[];
  weaknesses: string[];
  summary: string;
  breakdown: {
    skillsScore: number;
    experienceScore: number;
    educationScore: number;
    domainScore: number;
  };
}): string => JSON.stringify(params);

async function clearDatabase(): Promise<void> {
  console.log('🧹 Đang dọn dẹp dữ liệu cũ...');
  await prisma.nhatKyHoatDong.deleteMany();
  await prisma.congViecDaLuu.deleteMany();
  await prisma.theoDoiCongTy.deleteMany();
  await prisma.baiViet.deleteMany();
  await prisma.thongBao.deleteMany();
  await prisma.danhGia.deleteMany();
  await prisma.lichPhongVan.deleteMany();
  await prisma.donXinViec.deleteMany();
  await prisma.congViecKyNang.deleteMany();
  await prisma.congViec.deleteMany();
  await prisma.chiNhanh.deleteMany();
  await prisma.thanhToan.deleteMany();
  await prisma.muaQuangCao.deleteMany();
  await prisma.goiQuangCao.deleteMany();
  await prisma.ungVienKyNang.deleteMany();
  await prisma.kyNang.deleteMany();
  await prisma.portfolio.deleteMany();
  await prisma.hocVan.deleteMany();
  await prisma.kinhNghiem.deleteMany();
  await prisma.chungChi.deleteMany();
  await prisma.ngoaiNgu.deleteMany();
  await prisma.fileCv.deleteMany();
  await prisma.ungVien.deleteMany();
  await prisma.teamInvite.deleteMany();
  await prisma.nhaTuyenDung.deleteMany();
  await prisma.congTy.deleteMany();
  await prisma.emailVerificationToken.deleteMany();
  await prisma.passwordResetToken.deleteMany();
  await prisma.taiKhoan.deleteMany();
}

async function main(): Promise<void> {
  console.log('🌱 Bắt đầu khởi tạo dữ liệu ViecNgon (giữ toàn bộ công ty CDN + CodeGym Đà Nẵng)...');
  await clearDatabase();

  const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 10);

  // =====================================================================
  // A. TỪ ĐIỂN KỸ NĂNG (KYNANG - 29 Kỹ năng IT chuẩn thực tế)
  // =====================================================================
  console.log('⚡ Đang tạo Từ điển Kỹ năng IT...');

  const skillNames: readonly string[] = [
    // Frontend (6)
    'ReactJS',
    'Next.js',
    'Vue.js',
    'Angular',
    'TypeScript',
    'Tailwind CSS',
    // Backend (8)
    'Node.js',
    'NestJS',
    'Java',
    'Spring Boot',
    'Golang',
    'Python',
    '.NET Core',
    'PHP',
    // Database & Cloud (10)
    'PostgreSQL',
    'MySQL',
    'SQL Server',
    'MongoDB',
    'Redis',
    'Docker',
    'Kubernetes',
    'AWS',
    'GCP',
    'CI/CD',
    // Khác (5)
    'Git',
    'Agile/Scrum',
    'Manual Testing',
    'Automation Test',
    'UI/UX Design',
  ];

  const skillMap = new Map<string, string>();
  for (const name of skillNames) {
    const created = await prisma.kyNang.create({
      data: { tenKyNang: name },
    });
    skillMap.set(name, created.maKyNang);
  }

  const getSkillId = (name: string): string => {
    const id = skillMap.get(name);
    if (!id) throw new Error(`Không tìm thấy kỹ năng trong từ điển: ${name}`);
    return id;
  };

  // =====================================================================
  // B. CÔNG TY & CHI NHÁNH (CodeGym Đà Nẵng + 6 Công ty CDN đầy đủ ảnh)
  // =====================================================================
  console.log('🏢 Đang tạo 7 Công ty (CodeGym Đà Nẵng + 6 công ty CDN) & Chi nhánh...');

  const ctyCodeGym = await prisma.congTy.create({
    data: {
      tenCongTy: 'CodeGym Đà Nẵng',
      tenPhapLy: 'Công ty Cổ phần CodeGym Việt Nam - Chi nhánh Đà Nẵng',
      slug: 'codegym-da-nang-403624',
      website: 'https://codegym.vn/',
      thanhPho: 'Đà Nẵng',
      diaChi: '295 Nguyễn Tất Thành, Hải Châu, Đà Nẵng',
      moHinhCongTy: 'Outsource',
      linhVuc: 'Đào tạo Lập trình & Phát triển Phần mềm',
      quyMo: '51 - 150 nhân viên',
      quocGia: 'Việt Nam',
      thoiGianLamViec: 'Thứ 2 - Thứ 6',
      chinhSachOT: 'Nghỉ bù linh hoạt',
      moTa: '<p><strong>CodeGym Đà Nẵng</strong> là đơn vị phát triển phần mềm và đào tạo kỹ sư CNTT thực chiến tại khu vực Miền Trung.</p>',
      aboutMe:
        '<p>Đội ngũ kỹ sư và giảng viên tại CodeGym Đà Nẵng xây dựng các nền tảng EdTech phục vụ hàng chục nghìn học viên và doanh nghiệp đối tác.</p>',
      chuyenMon:
        '<ul><li><strong>Web Fullstack:</strong> Java Spring Boot, ReactJS, Next.js, TypeScript, MySQL.</li></ul>',
      phucLoi:
        '<ul><li>Thưởng hiệu suất dự án và lương tháng 13.</li><li>Môi trường trẻ trung, chia sẻ tri thức liên tục.</li></ul>',
      maSoThue: '0401915847',
      giayPhepKdUrl: CODEGYM_LICENSE_URL,
      trangThaiXacThuc: 'DA_XAC_THUC',
      chiNhanhs: {
        create: [
          {
            thanhPho: 'Đà Nẵng',
            diaChi: '295 Nguyễn Tất Thành, Hải Châu, Đà Nẵng',
          },
        ],
      },
    },
    include: { chiNhanhs: true },
  });

  const ctyFPT = await prisma.congTy.create({
    data: {
      tenCongTy: 'FPT Software',
      tenPhapLy: 'Công ty TNHH Phần mềm FPT',
      slug: 'fpt-software',
      logoUrl:
        'https://cdn.haitrieu.com/wp-content/uploads/2022/01/Logo-FPT.png',
      website: 'https://fptsoftware.com',
      thanhPho: 'Hà Nội',
      diaChi: 'FPT Complex, Khu Công nghệ cao Hòa Lạc, Thạch Thất, Hà Nội',
      moHinhCongTy: 'Outsource',
      linhVuc: 'Dịch vụ Phần mềm & Chuyển đổi số',
      quyMo: '10,000+ nhân viên',
      quocGia: 'Việt Nam',
      thoiGianLamViec: 'Thứ 2 - Thứ 6',
      chinhSachOT: 'Thêm lương OT',
      giaiThuong: 'Top 100 Nơi làm việc tốt nhất Việt Nam; Sao Khuê 2025',
      maSoThue: '0102109480',
      giayPhepKdUrl: SAMPLE_LICENSE_URL,
      trangThaiXacThuc: 'DA_XAC_THUC',
      moTa: '<p><strong>FPT Software</strong> là doanh nghiệp xuất khẩu phần mềm và dịch vụ CNTT hàng đầu Đông Nam Á với hơn 30.000 kỹ sư tại 30 quốc gia.</p>',
      aboutMe:
        '<p>Tại FPT Software, đội ngũ kỹ sư được tham gia trực tiếp các dự án quy mô lớn cho hơn 100 tập đoàn Fortune 500 tại Mỹ, Nhật Bản và Châu Âu trong các mảng Automotive, BFSI, Aviation và Healthcare.</p>',
      chuyenMon:
        '<ul><li><strong>Backend & Enterprise:</strong> Java Spring Boot, .NET Core, Python, Microservices.</li><li><strong>Cloud & AI:</strong> AWS, Azure, Kubernetes, Generative AI & Data Platform.</li></ul>',
      phucLoi:
        '<ul><li>Thu nhập 14 - 16 tháng lương/năm kèm thưởng dự án quý.</li><li>Bảo hiểm sức khỏe FPT Care cho bản thân và gia đình.</li><li>Tài trợ 100% lệ phí thi chứng chỉ AWS, Azure, PMP, ISTQB.</li><li>Cơ hội onsite ngắn và dài hạn tại Nhật Bản, Singapore, Hoa Kỳ.</li></ul>',
      chiNhanhs: {
        create: [
          {
            thanhPho: 'Hà Nội',
            diaChi:
              'Tòa nhà FPT Tower, Số 10 Phạm Văn Bạch, Dịch Vọng, Cầu Giấy, Hà Nội',
            mapUrl: 'https://maps.google.com/?q=21.0268,105.7885',
            viDo: 21.0268,
            kinhDo: 105.7885,
          },
          {
            thanhPho: 'Đà Nẵng',
            diaChi:
              'FPT Complex, Đường Nam Kỳ Khởi Nghĩa, Hòa Hải, Ngũ Hành Sơn, Đà Nẵng',
            mapUrl: 'https://maps.google.com/?q=15.9788,108.2621',
            viDo: 15.9788,
            kinhDo: 108.2621,
          },
          {
            thanhPho: 'TP.HCM',
            diaChi:
              'Tòa nhà F-Town 3, Đường D2, Khu Công nghệ cao, TP. Thủ Đức, TP.HCM',
            mapUrl: 'https://maps.google.com/?q=10.8552,106.7972',
            viDo: 10.8552,
            kinhDo: 106.7972,
          },
        ],
      },
    },
    include: { chiNhanhs: true },
  });

  const ctyVNG = await prisma.congTy.create({
    data: {
      tenCongTy: 'VNG Corporation',
      tenPhapLy: 'Công ty Cổ phần VNG',
      slug: 'vng-corporation',
      logoUrl:
        'https://res.cloudinary.com/dbvlsf9bi/image/upload/v1776325179/vng_st3yi1.jpg',
      website: 'https://vng.com.vn',
      thanhPho: 'TP.HCM',
      diaChi:
        'VNG Campus, Z06 Đường số 13, Khu chế xuất Tân Thuận, Quận 7, TP.HCM',
      moHinhCongTy: 'Sản phẩm',
      linhVuc: 'Hệ sinh thái Internet, FinTech & Cloud',
      quyMo: '1,000+ nhân viên',
      quocGia: 'Việt Nam',
      thoiGianLamViec: 'Thứ 2 - Thứ 6',
      chinhSachOT: 'Nghỉ bù linh hoạt',
      giaiThuong: 'Kỳ lân công nghệ Việt Nam; Top 10 Doanh nghiệp CNTT uy tín',
      maSoThue: '0303490096',
      giayPhepKdUrl: SAMPLE_LICENSE_URL,
      trangThaiXacThuc: 'DA_XAC_THUC',
      moTa: '<p><strong>VNG Corporation</strong> phát triển các nền tảng số phục vụ hàng chục triệu người dùng Việt Nam như Zalo, ZaloPay, VNG Cloud và VNGGames.</p>',
      aboutMe:
        '<p>VNG xây dựng văn hóa "Đón nhận Thách thức" với Campus hiện đại hàng đầu Việt Nam, nơi các kỹ sư tự chủ hoàn toàn kiến trúc hệ thống chịu tải hàng triệu kết nối đồng thời.</p>',
      chuyenMon:
        '<ul><li><strong>High Concurrency Systems:</strong> Golang, Java, Node.js, Redis Cluster, Kafka.</li><li><strong>Cloud & Data Infrastructure:</strong> Kubernetes, Bare-metal Cloud, Big Data.</li></ul>',
      phucLoi:
        '<ul><li>Gói thu nhập cạnh tranh lên tới 15 - 17 tháng lương/năm.</li><li>Cấp MacBook Pro đời mới và màn hình rời ngay ngày onboard.</li><li>VNG Campus chuẩn quốc tế: Phòng Gym, hồ bơi, sân cầu lông miễn phí.</li><li>Khám sức khỏe định kỳ và bảo hiểm PVI Care cao cấp.</li></ul>',
      chiNhanhs: {
        create: [
          {
            thanhPho: 'TP.HCM',
            diaChi:
              'VNG Campus, Lô Z06 Đường số 13, Tân Thuận Đông, Quận 7, TP.HCM',
            mapUrl: 'https://maps.google.com/?q=10.7586,106.7421',
            viDo: 10.7586,
            kinhDo: 106.7421,
          },
          {
            thanhPho: 'Hà Nội',
            diaChi:
              'Tầng 12, Tòa nhà TNR Tower, 54A Nguyễn Chí Thanh, Đống Đa, Hà Nội',
            mapUrl: 'https://maps.google.com/?q=21.0235,105.8091',
            viDo: 21.0235,
            kinhDo: 105.8091,
          },
        ],
      },
    },
    include: { chiNhanhs: true },
  });

  const ctyMomo = await prisma.congTy.create({
    data: {
      tenCongTy: 'MoMo',
      tenPhapLy: 'Công ty Cổ phần Dịch vụ Di động Trực tuyến (M_Service)',
      slug: 'momo-m-service',
      logoUrl:
        'https://cdn.haitrieu.com/wp-content/uploads/2022/10/Logo-MoMo-Square.png',
      website: 'https://momo.vn',
      thanhPho: 'TP.HCM',
      diaChi:
        'Tòa nhà Phú Mỹ Hưng, Số 8 Hoàng Văn Thái, Tân Phú, Quận 7, TP.HCM',
      moHinhCongTy: 'Sản phẩm',
      linhVuc: 'FinTech & Siêu ứng dụng Tài chính',
      quyMo: '1,000+ nhân viên',
      quocGia: 'Việt Nam',
      thoiGianLamViec: 'Thứ 2 - Thứ 6',
      chinhSachOT: 'Nghỉ bù linh hoạt',
      giaiThuong: 'Công ty IT tốt nhất Việt Nam 2026; Top 10 FinTech APAC',
      maSoThue: '0305279476',
      giayPhepKdUrl: SAMPLE_LICENSE_URL,
      trangThaiXacThuc: 'DA_XAC_THUC',
      moTa: '<p><strong>MoMo</strong> là siêu ứng dụng tài chính phục vụ hơn 31 triệu người dùng với hệ sinh thái thanh toán, đầu tư, bảo hiểm và Mini App hàng đầu Việt Nam.</p>',
      aboutMe:
        '<p>Đội ngũ Engineering tại MoMo vận hành hàng trăm Microservices xử lý hàng nghìn giao dịch/giây với tiêu chuẩn an toàn bảo mật cấp độ ngân hàng (PCI-DSS).</p>',
      chuyenMon:
        '<ul><li><strong>Super App Frontend:</strong> ReactJS, Next.js, TypeScript, React Native Mini App.</li><li><strong>FinTech Core Backend:</strong> Java Spring Boot, Golang, NestJS, Redis, PostgreSQL.</li></ul>',
      phucLoi:
        '<ul><li>Thưởng Tết & Performance Bonus từ 2 - 4 tháng lương.</li><li>Làm việc Hybrid linh hoạt 2 ngày Work From Home mỗi tuần.</li><li>Bảo hiểm sức khỏe cao cấp cho nhân viên và người thân.</li><li>Ngân sách đào tạo & tham gia hội thảo công nghệ hàng năm.</li></ul>',
      chiNhanhs: {
        create: [
          {
            thanhPho: 'TP.HCM',
            diaChi:
              'Tòa nhà Phú Mỹ Hưng, Số 8 Hoàng Văn Thái, Phường Tân Phú, Quận 7, TP.HCM',
            mapUrl: 'https://maps.google.com/?q=10.7295,106.7218',
            viDo: 10.7295,
            kinhDo: 106.7218,
          },
          {
            thanhPho: 'Hà Nội',
            diaChi:
              'Tầng 8, Tòa nhà Lotte Center, 54 Liễu Giai, Ba Đình, Hà Nội',
            mapUrl: 'https://maps.google.com/?q=21.0322,105.8126',
            viDo: 21.0322,
            kinhDo: 105.8126,
          },
        ],
      },
    },
    include: { chiNhanhs: true },
  });

  const ctyShopee = await prisma.congTy.create({
    data: {
      tenCongTy: 'Shopee Vietnam',
      tenPhapLy: 'Công ty TNHH Shopee Việt Nam',
      slug: 'shopee-vietnam',
      logoUrl:
        'https://res.cloudinary.com/dbvlsf9bi/image/upload/v1777681291/shopee-vn_hwihqn.jpg',
      website: 'https://careers.shopee.vn',
      thanhPho: 'TP.HCM',
      diaChi: 'Saigon Centre Tower 2, 67 Lê Lợi, Bến Nghé, Quận 1, TP.HCM',
      moHinhCongTy: 'Sản phẩm',
      linhVuc: 'Thương mại điện tử (E-Commerce)',
      quyMo: '1,000+ nhân viên',
      quocGia: 'Singapore',
      thoiGianLamViec: 'Thứ 2 - Thứ 6',
      chinhSachOT: 'Thêm lương OT',
      giaiThuong: 'Nền tảng Thương mại điện tử được yêu thích nhất Việt Nam',
      maSoThue: '0313255029',
      giayPhepKdUrl: SAMPLE_LICENSE_URL,
      trangThaiXacThuc: 'DA_XAC_THUC',
      moTa: '<p><strong>Shopee Vietnam</strong> thuộc tập đoàn Sea, là nền tảng thương mại điện tử hàng đầu Đông Nam Á với lưu lượng truy cập bùng nổ vào các ngày Mega Campaign.</p>',
      aboutMe:
        '<p>Kỹ sư tại Shopee làm việc trực tiếp cùng đội ngũ Engineering khu vực Singapore & Việt Nam để xây dựng hạ tầng Flash Sale, Logistics và Search Engine thời gian thực.</p>',
      chuyenMon:
        '<ul><li><strong>E-Commerce Scale:</strong> Golang, Python, ReactJS, TypeScript, MySQL, Redis.</li><li><strong>QA & Reliability:</strong> Automation Testing, CI/CD, Performance Testing.</li></ul>',
      phucLoi:
        '<ul><li>Cấp MacBook Pro và gói trợ cấp làm việc tại nhà.</li><li>15 ngày phép năm + 1 ngày nghỉ sinh nhật có lương.</li><li>Pantry miễn phí đồ ăn vặt, cà phê và Happy Hour hàng tuần.</li><li>Bảo hiểm sức khỏe toàn diện + khám sức khỏe tổng quát định kỳ.</li></ul>',
      chiNhanhs: {
        create: [
          {
            thanhPho: 'TP.HCM',
            diaChi:
              'Tầng 17, Saigon Centre Tower 2, 67 Lê Lợi, Phường Bến Nghé, Quận 1, TP.HCM',
            mapUrl: 'https://maps.google.com/?q=10.7731,106.7007',
            viDo: 10.7731,
            kinhDo: 106.7007,
          },
          {
            thanhPho: 'Hà Nội',
            diaChi:
              'Tòa nhà Capital Place, 29 Liễu Giai, Ngọc Khánh, Ba Đình, Hà Nội',
            mapUrl: 'https://maps.google.com/?q=21.0318,105.8141',
            viDo: 21.0318,
            kinhDo: 105.8141,
          },
        ],
      },
    },
    include: { chiNhanhs: true },
  });

  const ctyNAB = await prisma.congTy.create({
    data: {
      tenCongTy: 'NAB Innovation Centre',
      tenPhapLy: 'Công ty TNHH NAB Innovation Centre Vietnam',
      slug: 'nab-innovation-centre',
      logoUrl:
        'https://res.cloudinary.com/dbvlsf9bi/image/upload/v1795318962/NAB_Logo_RGB_1x1_o21s8d.png',
      website: 'https://nab.com.au',
      thanhPho: 'TP.HCM',
      diaChi: 'Etown Central, 11 Đoàn Văn Bơ, Phường 13, Quận 4, TP.HCM',
      moHinhCongTy: 'Sản phẩm',
      linhVuc: 'Ngân hàng số & FinTech',
      quyMo: '1,000+ nhân viên',
      quocGia: 'Úc',
      thoiGianLamViec: 'Linh hoạt (Hybrid)',
      chinhSachOT: 'Không có OT',
      giaiThuong:
        'Top 5 Công ty IT tốt nhất Việt Nam 2026; Công ty IT tốt nhất Việt Nam 2025',
      maSoThue: '0315693622',
      giayPhepKdUrl: SAMPLE_LICENSE_URL,
      trangThaiXacThuc: 'DA_XAC_THUC',
      moTa: '<p><strong>NAB Innovation Centre Vietnam</strong> là trung tâm công nghệ chiến lược trực thuộc Ngân hàng Quốc gia Úc (NAB), xây dựng nền tảng Digital Banking hiện đại phục vụ hàng triệu khách hàng tại Úc.</p>',
      aboutMe:
        '<p>Chúng tôi áp dụng 100% quy trình Agile/Scrum, Engineering Excellence và kiến trúc Cloud-Native trên AWS với môi trường giao tiếp tiếng Anh chuyên nghiệp.</p>',
      chuyenMon:
        '<ul><li><strong>Microfrontend & API:</strong> ReactJS, TypeScript, Node.js, Java Spring Boot.</li><li><strong>Cloud & DevSecOps:</strong> AWS, Kubernetes, Terraform, CI/CD Jenkins/GitHub Actions.</li></ul>',
      phucLoi:
        '<ul><li>Lương Gross thuộc top đầu thị trường + thưởng hiệu suất cuối năm.</li><li>Làm việc Hybrid linh hoạt, 20 ngày phép năm.</li><li>Chương trình đào tạo NAB Cloud Guild tài trợ 100% chứng chỉ AWS.</li><li>Môi trường tiếng Anh 100%, cơ hội công tác Melbourne / Sydney.</li></ul>',
      chiNhanhs: {
        create: [
          {
            thanhPho: 'TP.HCM',
            diaChi:
              'Tòa nhà Etown Central, 11 Đoàn Văn Bơ, Phường 13, Quận 4, TP.HCM',
            mapUrl: 'https://maps.google.com/?q=10.7647,106.7068',
            viDo: 10.7647,
            kinhDo: 106.7068,
          },
          {
            thanhPho: 'Hà Nội',
            diaChi:
              'Tòa nhà Leadvisors Place, 41A Lý Thái Tổ, Hoàn Kiếm, Hà Nội',
            mapUrl: 'https://maps.google.com/?q=21.0273,105.8559',
            viDo: 21.0273,
            kinhDo: 105.8559,
          },
        ],
      },
    },
    include: { chiNhanhs: true },
  });

  const ctyViettel = await prisma.congTy.create({
    data: {
      tenCongTy: 'Viettel Solutions',
      tenPhapLy: 'Tổng Công ty Giải pháp Doanh nghiệp Viettel',
      slug: 'viettel-solutions',
      logoUrl:
        'https://res.cloudinary.com/dbvlsf9bi/image/upload/v1795318961/viettel_gdaetb.png',
      website: 'https://solutions.viettel.vn',
      thanhPho: 'Hà Nội',
      diaChi: 'Số 1 Trần Hữu Dực, Mỹ Đình 2, Nam Từ Liêm, Hà Nội',
      moHinhCongTy: 'Sản phẩm & Dịch vụ',
      linhVuc: 'Hạ tầng Số, Smart City & Cloud',
      quyMo: '1,000+ nhân viên',
      quocGia: 'Việt Nam',
      thoiGianLamViec: 'Thứ 2 - Thứ 6',
      chinhSachOT: 'Thưởng theo dự án',
      giaiThuong: 'Doanh nghiệp Chuyển đổi số xuất sắc Quốc gia',
      maSoThue: '0108914399',
      giayPhepKdUrl: SAMPLE_LICENSE_URL,
      trangThaiXacThuc: 'DA_XAC_THUC',
      moTa: '<p><strong>Viettel Solutions</strong> là đơn vị tiên phong kiến tạo Chính phủ số, Thành phố thông minh, Y tế số và nền tảng Viettel Cloud Make-in-Vietnam.</p>',
      aboutMe:
        '<p>Các kỹ sư tại Viettel Solutions trực tiếp phát triển các hệ thống quy mô quốc gia với yêu cầu cực cao về bảo mật, tính sẵn sàng và làm chủ công nghệ lõi.</p>',
      chuyenMon:
        '<ul><li><strong>Core Platform:</strong> Java, .NET Core, Angular, PostgreSQL, SQL Server.</li><li><strong>Cloud & DevOps:</strong> OpenStack, Kubernetes, Docker, CI/CD GitLab.</li></ul>',
      phucLoi:
        '<ul><li>Thu nhập hấp dẫn kèm phụ cấp ăn trưa, điện thoại và thưởng các dịp lễ lớn.</li><li>Gói bảo hiểm sức khỏe Viettel và chế độ nghỉ dưỡng hàng năm.</li><li>Cơ hội tiếp cận các bài toán dữ liệu lớn và hạ tầng quốc gia.</li></ul>',
      chiNhanhs: {
        create: [
          {
            thanhPho: 'Hà Nội',
            diaChi:
              'Trụ sở Tập đoàn Viettel, Lô D26 Khu đô thị mới Cầu Giấy, Nam Từ Liêm, Hà Nội',
            mapUrl: 'https://maps.google.com/?q=21.0289,105.7825',
            viDo: 21.0289,
            kinhDo: 105.7825,
          },
          {
            thanhPho: 'Đà Nẵng',
            diaChi:
              'Tòa nhà Viettel Đà Nẵng, Số 286 Cách Mạng Tháng Tám, Cẩm Lệ, Đà Nẵng',
            mapUrl: 'https://maps.google.com/?q=16.0287,108.2094',
            viDo: 16.0287,
            kinhDo: 108.2094,
          },
        ],
      },
    },
    include: { chiNhanhs: true },
  });

  // =====================================================================
  // C. TÀI KHOẢN ADMIN & 7 NHÀ TUYỂN DỤNG (Mỗi công ty chỉ giữ 1 HR OWNER)
  // =====================================================================
  console.log('👤 Đang tạo Tài khoản Admin & 7 Nhà tuyển dụng (đã tinh gọn HR dư thừa)...');

  const tkAdmin = await prisma.taiKhoan.create({
    data: {
      email: 'admin@viecngon.vn',
      tenNguoiDung: 'Quản Trị Viên ViecNgon',
      matKhau: hashedPassword,
      sdt: '0901000001',
      vaiTro: 'ADMIN',
      trangThai: 'HOATDONG',
      emailVerifiedAt: now,
      privacyConsentAt: now,
      aiDataConsentAt: now,
    },
  });

  const createOwnerHr = async (params: {
    email: string;
    name: string;
    phone: string;
    title: string;
    companyId: string;
    passwordHash?: string;
  }) => {
    const tk = await prisma.taiKhoan.create({
      data: {
        email: params.email,
        tenNguoiDung: params.name,
        matKhau: params.passwordHash ?? hashedPassword,
        sdt: params.phone,
        vaiTro: 'NHATUYENDUNG',
        trangThai: 'HOATDONG',
        emailVerifiedAt: now,
        privacyConsentAt: now,
        aiDataConsentAt: now,
      },
    });
    const ntd = await prisma.nhaTuyenDung.create({
      data: {
        hoTen: params.name,
        chucVu: params.title,
        soDienThoai: params.phone,
        vaiTroTrongCongTy: 'OWNER',
        maCongTy: params.companyId,
        maTaiKhoan: tk.maTaiKhoan,
      },
    });
    return { tk, ntd };
  };

  // CodeGym Đà Nẵng (User vừa tạo)
  const { tk: tkHRCodeGym } = await createOwnerHr({
    email: 'hr@codegym.com',
    name: 'Nguyễn Văn Minh',
    phone: '0235114233',
    title: 'HR Manager',
    companyId: ctyCodeGym.maCongTy,
    passwordHash: CODEGYM_PASSWORD_HASH,
  });

  const { tk: tkHRCuong, ntd: hrMomoCuong } = await createOwnerHr({
    email: 'lehcuong2907@gmail.com',
    name: 'Lê Hùng Cường',
    phone: '0815114200',
    title: 'Senior Tech Talent Acquisition',
    companyId: ctyMomo.maCongTy,
  });

  const { tk: tkHRFPT, ntd: hrFPT } = await createOwnerHr({
    email: 'hr.fpt@fptsoftware.com',
    name: 'Nguyễn Phương Linh',
    phone: '0912000111',
    title: 'IT Recruitment Lead',
    companyId: ctyFPT.maCongTy,
  });

  const { tk: tkHRVNG, ntd: hrVNG } = await createOwnerHr({
    email: 'talent@vng.com.vn',
    name: 'Trần Minh Khôi',
    phone: '0923000222',
    title: 'Tech Talent Partner',
    companyId: ctyVNG.maCongTy,
  });

  const { ntd: hrShopee } = await createOwnerHr({
    email: 'careers@shopee.vn',
    name: 'Võ Ngọc Ánh',
    phone: '0934000333',
    title: 'Regional Tech Recruiter',
    companyId: ctyShopee.maCongTy,
  });

  const { ntd: hrNAB } = await createOwnerHr({
    email: 'talent@nab.com.au',
    name: 'Hoàng Gia Hân',
    phone: '0945000444',
    title: 'People & Culture Specialist',
    companyId: ctyNAB.maCongTy,
  });

  const { ntd: hrViettel } = await createOwnerHr({
    email: 'tuyendung@viettel.com.vn',
    name: 'Đỗ Hải Yến',
    phone: '0956000555',
    title: 'Chuyên viên Tuyển dụng CNTT',
    companyId: ctyViettel.maCongTy,
  });

  // =====================================================================
  // D. GÓI DỊCH VỤ QUẢNG CÁO & CHIẾN DỊCH (Tạo trước Job để gắn maMua)
  // =====================================================================
  console.log('💳 Đang tạo Gói quảng cáo 4 cấp & Giao dịch thanh toán...');

  const pkgBasic = await prisma.goiQuangCao.create({
    data: {
      tieuDe: 'Gói Cơ Bản',
      loaiQuangCao: 'BASIC',
      gia: 500000,
      thoiGianHieuLuc: 14,
      soLuotDangTin: 1,
      capDoUuTien: 1,
      loaiHuyHieu: 'BASIC',
      moTaNgan: 'Phù hợp nhu cầu tuyển dụng nhanh cho 1 vị trí IT cụ thể.',
      quyenLoiJson: JSON.stringify([
        '1 tin tuyển dụng hiển thị trên sàn',
        'Thời gian hiển thị tin 14 ngày',
        'Tiếp cận danh sách ứng viên nộp hồ sơ chuẩn ATS',
        'Bộ lọc sàng lọc ứng viên cơ bản (kỹ năng, địa điểm)',
        'Nhận thông báo Email ngay khi có ứng viên nộp đơn',
      ]),
      ngayTao: daysAgo(30),
    },
  });

  const pkgStandard = await prisma.goiQuangCao.create({
    data: {
      tieuDe: 'Gói Tiêu Chuẩn',
      loaiQuangCao: 'HOT',
      gia: 1800000,
      thoiGianHieuLuc: 30,
      soLuotDangTin: 3,
      capDoUuTien: 2,
      loaiHuyHieu: 'HOT',
      moTaNgan: 'Tối ưu chi phí tuyển dụng đa vị trí với huy hiệu nổi bật.',
      quyenLoiJson: JSON.stringify([
        '3 tin tuyển dụng hiển thị trên sàn',
        'Thời gian hiển thị tin 30 ngày',
        'Huy hiệu "HOT JOB" nổi bật trên trang tìm kiếm việc làm',
        'Ưu tiên hiển thị trên các tin tuyển dụng thông thường',
        'Đặt lịch phỏng vấn Google Meet trực tiếp trên nền tảng',
      ]),
      ngayTao: daysAgo(30),
    },
  });

  const pkgVip = await prisma.goiQuangCao.create({
    data: {
      tieuDe: 'Gói VIP Đẩy Tin',
      loaiQuangCao: 'SUPER_HOT',
      gia: 3500000,
      thoiGianHieuLuc: 45,
      soLuotDangTin: 5,
      capDoUuTien: 3,
      loaiHuyHieu: 'SUPER_HOT',
      moTaNgan: 'Thu hút ứng viên chất lượng cao nhờ AI Match & Auto Refresh.',
      quyenLoiJson: JSON.stringify([
        '5 tin tuyển dụng hiển thị trên sàn',
        'Thời gian hiển thị tin 45 ngày',
        'Huy hiệu "SUPER HOT" cùng nền thẻ việc làm nổi bật',
        'Tự động làm mới (Auto Refresh) lên đầu trang mỗi thứ Hai',
        'Xếp hạng CV bằng AI Match Score Ranking cho mọi hồ sơ',
      ]),
      ngayTao: daysAgo(30),
    },
  });

  const pkgDiamond = await prisma.goiQuangCao.create({
    data: {
      tieuDe: 'Gói Diamond / Doanh nghiệp',
      loaiQuangCao: 'DIAMOND',
      gia: 8000000,
      thoiGianHieuLuc: 60,
      soLuotDangTin: 10,
      capDoUuTien: 4,
      loaiHuyHieu: 'DIAMOND',
      moTaNgan: 'Giải pháp thương hiệu tuyển dụng toàn diện cấp doanh nghiệp.',
      quyenLoiJson: JSON.stringify([
        '10 tin tuyển dụng hiển thị trên sàn',
        'Thời gian hiển thị tin 60 ngày',
        'Banner "Nhà Tuyển Dụng Nổi Bật" ở đầu trang Tìm việc (/jobs)',
        'Hiển thị Logo tại mục "Nhà tuyển dụng hàng đầu" Trang chủ',
        'Không giới hạn tài khoản HR phụ trong cùng doanh nghiệp',
      ]),
      ngayTao: daysAgo(30),
    },
  });

  const buyFPT = await prisma.muaQuangCao.create({
    data: {
      tieuDe: 'Chiến dịch Tuyển dụng Quý - FPT Software',
      giaTaiThoiDiemMua: pkgDiamond.gia,
      soLuotConLai: 8,
      ngayBatDau: daysAgo(5),
      ngayKetThuc: daysAhead(55),
      ngayMua: daysAgo(5),
      trangThai: 'Đang chạy',
      maNTD: hrFPT.maNTD,
      maCongTy: ctyFPT.maCongTy,
      maGoi: pkgDiamond.maGoi,
    },
  });
  await prisma.thanhToan.create({
    data: {
      ngayThanhToan: daysAgo(5),
      soTienThanhToan: pkgDiamond.gia,
      phuongThucTT: 'VNPay QR Doanh nghiệp',
      trangThaiTT: 'Thành công',
      ghiChu: 'Thanh toán Gói Diamond / Doanh nghiệp - FPT Software',
      maGiaoDichDoiTac: 'VNPAY_FPT_SEED_01',
      maMua: buyFPT.maMua,
    },
  });

  const buyVNG = await prisma.muaQuangCao.create({
    data: {
      tieuDe: 'Chiến dịch Đẩy Tin ZaloPay - VNG Corporation',
      giaTaiThoiDiemMua: pkgVip.gia,
      soLuotConLai: 3,
      ngayBatDau: daysAgo(4),
      ngayKetThuc: daysAhead(41),
      ngayMua: daysAgo(4),
      trangThai: 'Đang chạy',
      maNTD: hrVNG.maNTD,
      maCongTy: ctyVNG.maCongTy,
      maGoi: pkgVip.maGoi,
    },
  });
  await prisma.thanhToan.create({
    data: {
      ngayThanhToan: daysAgo(4),
      soTienThanhToan: pkgVip.gia,
      phuongThucTT: 'Chuyển khoản VietQR',
      trangThaiTT: 'Thành công',
      ghiChu: 'Thanh toán Gói VIP Đẩy Tin - VNG Corporation',
      maGiaoDichDoiTac: 'VNPAY_VNG_SEED_02',
      maMua: buyVNG.maMua,
    },
  });

  const buyMomo = await prisma.muaQuangCao.create({
    data: {
      tieuDe: 'Chiến dịch MoMo Tech Hiring Diamond',
      giaTaiThoiDiemMua: pkgDiamond.gia,
      soLuotConLai: 7,
      ngayBatDau: daysAgo(3),
      ngayKetThuc: daysAhead(57),
      ngayMua: daysAgo(3),
      trangThai: 'Đang chạy',
      maNTD: hrMomoCuong.maNTD,
      maCongTy: ctyMomo.maCongTy,
      maGoi: pkgDiamond.maGoi,
    },
  });
  await prisma.thanhToan.create({
    data: {
      ngayThanhToan: daysAgo(3),
      soTienThanhToan: pkgDiamond.gia,
      phuongThucTT: 'MoMo Business',
      trangThaiTT: 'Thành công',
      ghiChu: 'Thanh toán Gói Diamond / Doanh nghiệp - MoMo',
      maGiaoDichDoiTac: 'MOMO_BIZ_SEED_03',
      maMua: buyMomo.maMua,
    },
  });

  const buyShopee = await prisma.muaQuangCao.create({
    data: {
      tieuDe: 'Chiến dịch Tuyển Frontend Shopee',
      giaTaiThoiDiemMua: pkgBasic.gia,
      soLuotConLai: 0,
      ngayBatDau: daysAgo(2),
      ngayKetThuc: daysAhead(12),
      ngayMua: daysAgo(2),
      trangThai: 'Đang chạy',
      maNTD: hrShopee.maNTD,
      maCongTy: ctyShopee.maCongTy,
      maGoi: pkgBasic.maGoi,
    },
  });
  await prisma.thanhToan.create({
    data: {
      ngayThanhToan: daysAgo(2),
      soTienThanhToan: pkgBasic.gia,
      phuongThucTT: 'VNPay QR',
      trangThaiTT: 'Thành công',
      ghiChu: 'Thanh toán Gói Cơ Bản - Shopee Vietnam',
      maGiaoDichDoiTac: 'VNPAY_SHOPEE_SEED_04',
      maMua: buyShopee.maMua,
    },
  });

  // =====================================================================
  // E. BÀI ĐĂNG TUYỂN DỤNG (16 Jobs chuẩn của 6 công ty CDN, ngày mới cập nhật)
  // =====================================================================
  console.log('💼 Đang tạo 16 Bài đăng tuyển dụng với ngày mới...');

  const nextQuarter = daysAhead(90);

  interface SeedJobInput {
    tenCongViec: string;
    slug: string;
    moTa: string;
    yeuCauCongViec: string;
    phucLoi: string;
    mucLuongToiThieu: number | null;
    mucLuongToiDa: number | null;
    yeuCauKinhNghiem: number;
    capBac: string;
    thanhPho: string;
    loaiHinh: string;
    hinhThucLamViec: string;
    ngayDang: Date;
    lastRefreshedAt?: Date;
    ngayHetHan?: Date;
    luotXem: number;
    trangThai: string;
    doUuTien?: number;
    nhanQuangCao?: string | null;
    maMua?: string | null;
    maNTD: string;
    maChiNhanh: string | null;
    skills: string[];
  }

  const createJobWithSkills = async (input: SeedJobInput) => {
    const { skills, ngayHetHan, lastRefreshedAt, ...jobFields } = input;
    return prisma.congViec.create({
      data: {
        ...jobFields,
        lastRefreshedAt: lastRefreshedAt ?? jobFields.ngayDang,
        ngayHetHan: ngayHetHan ?? nextQuarter,
        congViecKyNangs: {
          create: skills.map((skillName) => ({
            maKyNang: getSkillId(skillName),
          })),
        },
      },
    });
  };

  // --- 3 JOBS CỦA MOMO ---
  const jobMomoFrontend = await createJobWithSkills({
    tenCongViec: 'Senior Frontend Engineer (ReactJS / Next.js)',
    slug: 'senior-frontend-engineer-reactjs-nextjs-momo',
    moTa: '<p>Tham gia đội ngũ phát triển <strong>Super App MoMo & Web Ecosystem</strong> phục vụ hơn 31 triệu người dùng trên toàn quốc.</p><ul><li>Thiết kế và xây dựng giao diện Web App, Mini App hiệu năng cao với <strong>ReactJS, Next.js và TypeScript</strong>.</li><li>Tối ưu Core Web Vitals, giảm thời gian tải trang và đảm bảo trải nghiệm mượt mà trên thiết bị di động.</li><li>Phối hợp chặt chẽ cùng Product Owner, UI/UX Designer và Backend Engineer trong quy trình Agile/Scrum.</li></ul>',
    yeuCauCongViec:
      '<ul><li>Có từ <strong>3 năm kinh nghiệm</strong> thực chiến với ReactJS, Next.js (App Router) và TypeScript.</li><li>Thành thạo Tailwind CSS, quản lý state (TanStack Query / Zustand) và tối ưu bundle size.</li><li>Hiểu biết về Web Security (XSS, CSRF), RESTful API và quy trình CI/CD.</li></ul>',
    phucLoi:
      '<ul><li>Mức lương cạnh tranh <strong>35 - 55 triệu VNĐ</strong> + thưởng Performance 2 - 4 tháng lương.</li><li>Chế độ làm việc <strong>Hybrid</strong> linh hoạt (2 ngày WFH/tuần), cấp sẵn MacBook Pro M3.</li><li>Gói bảo hiểm sức khỏe cao cấp cho nhân viên và người thân.</li></ul>',
    mucLuongToiThieu: 35000000,
    mucLuongToiDa: 55000000,
    yeuCauKinhNghiem: 3,
    capBac: 'Senior',
    thanhPho: 'TP.HCM',
    loaiHinh: 'Full-time',
    hinhThucLamViec: 'Hybrid',
    ngayDang: daysAgo(1),
    lastRefreshedAt: hoursAgo(3),
    luotXem: 842,
    trangThai: 'Đang tuyển',
    doUuTien: 2,
    nhanQuangCao: 'HOT',
    maMua: buyMomo.maMua,
    maNTD: hrMomoCuong.maNTD,
    maChiNhanh: ctyMomo.chiNhanhs[0].maChiNhanh,
    skills: ['ReactJS', 'Next.js', 'TypeScript', 'Tailwind CSS', 'Git'],
  });

  const jobMomoFullstack = await createJobWithSkills({
    tenCongViec: 'Middle Fullstack Engineer (NestJS / ReactJS)',
    slug: 'middle-fullstack-engineer-nestjs-reactjs-momo',
    moTa: '<p>Xây dựng hệ thống <strong>Merchant Portal & Loyalty Platform</strong> giúp hàng trăm nghìn đối tác quản lý doanh thu và chiến dịch khuyến mãi trên MoMo.</p><ul><li>Phát triển API Microservices tốc độ cao bằng <strong>NestJS / Node.js</strong> kết hợp PostgreSQL và Redis.</li><li>Xây dựng dashboard quản trị trực quan bằng ReactJS, TypeScript và biểu đồ thời gian thực.</li><li>Tham gia review code, viết Unit/Integration test và tối ưu truy vấn cơ sở dữ liệu.</li></ul>',
    yeuCauCongViec:
      '<ul><li>Tối thiểu <strong>2 năm kinh nghiệm</strong> làm việc với Node.js/NestJS và ReactJS/TypeScript.</li><li>Có kinh nghiệm thiết kế database quan hệ (PostgreSQL hoặc SQL Server) và caching với Redis.</li><li>Quen thuộc với Docker, Gitflow và tư duy giải quyết vấn đề hướng sản phẩm.</li></ul>',
    phucLoi:
      '<ul><li>Lương tháng từ <strong>25 - 42 triệu VNĐ</strong>, xét tăng lương 2 lần/năm.</li><li>Thưởng dự án theo quý và gói chăm sóc sức khỏe toàn diện.</li><li>Môi trường Product năng động, lộ trình phát triển lên Tech Lead rõ ràng.</li></ul>',
    mucLuongToiThieu: 25000000,
    mucLuongToiDa: 42000000,
    yeuCauKinhNghiem: 2,
    capBac: 'Middle',
    thanhPho: 'TP.HCM',
    loaiHinh: 'Full-time',
    hinhThucLamViec: 'Hybrid',
    ngayDang: daysAgo(2),
    lastRefreshedAt: hoursAgo(8),
    luotXem: 615,
    trangThai: 'Đang tuyển',
    maNTD: hrMomoCuong.maNTD,
    maChiNhanh: ctyMomo.chiNhanhs[0].maChiNhanh,
    skills: ['NestJS', 'ReactJS', 'TypeScript', 'PostgreSQL', 'Redis'],
  });

  const jobMomoDevOps = await createJobWithSkills({
    tenCongViec: 'Lead Cloud & DevOps Engineer (FinTech Infrastructure)',
    slug: 'lead-cloud-devops-engineer-fintech-momo',
    moTa: '<p>Dẫn dắt đội ngũ Platform Engineering vận hành hạ tầng thanh toán trực tuyến với cam kết <strong>SLA 99.99%</strong> trên môi trường Hybrid Cloud.</p><ul><li>Thiết kế, tự động hóa cụm Kubernetes (EKS) phục vụ hơn 300 Microservices.</li><li>Xây dựng pipeline CI/CD bảo mật, tích hợp kiểm thử tự động và canary deployment.</li><li>Tối ưu chi phí hạ tầng AWS và triển khai hệ thống observability toàn diện.</li></ul>',
    yeuCauCongViec:
      '<ul><li>Từ <strong>5 năm kinh nghiệm</strong> DevOps / SRE cho hệ thống chịu tải cao.</li><li>Thành thạo AWS, Kubernetes, Docker, CI/CD và tự động hóa bằng Python/Bash.</li><li>Có chứng chỉ AWS Solutions Architect hoặc CKA là lợi thế lớn.</li></ul>',
    phucLoi:
      '<ul><li>Thu nhập hấp dẫn <strong>50 - 75 triệu VNĐ</strong> (hoặc thỏa thuận theo năng lực).</li><li>Thưởng hiệu suất năm và cổ phần ESOP cho cấp Lead.</li><li>Tài trợ 100% chi phí thi chứng chỉ Cloud quốc tế.</li></ul>',
    mucLuongToiThieu: 50000000,
    mucLuongToiDa: 75000000,
    yeuCauKinhNghiem: 5,
    capBac: 'Lead',
    thanhPho: 'Hà Nội',
    loaiHinh: 'Full-time',
    hinhThucLamViec: 'Tại văn phòng',
    ngayDang: daysAgo(3),
    luotXem: 490,
    trangThai: 'Đang tuyển',
    maNTD: hrMomoCuong.maNTD,
    maChiNhanh: ctyMomo.chiNhanhs[1].maChiNhanh,
    skills: ['AWS', 'Kubernetes', 'Docker', 'CI/CD', 'Python'],
  });

  await prisma.congTy.update({
    where: { maCongTy: ctyMomo.maCongTy },
    data: {
      bannerCoverUrl:
        'https://res.cloudinary.com/dbvlsf9bi/image/upload/v1776325179/vng_st3yi1.jpg',
      bannerCity: 'TP.HCM',
      bannerTagline: 'Xây dựng Siêu ứng dụng FinTech phục vụ 31+ triệu người dùng',
      bannerBadgeText: 'FEATURED EMPLOYER',
      bannerJobIdsJson: JSON.stringify([
        jobMomoFrontend.maCongViec,
        jobMomoFullstack.maCongViec,
        jobMomoDevOps.maCongViec,
      ]),
    },
  });

  // --- 4 JOBS CỦA FPT SOFTWARE (3 Đang tuyển + 1 CHO_DUYET) ---
  const jobFPTJava = await createJobWithSkills({
    tenCongViec: 'Senior Java Backend Engineer (Global Banking Project)',
    slug: 'senior-java-backend-engineer-global-banking-fpt',
    moTa: '<p>Tham gia phát triển hệ thống <strong>Core Banking & Open API</strong> cho đối tác ngân hàng hàng đầu tại Singapore và Nhật Bản.</p><ul><li>Phân tích nghiệp vụ tài chính, thiết kế kiến trúc Microservices với <strong>Java & Spring Boot</strong>.</li><li>Tối ưu hiệu năng truy vấn trên PostgreSQL/SQL Server xử lý hàng triệu giao dịch mỗi ngày.</li><li>Review code, mentor các thành viên Junior/Fresher trong team Agile.</li></ul>',
    yeuCauCongViec:
      '<ul><li>Từ <strong>4 năm kinh nghiệm</strong> phát triển Backend với Java (Java 11/17) và Spring Boot.</li><li>Thành thạo RESTful API, Microservices, Docker và CSDL quan hệ (PostgreSQL/SQL Server).</li><li>Đọc hiểu tài liệu tiếng Anh chuyên ngành tốt, sẵn sàng giao tiếp với khách hàng quốc tế.</li></ul>',
    phucLoi:
      '<ul><li>Lương <strong>40 - 65 triệu VNĐ</strong> + Thưởng dự án và lương tháng 13.</li><li>Bảo hiểm FPT Care + Cơ hội Onsite tại Nhật Bản / Singapore.</li><li>Đào tạo và tài trợ thi chứng chỉ AWS, Oracle Java miễn phí.</li></ul>',
    mucLuongToiThieu: 40000000,
    mucLuongToiDa: 65000000,
    yeuCauKinhNghiem: 4,
    capBac: 'Senior',
    thanhPho: 'Hà Nội',
    loaiHinh: 'Full-time',
    hinhThucLamViec: 'Hybrid',
    ngayDang: daysAgo(1),
    lastRefreshedAt: hoursAgo(2),
    luotXem: 530,
    trangThai: 'Đang tuyển',
    doUuTien: 4,
    nhanQuangCao: 'DIAMOND',
    maMua: buyFPT.maMua,
    maNTD: hrFPT.maNTD,
    maChiNhanh: ctyFPT.chiNhanhs[0].maChiNhanh,
    skills: ['Java', 'Spring Boot', 'PostgreSQL', 'Docker', 'AWS'],
  });

  const jobFPTTester = await createJobWithSkills({
    tenCongViec: 'Fresher / Junior QA Tester (Manual & Automation)',
    slug: 'fresher-junior-qa-tester-manual-automation-fpt',
    moTa: '<p>Đảm bảo chất lượng phần mềm cho các dự án Enterprise Web & Mobile dành cho thị trường Châu Âu tại FPT Complex Đà Nẵng.</p><ul><li>Phân tích tài liệu SRS/User Story, viết Test Plan, Test Case và thực hiện kiểm thử chức năng.</li><li>Phối hợp cùng team Dev xây dựng kịch bản <strong>Automation Test</strong> cho regression suite.</li><li>Theo dõi và quản lý bug trên Jira theo quy trình Agile/Scrum.</li></ul>',
    yeuCauCongViec:
      '<ul><li>Sinh viên mới tốt nghiệp hoặc có từ <strong>0 - 1.5 năm kinh nghiệm</strong> kiểm thử phần mềm.</li><li>Nắm vững quy trình kiểm thử, viết Test Case rõ ràng và có kiến thức SQL cơ bản.</li><li>Có chứng chỉ ISTQB Foundation hoặc đã từng viết Automation Test là điểm cộng.</li></ul>',
    phucLoi:
      '<ul><li>Thu nhập <strong>10 - 18 triệu VNĐ</strong>, lộ trình review tăng lương mỗi 6 tháng.</li><li>Làm việc tại FPT Complex Đà Nẵng với xe đưa đón và khu thể thao hiện đại.</li><li>Được Senior QA đào tạo bài bản từ Manual lên Automation Test.</li></ul>',
    mucLuongToiThieu: 10000000,
    mucLuongToiDa: 18000000,
    yeuCauKinhNghiem: 1,
    capBac: 'Fresher',
    thanhPho: 'Đà Nẵng',
    loaiHinh: 'Full-time',
    hinhThucLamViec: 'Tại văn phòng',
    ngayDang: daysAgo(2),
    lastRefreshedAt: hoursAgo(5),
    luotXem: 412,
    trangThai: 'Đang tuyển',
    doUuTien: 4,
    nhanQuangCao: 'DIAMOND',
    maMua: buyFPT.maMua,
    maNTD: hrFPT.maNTD,
    maChiNhanh: ctyFPT.chiNhanhs[1].maChiNhanh,
    skills: ['Manual Testing', 'Automation Test', 'Agile/Scrum', 'Git'],
  });

  await createJobWithSkills({
    tenCongViec: 'Middle .NET Core & Angular Developer (Remote)',
    slug: 'middle-dotnet-core-angular-developer-remote-fpt',
    moTa: '<p>Phát triển hệ thống quản trị chuỗi cung ứng (Supply Chain ERP) làm việc <strong>Remote 100%</strong> cùng đội ngũ kỹ sư tại TP.HCM và khách hàng Úc.</p><ul><li>Xây dựng backend API bằng <strong>.NET Core</strong> và SQL Server hiệu năng cao.</li><li>Phát triển giao diện quản trị doanh nghiệp bằng Angular và TypeScript.</li><li>Tham gia họp Daily Standup và Sprint Review trực tuyến cùng khách hàng.</li></ul>',
    yeuCauCongViec:
      '<ul><li>Từ <strong>2 - 3 năm kinh nghiệm</strong> với C# / .NET Core và Angular hoặc TypeScript.</li><li>Kinh nghiệm tối ưu hóa SQL Server, viết Stored Procedure và Entity Framework Core.</li><li>Kỹ năng tự quản lý tiến độ tốt khi làm việc từ xa.</li></ul>',
    phucLoi:
      '<ul><li>Lương <strong>25 - 40 triệu VNĐ</strong> + Phụ cấp thiết bị làm việc tại nhà.</li><li>Chế độ Remote hoàn toàn, chủ động không gian làm việc.</li><li>Hưởng đầy đủ bảo hiểm FPT Care và 15 ngày phép năm.</li></ul>',
    mucLuongToiThieu: 25000000,
    mucLuongToiDa: 40000000,
    yeuCauKinhNghiem: 2,
    capBac: 'Middle',
    thanhPho: 'TP.HCM',
    loaiHinh: 'Full-time',
    hinhThucLamViec: 'Remote',
    ngayDang: daysAgo(3),
    luotXem: 365,
    trangThai: 'Đang tuyển',
    maNTD: hrFPT.maNTD,
    maChiNhanh: null,
    skills: ['.NET Core', 'Angular', 'TypeScript', 'SQL Server'],
  });

  const jobFptPending = await createJobWithSkills({
    tenCongViec: 'Middle Frontend Engineer (Next.js / TypeScript) - Chờ duyệt',
    slug: 'middle-frontend-engineer-nextjs-typescript-fpt-pending',
    moTa: '<p>Tham gia phát triển nền tảng <strong>FPT Digital Workspace</strong> phục vụ hàng chục nghìn nhân sự và khách hàng doanh nghiệp.</p><ul><li>Xây dựng giao diện web chuẩn thiết kế bằng <strong>ReactJS, Next.js và TypeScript</strong>.</li><li>Phối hợp với đội ngũ Backend và QA để đảm bảo chất lượng sản phẩm trước khi phát hành.</li></ul>',
    yeuCauCongViec:
      '<ul><li>Từ <strong>2 năm kinh nghiệm</strong> làm việc với ReactJS / Next.js và TypeScript.</li><li>Hiểu rõ RESTful API, Git và tối ưu hiệu năng trình duyệt.</li></ul>',
    phucLoi:
      '<ul><li>Mức lương <strong>22 - 35 triệu VNĐ</strong> + Lương tháng 13 và thưởng hiệu suất.</li><li>Bảo hiểm sức khỏe FPT Care cho bản thân và gia đình.</li></ul>',
    mucLuongToiThieu: 22000000,
    mucLuongToiDa: 35000000,
    yeuCauKinhNghiem: 2,
    capBac: 'Middle',
    thanhPho: 'TP.HCM',
    loaiHinh: 'Full-time',
    hinhThucLamViec: 'Hybrid',
    ngayDang: hoursAgo(4),
    luotXem: 0,
    trangThai: 'CHO_DUYET',
    maNTD: hrFPT.maNTD,
    maChiNhanh: ctyFPT.chiNhanhs[2].maChiNhanh,
    skills: ['ReactJS', 'Next.js', 'TypeScript', 'Git'],
  });

  // --- 3 JOBS CỦA VNG CORPORATION ---
  await createJobWithSkills({
    tenCongViec: 'Senior Golang Backend Engineer (ZaloPay Core)',
    slug: 'senior-golang-backend-engineer-zalopay-core-vng',
    moTa: '<p>Xây dựng hệ thống ví điện tử và cổng thanh toán <strong>ZaloPay</strong> phục vụ hàng chục triệu người dùng với độ tin cậy tuyệt đối.</p><ul><li>Thiết kế các dịch vụ xử lý giao dịch phân tán bằng <strong>Golang</strong>, gRPC và Redis Cluster.</li><li>Giải quyết bài toán Data Consistency, Idempotency và chống gian lận thời gian thực.</li><li>Theo dõi metric, tracing hệ thống để tối ưu độ trễ xuống dưới 50ms.</li></ul>',
    yeuCauCongViec:
      '<ul><li>Từ <strong>3 năm kinh nghiệm</strong> phát triển hệ thống Backend phân tán bằng Golang hoặc Java.</li><li>Am hiểu sâu về concurrency, Redis, PostgreSQL/MySQL và Kubernetes.</li><li>Tư duy giải thuật và thiết kế hệ thống vững chắc.</li></ul>',
    phucLoi:
      '<ul><li>Thu nhập <strong>40 - 70 triệu VNĐ</strong> (up to 17 tháng lương/năm).</li><li>Làm việc tại VNG Campus Quận 7 với đầy đủ tiện ích Gym, hồ bơi, canteen.</li><li>Cấp MacBook Pro và gói bảo hiểm sức khỏe cho gia đình.</li></ul>',
    mucLuongToiThieu: 40000000,
    mucLuongToiDa: 70000000,
    yeuCauKinhNghiem: 3,
    capBac: 'Senior',
    thanhPho: 'TP.HCM',
    loaiHinh: 'Full-time',
    hinhThucLamViec: 'Tại văn phòng',
    ngayDang: daysAgo(1),
    lastRefreshedAt: hoursAgo(4),
    luotXem: 688,
    trangThai: 'Đang tuyển',
    doUuTien: 3,
    nhanQuangCao: 'SUPER_HOT',
    maMua: buyVNG.maMua,
    maNTD: hrVNG.maNTD,
    maChiNhanh: ctyVNG.chiNhanhs[0].maChiNhanh,
    skills: ['Golang', 'Redis', 'PostgreSQL', 'Docker', 'Kubernetes'],
  });

  const jobVNGNode = await createJobWithSkills({
    tenCongViec: 'Junior Node.js / TypeScript Developer (VNG Cloud)',
    slug: 'junior-nodejs-typescript-developer-vng-cloud',
    moTa: '<p>Tham gia phát triển <strong>VNG Cloud Console & Billing API</strong> giúp doanh nghiệp quản trị tài nguyên Cloud chỉ với vài cú click.</p><ul><li>Phát triển RESTful API bằng Node.js, NestJS và TypeScript.</li><li>Tích hợp đồng bộ dữ liệu thanh toán với MySQL và MongoDB.</li><li>Viết Unit Test, tài liệu API và phối hợp với đội Frontend Vue.js/ReactJS.</li></ul>',
    yeuCauCongViec:
      '<ul><li>Từ <strong>1 năm kinh nghiệm</strong> với Node.js / NestJS và TypeScript.</li><li>Nắm vững SQL (MySQL/PostgreSQL) và có kiến thức cơ bản về Docker, Git.</li><li>Ham học hỏi các công nghệ Cloud Computing và hệ thống phân tán.</li></ul>',
    phucLoi:
      '<ul><li>Lương <strong>15 - 25 triệu VNĐ</strong> + Thưởng tháng 13 và hiệu suất.</li><li>Được Senior Tech Lead hướng dẫn 1-1 lộ trình lên Middle.</li><li>Tham gia các CLB thể thao và teambuilding của VNG.</li></ul>',
    mucLuongToiThieu: 15000000,
    mucLuongToiDa: 25000000,
    yeuCauKinhNghiem: 1,
    capBac: 'Junior',
    thanhPho: 'TP.HCM',
    loaiHinh: 'Full-time',
    hinhThucLamViec: 'Hybrid',
    ngayDang: daysAgo(4),
    luotXem: 294,
    trangThai: 'Đang tuyển',
    doUuTien: 3,
    nhanQuangCao: 'SUPER_HOT',
    maMua: buyVNG.maMua,
    maNTD: hrVNG.maNTD,
    maChiNhanh: ctyVNG.chiNhanhs[0].maChiNhanh,
    skills: ['Node.js', 'NestJS', 'TypeScript', 'MySQL', 'Docker'],
  });

  await createJobWithSkills({
    tenCongViec: 'Intern Frontend ReactJS / UI Engineer (VNG Fresher)',
    slug: 'intern-frontend-reactjs-ui-engineer-vng',
    moTa: '<p>Chương trình <strong>VNG Tech Fresher & Internship</strong> dành cho sinh viên năm cuối đam mê xây dựng sản phẩm Web hiện đại.</p><ul><li>Phát triển giao diện Web bằng ReactJS, TypeScript và Tailwind CSS dưới sự hướng dẫn của Mentor.</li><li>Tham gia dự án thật cùng đội ngũ sản phẩm VNG Digital Business.</li><li>Cơ hội trở thành nhân viên chính thức sau 3 tháng thực tập.</li></ul>',
    yeuCauCongViec:
      '<ul><li>Sinh viên năm 3, năm 4 ngành CNTT hoặc tương đương, làm việc tối thiểu 4 ngày/tuần.</li><li>Có nền tảng vững về HTML/CSS, JavaScript/TypeScript và đã từng làm đồ án với ReactJS.</li><li>Biết sử dụng Git và có tinh thần chủ động học hỏi.</li></ul>',
    phucLoi:
      '<ul><li>Trợ cấp thực tập <strong>6 - 10 triệu VNĐ/tháng</strong> + hỗ trợ ăn trưa, gửi xe.</li><li>Được đánh giá lên Junior ngay sau kỳ thực tập nếu đạt kết quả tốt.</li><li>Trải nghiệm môi trường làm việc chuẩn kỳ lân công nghệ.</li></ul>',
    mucLuongToiThieu: null,
    mucLuongToiDa: null,
    yeuCauKinhNghiem: 0,
    capBac: 'Intern',
    thanhPho: 'Hà Nội',
    loaiHinh: 'Part-time',
    hinhThucLamViec: 'Tại văn phòng',
    ngayDang: daysAgo(5),
    luotXem: 520,
    trangThai: 'Đang tuyển',
    maNTD: hrVNG.maNTD,
    maChiNhanh: ctyVNG.chiNhanhs[1].maChiNhanh,
    skills: ['ReactJS', 'TypeScript', 'Tailwind CSS', 'Git'],
  });

  // --- 2 JOBS CỦA SHOPEE VIETNAM ---
  const jobShopeeVue = await createJobWithSkills({
    tenCongViec: 'Middle Frontend Engineer (Vue.js / Seller Center)',
    slug: 'middle-frontend-engineer-vuejs-seller-center-shopee',
    moTa: '<p>Xây dựng hệ thống <strong>Shopee Seller Centre</strong> hỗ trợ hàng triệu nhà bán hàng tại Việt Nam và Đông Nam Á quản lý đơn hàng, livestream và quảng cáo.</p><ul><li>Phát triển các module phức tạp với <strong>Vue.js, TypeScript</strong> và kiến trúc Microfrontend.</li><li>Đảm bảo độ ổn định giao diện trong các sự kiện Mega Sale (9.9, 11.11, 12.12).</li><li>Phối hợp trực tiếp với team Product và Engineer tại Singapore.</li></ul>',
    yeuCauCongViec:
      '<ul><li>Từ <strong>2 - 4 năm kinh nghiệm</strong> với Vue.js hoặc ReactJS và TypeScript chuyên sâu.</li><li>Am hiểu trình duyệt, tối ưu hóa rendering danh sách dữ liệu lớn.</li><li>Giao tiếp tiếng Anh tốt trong môi trường đa quốc gia.</li></ul>',
    phucLoi:
      '<ul><li>Lương <strong>28 - 45 triệu VNĐ</strong> + Thưởng KPI và tháng 13.</li><li>Làm việc tại Saigon Centre Quận 1, pantry đồ ăn vặt miễn phí.</li><li>15 ngày phép năm và bảo hiểm sức khỏe quốc tế.</li></ul>',
    mucLuongToiThieu: 28000000,
    mucLuongToiDa: 45000000,
    yeuCauKinhNghiem: 2,
    capBac: 'Middle',
    thanhPho: 'TP.HCM',
    loaiHinh: 'Full-time',
    hinhThucLamViec: 'Tại văn phòng',
    ngayDang: daysAgo(2),
    lastRefreshedAt: hoursAgo(10),
    luotXem: 445,
    trangThai: 'Đang tuyển',
    doUuTien: 1,
    nhanQuangCao: 'BASIC',
    maMua: buyShopee.maMua,
    maNTD: hrShopee.maNTD,
    maChiNhanh: ctyShopee.chiNhanhs[0].maChiNhanh,
    skills: ['Vue.js', 'TypeScript', 'CI/CD', 'Git'],
  });

  await createJobWithSkills({
    tenCongViec: 'Senior Data & Python Backend Engineer (Search Platform)',
    slug: 'senior-data-python-backend-engineer-shopee',
    moTa: '<p>Phát triển hệ thống <strong>Search & Recommendation Pipeline</strong> xử lý dữ liệu hành vi người dùng theo thời gian thực tại Shopee.</p><ul><li>Xây dựng Data API & ETL service tốc độ cao bằng <strong>Python, Golang</strong> trên nền tảng GCP/Kubernetes.</li><li>Tối ưu truy vấn dữ liệu lớn với PostgreSQL, MongoDB và Redis.</li><li>Đảm bảo khả năng chịu tải gấp 10 lần bình thường trong các khung giờ Flash Sale.</li></ul>',
    yeuCauCongViec:
      '<ul><li>Từ <strong>4 năm kinh nghiệm</strong> Backend với Python hoặc Golang.</li><li>Thành thạo thiết kế hệ thống dữ liệu lớn, SQL/NoSQL và Docker/Kubernetes.</li><li>Tư duy phân tích hệ thống tốt, có kinh nghiệm E-commerce là lợi thế.</li></ul>',
    phucLoi:
      '<ul><li>Gói thu nhập <strong>45 - 70 triệu VNĐ</strong> (Thỏa thuận thêm cho ứng viên xuất sắc).</li><li>Cấp MacBook Pro và gói khám sức khỏe cao cấp.</li><li>Company Trip nước ngoài và các sự kiện văn hóa nội bộ sôi động.</li></ul>',
    mucLuongToiThieu: 45000000,
    mucLuongToiDa: 70000000,
    yeuCauKinhNghiem: 4,
    capBac: 'Senior',
    thanhPho: 'Hà Nội',
    loaiHinh: 'Full-time',
    hinhThucLamViec: 'Hybrid',
    ngayDang: daysAgo(3),
    luotXem: 378,
    trangThai: 'Đang tuyển',
    maNTD: hrShopee.maNTD,
    maChiNhanh: ctyShopee.chiNhanhs[1].maChiNhanh,
    skills: ['Python', 'Golang', 'PostgreSQL', 'Redis', 'GCP'],
  });

  // --- 2 JOBS CỦA NAB INNOVATION CENTRE ---
  const jobNABFullstack = await createJobWithSkills({
    tenCongViec: 'Senior Fullstack Software Engineer (React / Node.js / AWS)',
    slug: 'senior-fullstack-software-engineer-react-nodejs-aws-nab',
    moTa: '<p>Gia nhập squad Agile quốc tế xây dựng sản phẩm <strong>NAB Internet Banking</strong> phục vụ hơn 8 triệu khách hàng tại Úc.</p><ul><li>Phát triển Microfrontend bằng <strong>ReactJS & TypeScript</strong> kết hợp API bằng <strong>Node.js / NestJS</strong>.</li><li>Triển khai hạ tầng Serverless và Container trên <strong>AWS</strong> qua quy trình CI/CD tự động.</li><li>Thực hành TDD, Pair Programming và Code Quality theo chuẩn ngân hàng Úc.</li></ul>',
    yeuCauCongViec:
      '<ul><li>Từ <strong>4 năm kinh nghiệm</strong> phát triển Fullstack JavaScript/TypeScript (ReactJS & Node.js).</li><li>Có kinh nghiệm thực tế triển khai ứng dụng trên AWS (Lambda, ECS/EKS, RDS).</li><li>Giao tiếp tiếng Anh lưu loát để làm việc hàng ngày với Product Manager tại Melbourne.</li></ul>',
    phucLoi:
      '<ul><li>Mức lương <strong>50 - 75 triệu VNĐ</strong> (100% Gross, thưởng hiệu suất hàng năm).</li><li>Làm việc Hybrid linh hoạt, 20 ngày phép năm, văn hóa không OT.</li><li>Tài trợ học và thi chứng chỉ AWS qua chương trình NAB Cloud Guild.</li></ul>',
    mucLuongToiThieu: 50000000,
    mucLuongToiDa: 75000000,
    yeuCauKinhNghiem: 4,
    capBac: 'Senior',
    thanhPho: 'TP.HCM',
    loaiHinh: 'Full-time',
    hinhThucLamViec: 'Hybrid',
    ngayDang: daysAgo(2),
    luotXem: 590,
    trangThai: 'Đang tuyển',
    maNTD: hrNAB.maNTD,
    maChiNhanh: ctyNAB.chiNhanhs[0].maChiNhanh,
    skills: ['ReactJS', 'Node.js', 'TypeScript', 'AWS', 'CI/CD'],
  });

  await createJobWithSkills({
    tenCongViec: 'Middle Product UI/UX Designer & Design System Specialist',
    slug: 'middle-product-uiux-designer-design-system-nab',
    moTa: '<p>Thiết kế trải nghiệm người dùng cho các ứng dụng tài chính số của NAB, đảm bảo tính nhất quán trên toàn bộ Design System.</p><ul><li>Thực hiện User Research, Wireframe, Prototype tương tác và Usability Testing.</li><li>Xây dựng và mở rộng bộ thư viện Component Design System phối hợp chặt chẽ với Frontend ReactJS.</li><li>Đảm bảo tiêu chuẩn Accessibility (WCAG) cho sản phẩm ngân hàng quốc tế.</li></ul>',
    yeuCauCongViec:
      '<ul><li>Từ <strong>2 năm kinh nghiệm</strong> thiết kế sản phẩm Digital (Web/Mobile App).</li><li>Thành thạo Figma, tư duy Design Thinking và có hiểu biết về HTML/CSS/ReactJS.</li><li>Tiếng Anh giao tiếp tốt, có Portfolio trình bày rõ quá trình giải quyết bài toán UX.</li></ul>',
    phucLoi:
      '<ul><li>Thu nhập <strong>25 - 42 triệu VNĐ</strong> + Bảo hiểm cao cấp cho gia đình.</li><li>Môi trường quốc tế chuyên nghiệp tại Etown Central Quận 4 hoặc Hoàn Kiếm Hà Nội.</li><li>20 ngày nghỉ phép có lương mỗi năm.</li></ul>',
    mucLuongToiThieu: 25000000,
    mucLuongToiDa: 42000000,
    yeuCauKinhNghiem: 2,
    capBac: 'Middle',
    thanhPho: 'Hà Nội',
    loaiHinh: 'Full-time',
    hinhThucLamViec: 'Hybrid',
    ngayDang: daysAgo(4),
    luotXem: 275,
    trangThai: 'Đang tuyển',
    maNTD: hrNAB.maNTD,
    maChiNhanh: ctyNAB.chiNhanhs[1].maChiNhanh,
    skills: ['UI/UX Design', 'ReactJS', 'Agile/Scrum'],
  });

  // --- 2 JOBS CỦA VIETTEL SOLUTIONS ---
  const jobViettelJava = await createJobWithSkills({
    tenCongViec: 'Middle Java / Spring Boot Developer (Smart City Platform)',
    slug: 'middle-java-spring-boot-developer-smart-city-viettel',
    moTa: '<p>Phát triển nền tảng <strong>Điều hành Đô thị Thông minh (IOC)</strong> và Chính phủ số triển khai tại hơn 30 tỉnh thành trên cả nước.</p><ul><li>Thiết kế và xây dựng các dịch vụ Backend bằng <strong>Java Spring Boot</strong> tích hợp IoT và dữ liệu bản đồ số.</li><li>Tối ưu truy vấn dữ liệu lớn trên PostgreSQL và SQL Server.</li><li>Phối hợp triển khai hệ thống đóng gói qua Docker & Kubernetes lên hạ tầng Viettel Cloud.</li></ul>',
    yeuCauCongViec:
      '<ul><li>Từ <strong>2 - 3 năm kinh nghiệm</strong> lập trình Java Spring Boot.</li><li>Thành thạo PostgreSQL hoặc SQL Server, có kinh nghiệm làm việc với Docker, Git và CI/CD.</li><li>Tinh thần trách nhiệm cao, sẵn sàng xử lý các bài toán quy mô lớn.</li></ul>',
    phucLoi:
      '<ul><li>Mức lương <strong>25 - 42 triệu VNĐ</strong> + Thưởng các ngày lễ lớn và dự án trọng điểm.</li><li>Phụ cấp ăn trưa, điện thoại và chế độ nghỉ dưỡng hàng năm tại hệ thống resort cao cấp.</li></ul>',
    mucLuongToiThieu: 25000000,
    mucLuongToiDa: 42000000,
    yeuCauKinhNghiem: 2,
    capBac: 'Middle',
    thanhPho: 'Hà Nội',
    loaiHinh: 'Full-time',
    hinhThucLamViec: 'Tại văn phòng',
    ngayDang: daysAgo(3),
    luotXem: 318,
    trangThai: 'Đang tuyển',
    maNTD: hrViettel.maNTD,
    maChiNhanh: ctyViettel.chiNhanhs[0].maChiNhanh,
    skills: ['Java', 'Spring Boot', 'PostgreSQL', 'Docker'],
  });

  await createJobWithSkills({
    tenCongViec: 'Junior PHP / Laravel & Next.js Portal Developer',
    slug: 'junior-php-laravel-nextjs-portal-developer-viettel',
    moTa: '<p>Xây dựng hệ thống cổng thông tin doanh nghiệp và chuyển đổi số SME cho khách hàng tại khu vực Miền Trung.</p><ul><li>Phát triển backend API với <strong>PHP</strong> (Laravel) và giao diện hiện đại bằng Next.js.</li><li>Bảo trì, nâng cấp tính năng và tối ưu cơ sở dữ liệu MySQL, Redis.</li><li>Hỗ trợ kiểm thử và triển khai ứng dụng theo quy trình Agile/Scrum.</li></ul>',
    yeuCauCongViec:
      '<ul><li>Từ <strong>1 năm kinh nghiệm</strong> với PHP (Laravel) hoặc Next.js.</li><li>Hiểu rõ MySQL, RESTful API và quản lý mã nguồn với Git.</li><li>Ưu tiên ứng viên đang sinh sống hoặc sẵn sàng làm việc tại Đà Nẵng.</li></ul>',
    phucLoi:
      '<ul><li>Thu nhập <strong>14 - 22 triệu VNĐ</strong> + Lương tháng 13 và thưởng dự án.</li><li>Môi trường tập đoàn ổn định, lộ trình tăng bậc rõ ràng.</li></ul>',
    mucLuongToiThieu: 14000000,
    mucLuongToiDa: 22000000,
    yeuCauKinhNghiem: 1,
    capBac: 'Junior',
    thanhPho: 'Đà Nẵng',
    loaiHinh: 'Full-time',
    hinhThucLamViec: 'Tại văn phòng',
    ngayDang: daysAgo(5),
    luotXem: 240,
    trangThai: 'Đang tuyển',
    maNTD: hrViettel.maNTD,
    maChiNhanh: ctyViettel.chiNhanhs[1].maChiNhanh,
    skills: ['PHP', 'Next.js', 'MySQL', 'Redis', 'Git'],
  });

  // =====================================================================
  // F. ỨNG VIÊN & HỒ SƠ CV HYBRID (5 Ứng viên cốt lõi)
  // =====================================================================
  console.log('👩‍💻 Đang tạo 5 Ứng viên chuẩn Hybrid CV...');

  const createCandidate = async (params: {
    email: string;
    name: string;
    phone: string;
    dob: string;
    gender: 'Nam' | 'Nữ';
    expYears: number;
    title: string;
    address: string;
    personalLink?: string;
    bio: string;
    pdfName: string;
    pdfUrl: string;
    skills: Array<{ name: string; level: string }>;
    expItem?: {
      company: string;
      role: string;
      start: string;
      end: string | null;
      desc: string;
    };
    expItems?: Array<{
      company: string;
      role: string;
      start: string;
      end: string | null;
      desc: string;
    }>;
    eduItem: {
      school: string;
      major: string;
      start: string;
      end: string;
      gpa: string;
    };
    certs?: Array<{
      name: string;
      org: string;
      issuedAt: string;
      expiresAt?: string | null;
    }>;
    lang: { name: string; level: string };
    portfolioTitle?: string;
    portfolioDesc?: string;
    portfolioUrl?: string;
    portfolioItems?: Array<{
      title: string;
      desc: string;
      url: string;
    }>;
  }) => {
    const tk = await prisma.taiKhoan.create({
      data: {
        email: params.email,
        tenNguoiDung: params.name,
        matKhau: hashedPassword,
        sdt: params.phone,
        vaiTro: 'UNGVIEN',
        trangThai: 'HOATDONG',
        emailVerifiedAt: now,
        privacyConsentAt: now,
        aiDataConsentAt: now,
      },
    });
    const exps = params.expItems ?? (params.expItem ? [params.expItem] : []);
    const portfolios =
      params.portfolioItems ??
      (params.portfolioTitle
        ? [
            {
              title: params.portfolioTitle,
              desc: params.portfolioDesc ?? '',
              url: params.portfolioUrl ?? '',
            },
          ]
        : []);
    const certs = params.certs ?? [];

    const uv = await prisma.ungVien.create({
      data: {
        tenUngVien: params.name,
        ngaySinh: dateOnly(params.dob),
        gioiTinh: params.gender,
        soNamKinhNghiem: params.expYears,
        chuyenMon: params.title,
        cvUrl: params.pdfUrl,
        personalLink: params.personalLink ?? null,
        diaChi: params.address,
        trangThaiPortfolio: 'CONG_KHAI',
        gioiThieuBanThan: params.bio,
        loaiCvMacDinh: 'ONLINE',
        maTaiKhoan: tk.maTaiKhoan,
        kyNangs: {
          create: params.skills.map((s) => ({
            maKyNang: getSkillId(s.name),
            mucDo: s.level,
          })),
        },
        kinhNghiems: {
          create: exps.map((exp) => ({
            tenCongTy: exp.company,
            viTri: exp.role,
            ngayBatDau: dateOnly(exp.start),
            ngayKetThuc: exp.end ? dateOnly(exp.end) : null,
            moTaChiTiet: exp.desc,
          })),
        },
        hocVans: {
          create: {
            tenTruong: params.eduItem.school,
            nganhHoc: params.eduItem.major,
            ngayBatDau: dateOnly(params.eduItem.start),
            ngayTotNghiep: dateOnly(params.eduItem.end),
            gpa: params.eduItem.gpa,
          },
        },
        chungChis: certs.length
          ? {
              create: certs.map((cert) => ({
                tenChungChi: cert.name,
                toChucCap: cert.org,
                ngayCap: dateOnly(cert.issuedAt),
                ngayHetHan: cert.expiresAt ? dateOnly(cert.expiresAt) : null,
              })),
            }
          : undefined,
        ngoaiNgus: {
          create: {
            tenNgoaiNgu: params.lang.name,
            trinhDo: params.lang.level,
          },
        },
        portfolios: {
          create: portfolios.map((p) => ({
            tieuDe: p.title,
            moTa: p.desc,
            projectUrl: p.url,
          })),
        },
      },
    });
    const fileCv = await prisma.fileCv.create({
      data: {
        tenFile: params.pdfName,
        fileUrl: params.pdfUrl,
        maUngVien: uv.maUngVien,
      },
    });
    await prisma.ungVien.update({
      where: { maUngVien: uv.maUngVien },
      data: { maFileCvMacDinh: fileCv.maFileCv },
    });
    return { tk, uv, fileCv };
  };

  // Tài khoản Demo Ứng viên 100% hoàn thiện hồ sơ (Email thật của user)
  const candQuan = await createCandidate({
    email: 'lehcun1099@gmail.com',
    name: 'Lê Hùng Cường',
    phone: '0908112233',
    dob: '1999-09-10',
    gender: 'Nam',
    expYears: 4,
    title: 'Senior Frontend Developer (ReactJS / Next.js)',
    address: 'Quận Bình Thạnh, TP.HCM',
    personalLink: 'https://github.com/lehcuong-dev',
    bio: 'Kỹ sư Frontend với 4 năm kinh nghiệm xây dựng các ứng dụng Web thương mại điện tử & FinTech chịu tải cao, tối ưu Core Web Vitals và kiến trúc Next.js App Router.',
    pdfName: 'Le_Hung_Cuong_Senior_Frontend_CV.pdf',
    pdfUrl:
      'https://res.cloudinary.com/demo/raw/upload/v1/cv/nguyen-minh-quan-fe.pdf',
    skills: [
      { name: 'ReactJS', level: 'Thành thạo' },
      { name: 'Next.js', level: 'Thành thạo' },
      { name: 'TypeScript', level: 'Thành thạo' },
      { name: 'Tailwind CSS', level: 'Thành thạo' },
      { name: 'Node.js', level: 'Khá' },
      { name: 'Git', level: 'Thành thạo' },
    ],
    expItems: [
      {
        company: 'Tiki Engineering',
        role: 'Senior Frontend Engineer',
        start: '2023-03-01',
        end: null,
        desc: 'Phát triển hệ thống tìm kiếm sản phẩm phục vụ 500K+ lượt truy cập/ngày; tối ưu LCP giảm 35%.',
      },
      {
        company: 'Haravan Commerce',
        role: 'Frontend Developer (ReactJS)',
        start: '2021-07-01',
        end: '2023-02-28',
        desc: 'Xây dựng trang quản trị đơn hàng đa kênh và trình thiết kế giao diện kéo thả cho hơn 50.000 nhà bán hàng.',
      },
      {
        company: 'Sendo Technology',
        role: 'Junior Frontend Developer',
        start: '2020-06-01',
        end: '2021-06-30',
        desc: 'Phát triển các module chiến dịch Flash Sale và tối ưu hiệu năng hiển thị trên Mobile Web.',
      },
    ],
    eduItem: {
      school: 'Đại học Bách Khoa TP.HCM',
      major: 'Khoa học Máy tính',
      start: '2017-09-01',
      end: '2021-06-30',
      gpa: '3.55/4.0',
    },
    certs: [
      {
        name: 'AWS Certified Developer - Associate',
        org: 'Amazon Web Services',
        issuedAt: '2024-04-15',
        expiresAt: '2027-04-15',
      },
      {
        name: 'Meta Front-End Developer Professional',
        org: 'Coursera / Meta',
        issuedAt: '2023-01-20',
      },
    ],
    lang: { name: 'Tiếng Anh', level: 'IELTS 7.0' },
    portfolioItems: [
      {
        title: 'NextCommerce UI Kit & Performance Bench',
        desc: 'Bộ thư viện UI Component đạt chuẩn WCAG với Next.js 16 và Tailwind CSS v4.',
        url: 'https://github.com/lehcuong-dev/nextcommerce-ui',
      },
      {
        title: 'FinTech Realtime Payment Dashboard',
        desc: 'Bảng điều khiển theo dõi dòng tiền và đối soát giao dịch thời gian thực bằng React Query & WebSocket.',
        url: 'https://github.com/lehcuong-dev/fintech-dashboard',
      },
    ],
  });

  const candNam = await createCandidate({
    email: 'nam.pham.java@gmail.com',
    name: 'Phạm Hoàng Nam',
    phone: '0919223344',
    dob: '1997-08-22',
    gender: 'Nam',
    expYears: 5,
    title: 'Senior Java Backend & Microservices Engineer',
    address: 'Quận Cầu Giấy, Hà Nội',
    bio: 'Kỹ sư Backend chuyên sâu về Java Spring Boot, hệ thống thanh toán ngân hàng và tối ưu hiệu năng PostgreSQL/Redis.',
    pdfName: 'Pham_Hoang_Nam_Senior_Java_CV.pdf',
    pdfUrl:
      'https://res.cloudinary.com/demo/raw/upload/v1/cv/pham-hoang-nam-java.pdf',
    skills: [
      { name: 'Java', level: 'Thành thạo' },
      { name: 'Spring Boot', level: 'Thành thạo' },
      { name: 'PostgreSQL', level: 'Thành thạo' },
      { name: 'Docker', level: 'Khá' },
      { name: 'AWS', level: 'Khá' },
    ],
    expItem: {
      company: 'Techcombank Digital Factory',
      role: 'Senior Java Backend Developer',
      start: '2021-05-01',
      end: null,
      desc: 'Xây dựng Core API chuyển tiền nhanh 24/7 bằng Java Spring Boot & PostgreSQL.',
    },
    eduItem: {
      school: 'Đại học Công nghệ - ĐHQGHN',
      major: 'Kỹ thuật Phần mềm',
      start: '2015-09-01',
      end: '2019-06-30',
      gpa: '3.48/4.0',
    },
    certs: [
      {
        name: 'Oracle Certified Professional: Java SE 17 Developer',
        org: 'Oracle',
        issuedAt: '2023-09-10',
      },
    ],
    lang: { name: 'Tiếng Anh', level: 'TOEIC 820' },
    portfolioTitle: 'SpringFin Payment Microservices',
    portfolioDesc: 'Mẫu kiến trúc Idempotency Payment Gateway bằng Spring Boot.',
    portfolioUrl: 'https://github.com/nampham-java/springfin-gateway',
  });

  const candVy = await createCandidate({
    email: 'vy.tran.fullstack@gmail.com',
    name: 'Trần Thảo Vy',
    phone: '0938334455',
    dob: '2000-01-19',
    gender: 'Nữ',
    expYears: 2,
    title: 'Middle Fullstack Engineer (NestJS / ReactJS)',
    address: 'Quận 7, TP.HCM',
    bio: 'Kỹ sư Fullstack có nền tảng vững về TypeScript, NestJS, PostgreSQL và ReactJS.',
    pdfName: 'Tran_Thao_Vy_Fullstack_CV.pdf',
    pdfUrl:
      'https://res.cloudinary.com/demo/raw/upload/v1/cv/tran-thao-vy-fullstack.pdf',
    skills: [
      { name: 'TypeScript', level: 'Thành thạo' },
      { name: 'NestJS', level: 'Thành thạo' },
      { name: 'ReactJS', level: 'Thành thạo' },
      { name: 'PostgreSQL', level: 'Khá' },
      { name: 'Redis', level: 'Khá' },
    ],
    expItem: {
      company: 'Base.vn Enterprise SaaS',
      role: 'Fullstack Software Engineer',
      start: '2023-06-01',
      end: null,
      desc: 'Phát triển hệ thống quản trị công việc SaaS cho hơn 3.000 doanh nghiệp.',
    },
    eduItem: {
      school: 'Đại học FPT TP.HCM',
      major: 'Kỹ thuật Phần mềm',
      start: '2018-09-01',
      end: '2022-09-15',
      gpa: '3.62/4.0',
    },
    certs: [
      {
        name: 'AWS Certified Cloud Practitioner',
        org: 'Amazon Web Services',
        issuedAt: '2024-02-12',
      },
    ],
    lang: { name: 'Tiếng Anh', level: 'TOEIC 865' },
    portfolioTitle: 'ATS Workflow Tracker (Next.js + NestJS)',
    portfolioDesc: 'Ứng dụng Kanban quản lý tuyển dụng Fullstack TypeScript.',
    portfolioUrl: 'https://github.com/thaovy-dev/ats-workflow',
  });

  const candBao = await createCandidate({
    email: 'bao.le.qa@gmail.com',
    name: 'Lê Quốc Bảo',
    phone: '0949445566',
    dob: '2002-11-05',
    gender: 'Nam',
    expYears: 1,
    title: 'Junior QA Automation & Manual Tester',
    address: 'Quận Hải Châu, Đà Nẵng',
    bio: 'QA Engineer đạt chứng chỉ ISTQB Foundation, có kinh nghiệm viết Test Plan và Playwright E2E.',
    pdfName: 'Le_Quoc_Bao_QA_Tester_CV.pdf',
    pdfUrl:
      'https://res.cloudinary.com/demo/raw/upload/v1/cv/le-quoc-bao-tester.pdf',
    skills: [
      { name: 'Manual Testing', level: 'Thành thạo' },
      { name: 'Automation Test', level: 'Khá' },
      { name: 'Agile/Scrum', level: 'Thành thạo' },
      { name: 'Git', level: 'Khá' },
    ],
    expItem: {
      company: 'Enclave Đà Nẵng',
      role: 'QA Tester Intern / Junior',
      start: '2024-06-01',
      end: null,
      desc: 'Viết 250+ Test Case và xây dựng regression suite bằng Playwright.',
    },
    eduItem: {
      school: 'Đại học Duy Tân Đà Nẵng',
      major: 'Công nghệ Phần mềm',
      start: '2020-09-01',
      end: '2024-05-30',
      gpa: '3.71/4.0',
    },
    certs: [
      {
        name: 'ISTQB Certified Tester Foundation Level (CTFL)',
        org: 'ISTQB',
        issuedAt: '2024-08-01',
      },
    ],
    lang: { name: 'Tiếng Anh', level: 'TOEIC 740' },
    portfolioTitle: 'Playwright FinTech E2E Boilerplate',
    portfolioDesc: 'Bộ kịch bản kiểm thử tự động luồng thanh toán và đăng nhập.',
    portfolioUrl: 'https://github.com/baole-qa/playwright-fintech',
  });

  const candKiet = await createCandidate({
    email: 'kiet.dang.devops@gmail.com',
    name: 'Đặng Tuấn Kiệt',
    phone: '0977556677',
    dob: '1996-02-28',
    gender: 'Nam',
    expYears: 6,
    title: 'Lead DevOps / Cloud SRE Engineer (AWS & Kubernetes)',
    address: 'Quận Ba Đình, Hà Nội',
    bio: '6 năm kinh nghiệm thiết kế hạ tầng Cloud-Native AWS/GCP, Kubernetes và bảo mật DevSecOps.',
    pdfName: 'Dang_Tuan_Kiet_Lead_DevOps_CV.pdf',
    pdfUrl:
      'https://res.cloudinary.com/demo/raw/upload/v1/cv/dang-tuan-kiet-devops.pdf',
    skills: [
      { name: 'AWS', level: 'Thành thạo' },
      { name: 'Kubernetes', level: 'Thành thạo' },
      { name: 'Docker', level: 'Thành thạo' },
      { name: 'CI/CD', level: 'Thành thạo' },
      { name: 'Python', level: 'Khá' },
    ],
    expItem: {
      company: 'Momo Cloud Team',
      role: 'Senior SRE / DevOps Engineer',
      start: '2021-01-10',
      end: null,
      desc: 'Vận hành cụm AWS EKS phục vụ 200+ microservices với uptime 99.99%.',
    },
    eduItem: {
      school: 'Đại học Bách Khoa Hà Nội',
      major: 'Hệ thống Thông tin',
      start: '2014-09-01',
      end: '2019-06-30',
      gpa: '3.40/4.0',
    },
    certs: [
      {
        name: 'Certified Kubernetes Administrator (CKA)',
        org: 'Cloud Native Computing Foundation',
        issuedAt: '2023-11-18',
        expiresAt: '2026-11-18',
      },
    ],
    lang: { name: 'Tiếng Anh', level: 'TOEIC 850' },
    portfolioTitle: 'Multi-Region EKS GitOps Terraform',
    portfolioDesc: 'Hạ tầng AWS EKS đa vùng tự động hóa với ArgoCD & Terraform.',
    portfolioUrl: 'https://github.com/kietdang-sre/eks-gitops-terraform',
  });

  // =====================================================================
  // G. ĐƠN ỨNG TUYỂN + LỊCH PHỎNG VẤN GOOGLE MEET
  // =====================================================================
  console.log('📝 Đang tạo 10 Đơn ứng tuyển & Lịch phỏng vấn Google Meet...');

  const donMomo1 = await prisma.donXinViec.create({
    data: {
      maCongViec: jobMomoFrontend.maCongViec,
      maUngVien: candQuan.uv.maUngVien,
      maFileCv: candQuan.fileCv.maFileCv,
      trangThai: 'PHONG_VAN',
      ngayNop: daysAgo(2),
      fileCvUrl: candQuan.uv.cvUrl,
      chiTiet:
        '<p>Kính gửi anh Lê Hùng Cường, em có 4 năm kinh nghiệm ReactJS/Next.js và tối ưu Web Performance tại Tiki, rất mong được đồng hành cùng đội ngũ Super App MoMo.</p>',
      aiMatchScore: 91,
      aiAnalyzedAt: daysAgo(1),
      aiAnalysisJson: buildAiAnalysisJson({
        matchScore: 91,
        strengths: [
          'Khớp hoàn toàn stack ReactJS, Next.js, TypeScript và Tailwind CSS theo yêu cầu JD.',
          'Có 3 năm kinh nghiệm làm sản phẩm chịu tải lớn (500K+ lượt truy cập/ngày tại Tiki).',
          'Chủ động tối ưu LCP giảm 35% và thành thạo TanStack Query.',
        ],
        weaknesses: ['Chưa thể hiện rõ kinh nghiệm xây dựng Mini App trên nền tảng Mobile.'],
        summary: 'Ứng viên rất sáng giá cho vị trí Senior Frontend Engineer tại MoMo.',
        breakdown: { skillsScore: 95, experienceScore: 90, educationScore: 88, domainScore: 89 },
      }),
    },
  });

  await prisma.lichPhongVan.create({
    data: {
      maDon: donMomo1.maDon,
      thoiGian: daysAhead(2),
      linkMeeting: 'https://meet.google.com/momo-fe-quan-2026',
      trangThaiLich: 'Đã lên lịch',
    },
  });

  const donFPTJava = await prisma.donXinViec.create({
    data: {
      maCongViec: jobFPTJava.maCongViec,
      maUngVien: candNam.uv.maUngVien,
      maFileCv: candNam.fileCv.maFileCv,
      trangThai: 'PHONG_VAN',
      ngayNop: daysAgo(2),
      fileCvUrl: candNam.uv.cvUrl,
      chiTiet:
        '<p>Kính gửi team FPT Software, tôi có 5 năm kinh nghiệm làm Core Banking với Java Spring Boot và PostgreSQL.</p>',
      aiMatchScore: 94,
      aiAnalyzedAt: daysAgo(1),
      aiAnalysisJson: buildAiAnalysisJson({
        matchScore: 94,
        strengths: [
          '5 năm kinh nghiệm làm Java Spring Boot trong lĩnh vực Core Banking.',
          'Thành thạo PostgreSQL, Docker và AWS.',
        ],
        weaknesses: ['Cần trao đổi thêm về mức độ giao tiếp tiếng Nhật nếu onsite.'],
        summary: 'Ứng viên phù hợp xuất sắc cho dự án Global Banking.',
        breakdown: { skillsScore: 96, experienceScore: 95, educationScore: 90, domainScore: 93 },
      }),
    },
  });

  await prisma.lichPhongVan.create({
    data: {
      maDon: donFPTJava.maDon,
      thoiGian: daysAhead(3),
      linkMeeting: 'https://meet.google.com/fpt-java-nam-2026',
      trangThaiLich: 'Đã lên lịch',
    },
  });

  const donFPTTester = await prisma.donXinViec.create({
    data: {
      maCongViec: jobFPTTester.maCongViec,
      maUngVien: candBao.uv.maUngVien,
      maFileCv: candBao.fileCv.maFileCv,
      trangThai: 'PHONG_VAN',
      ngayNop: daysAgo(2),
      fileCvUrl: candBao.uv.cvUrl,
      chiTiet:
        '<p>Chào anh/chị HR FPT Đà Nẵng, em đã có chứng chỉ ISTQB CTFL và kinh nghiệm QA tại Enclave.</p>',
      aiMatchScore: 90,
      aiAnalyzedAt: daysAgo(1),
      aiAnalysisJson: buildAiAnalysisJson({
        matchScore: 90,
        strengths: [
          'Sở hữu chứng chỉ ISTQB Foundation và GPA 3.71/4.0.',
          'Có kinh nghiệm viết 250+ Test Case và Playwright Automation.',
        ],
        weaknesses: ['Kinh nghiệm dự án Enterprise còn ở mức Fresher.'],
        summary: 'Ứng viên Fresher QA cực kỳ tiềm năng tại khu vực Đà Nẵng.',
        breakdown: { skillsScore: 92, experienceScore: 86, educationScore: 94, domainScore: 88 },
      }),
    },
  });

  await prisma.lichPhongVan.create({
    data: {
      maDon: donFPTTester.maDon,
      thoiGian: daysAhead(4),
      linkMeeting: 'https://meet.google.com/fpt-qa-bao-2026',
      trangThaiLich: 'Đã lên lịch',
    },
  });

  await prisma.donXinViec.createMany({
    data: [
      {
        maCongViec: jobMomoFullstack.maCongViec,
        maUngVien: candVy.uv.maUngVien,
        maFileCv: candVy.fileCv.maFileCv,
        trangThai: 'DANG_XEM_XET',
        ngayNop: daysAgo(1),
        fileCvUrl: candVy.uv.cvUrl,
        aiMatchScore: 88,
        chiTiet: '<p>Em xin gửi CV ứng tuyển vị trí Middle Fullstack Engineer tại MoMo.</p>',
      },
      {
        maCongViec: jobMomoDevOps.maCongViec,
        maUngVien: candKiet.uv.maUngVien,
        maFileCv: candKiet.fileCv.maFileCv,
        trangThai: 'DANG_XEM_XET',
        ngayNop: daysAgo(1),
        fileCvUrl: candKiet.uv.cvUrl,
        aiMatchScore: 95,
        chiTiet: '<p>6 năm vận hành AWS EKS và Kubernetes cho hệ thống tài chính tải cao.</p>',
      },
      {
        maCongViec: jobNABFullstack.maCongViec,
        maUngVien: candVy.uv.maUngVien,
        maFileCv: candVy.fileCv.maFileCv,
        trangThai: 'DUOC_NHAN',
        ngayNop: daysAgo(2),
        fileCvUrl: candVy.uv.cvUrl,
        aiMatchScore: 92,
        chiTiet: '<p>Excited to apply for the Fullstack Software Engineer position at NAB.</p>',
      },
      {
        maCongViec: jobVNGNode.maCongViec,
        maUngVien: candBao.uv.maUngVien,
        maFileCv: candBao.fileCv.maFileCv,
        trangThai: 'BI_LOAI',
        ngayNop: daysAgo(4),
        fileCvUrl: candBao.uv.cvUrl,
        aiMatchScore: 45,
        chiTiet: '<p>Em xin ứng tuyển thử sức ở vị trí Backend Node.js tại VNG Cloud.</p>',
      },
      {
        maCongViec: jobShopeeVue.maCongViec,
        maUngVien: candQuan.uv.maUngVien,
        maFileCv: candQuan.fileCv.maFileCv,
        trangThai: 'DANG_XEM_XET',
        ngayNop: daysAgo(2),
        fileCvUrl: candQuan.uv.cvUrl,
        aiMatchScore: 84,
        chiTiet: '<p>Tôi có 3 năm kinh nghiệm Frontend E-commerce với React/TypeScript.</p>',
      },
      {
        maCongViec: jobViettelJava.maCongViec,
        maUngVien: candKiet.uv.maUngVien,
        maFileCv: candKiet.fileCv.maFileCv,
        trangThai: 'BI_LOAI',
        ngayNop: daysAgo(4),
        fileCvUrl: candKiet.uv.cvUrl,
        aiMatchScore: 52,
        chiTiet: '<p>Tôi ứng tuyển tham gia hạ tầng Smart City của Viettel Solutions.</p>',
      },
    ],
  });

  // =====================================================================
  // H. THEO DÕI CÔNG TY, LƯU TIN, ĐÁNH GIÁ & BÀI VIẾT CDN
  // =====================================================================
  console.log('⭐ Đang tạo Đánh giá, Theo dõi, Lưu tin & Bài viết CDN...');

  await prisma.theoDoiCongTy.createMany({
    data: [
      { maUngVien: candQuan.uv.maUngVien, maCongTy: ctyMomo.maCongTy },
      { maUngVien: candQuan.uv.maUngVien, maCongTy: ctyNAB.maCongTy },
      { maUngVien: candVy.uv.maUngVien, maCongTy: ctyMomo.maCongTy },
      { maUngVien: candVy.uv.maUngVien, maCongTy: ctyCodeGym.maCongTy },
      { maUngVien: candNam.uv.maUngVien, maCongTy: ctyFPT.maCongTy },
      { maUngVien: candKiet.uv.maUngVien, maCongTy: ctyVNG.maCongTy },
    ],
  });

  await prisma.congViecDaLuu.createMany({
    data: [
      { maUngVien: candQuan.uv.maUngVien, maCongViec: jobMomoFrontend.maCongViec },
      { maUngVien: candQuan.uv.maUngVien, maCongViec: jobShopeeVue.maCongViec },
      { maUngVien: candVy.uv.maUngVien, maCongViec: jobNABFullstack.maCongViec },
      { maUngVien: candNam.uv.maUngVien, maCongViec: jobFPTJava.maCongViec },
    ],
  });

  await prisma.danhGia.createMany({
    data: [
      {
        maNguoiDanhGia: tkHRFPT.maTaiKhoan,
        maDoiTuongDuocDanhGia: candNam.uv.maUngVien,
        loaiDoiTuong: 'UNGVIEN',
        maDonThamChieu: donFPTJava.maDon,
        rating: 4.8,
        tieuDe: 'Kiến trúc Microservices & Java Spring Boot xuất sắc',
        noiDung: 'Ứng viên có kinh nghiệm Core Banking vững chắc, giải quyết bài toán SQL rất thuyết phục.',
        ngayDanhGia: daysAgo(1),
        anDanh: false,
        diemChuyenMon: 5,
        diemThaiDo: 5,
        diemGiaiQuyetVanDe: 5,
        diemPhuHopVanHoa: 4,
        ketQuaDanhGia: 'DAT',
        chiaSeUngVien: true,
        trangThai: 'DA_DUYET',
      },
      {
        maNguoiDanhGia: candQuan.tk.maTaiKhoan,
        maDoiTuongDuocDanhGia: ctyMomo.maCongTy,
        loaiDoiTuong: 'CONGTY',
        rating: 4.8,
        tieuDe: 'Sản phẩm FinTech tác động lớn, đồng nghiệp giỏi và thân thiện',
        noiDung: 'Được trực tiếp phát triển tính năng cho 31 triệu người dùng, quy trình review code rất bài bản.',
        ngayDanhGia: daysAgo(3),
        anDanh: true,
        diemLuongPhucLoi: 5,
        diemDaoTao: 5,
        diemQuanLy: 5,
        diemVanHoa: 5,
        diemVanPhong: 4,
        khuyenLamViec: true,
        coOtTot: true,
        noiDungUuDiem: 'Lương thưởng rõ ràng, WFH linh hoạt 2 ngày/tuần.',
        noiDungCaiThien: 'Đợt chiến dịch lớn khối lượng công việc tăng cao.',
        trangThai: 'DA_DUYET',
      },
      {
        maNguoiDanhGia: candNam.tk.maTaiKhoan,
        maDoiTuongDuocDanhGia: ctyFPT.maCongTy,
        loaiDoiTuong: 'CONGTY',
        rating: 4.5,
        tieuDe: 'Cơ hội onsite quốc tế & tài trợ thi chứng chỉ Cloud miễn phí',
        noiDung: 'Campus Hòa Lạc hiện đại, đội ngũ sẵn sàng chia sẻ kinh nghiệm dự án lớn.',
        ngayDanhGia: daysAgo(4),
        anDanh: true,
        diemLuongPhucLoi: 4,
        diemDaoTao: 5,
        diemQuanLy: 4,
        diemVanHoa: 5,
        diemVanPhong: 5,
        khuyenLamViec: true,
        coOtTot: true,
        noiDungUuDiem: 'Bảo hiểm FPT Care tốt, ổn định và chuyên nghiệp.',
        noiDungCaiThien: 'Quy trình hành chính nhiều bước.',
        trangThai: 'DA_DUYET',
      },
      {
        maNguoiDanhGia: candVy.tk.maTaiKhoan,
        maDoiTuongDuocDanhGia: ctyNAB.maCongTy,
        loaiDoiTuong: 'CONGTY',
        rating: 4.9,
        tieuDe: 'Work-life balance hàng đầu, văn hóa Agile chuẩn Úc',
        noiDung: 'Không OT vô lý, 20 ngày phép năm và chương trình NAB Cloud Guild rất chất lượng.',
        ngayDanhGia: daysAgo(2),
        anDanh: true,
        diemLuongPhucLoi: 5,
        diemDaoTao: 5,
        diemQuanLy: 5,
        diemVanHoa: 5,
        diemVanPhong: 5,
        khuyenLamViec: true,
        coOtTot: true,
        noiDungUuDiem: 'Tiếng Anh cải thiện rõ rệt, môi trường văn minh.',
        noiDungCaiThien: 'Quy trình bảo mật ngân hàng yêu cầu tuân thủ chặt chẽ.',
        trangThai: 'DA_DUYET',
      },
      {
        maNguoiDanhGia: candKiet.tk.maTaiKhoan,
        maDoiTuongDuocDanhGia: ctyVNG.maCongTy,
        loaiDoiTuong: 'CONGTY',
        rating: 4.7,
        tieuDe: 'VNG Campus xịn xò, nhiều bài toán hệ thống chịu tải cực lớn',
        noiDung: 'Gym, hồ bơi miễn phí và được làm chủ hạ tầng hàng triệu kết nối.',
        ngayDanhGia: daysAgo(5),
        anDanh: true,
        diemLuongPhucLoi: 5,
        diemDaoTao: 4,
        diemQuanLy: 5,
        diemVanHoa: 5,
        diemVanPhong: 5,
        khuyenLamViec: true,
        coOtTot: true,
        noiDungUuDiem: 'Thu nhập 15-17 tháng lương, đồng nghiệp cực giỏi.',
        noiDungCaiThien: 'Di chuyển sang Quận 7 giờ cao điểm hơi đông.',
        trangThai: 'DA_DUYET',
      },
      {
        maNguoiDanhGia: candVy.tk.maTaiKhoan,
        maDoiTuongDuocDanhGia: ctyFPT.maCongTy,
        loaiDoiTuong: 'CONGTY',
        rating: 4.4,
        tieuDe: 'Trải nghiệm phỏng vấn chuyên nghiệp & quy trình rõ ràng',
        noiDung: 'Phản hồi nhanh sau phỏng vấn, có tài liệu hướng dẫn onboarding chi tiết.',
        ngayDanhGia: hoursAgo(5),
        anDanh: true,
        diemLuongPhucLoi: 4,
        diemDaoTao: 5,
        diemQuanLy: 4,
        diemVanHoa: 5,
        diemVanPhong: 4,
        khuyenLamViec: true,
        coOtTot: true,
        noiDungUuDiem: 'Đào tạo tốt, nhiều dự án nước ngoài.',
        noiDungCaiThien: 'Cần cập nhật thêm thông tin lương range rõ hơn.',
        trangThai: 'CHO_DUYET',
      },
      {
        maNguoiDanhGia: candBao.tk.maTaiKhoan,
        maDoiTuongDuocDanhGia: ctyShopee.maCongTy,
        loaiDoiTuong: 'CONGTY',
        rating: 2.2,
        tieuDe: 'Áp lực release cuối tháng cao, yêu cầu thay đổi liên tục',
        noiDung: 'Các đợt Mega Sale cần hỗ trợ kiểm thử ngoài giờ nhiều.',
        ngayDanhGia: daysAgo(2),
        anDanh: true,
        diemLuongPhucLoi: 3,
        diemDaoTao: 2,
        diemQuanLy: 2,
        diemVanHoa: 2,
        diemVanPhong: 3,
        khuyenLamViec: false,
        coOtTot: false,
        noiDungUuDiem: 'Pantry văn phòng phong phú.',
        noiDungCaiThien: 'Cần giảm áp lực release vào cuối tuần.',
        trangThai: 'DA_DUYET',
        biBaoCao: true,
        lyDoBaoCao: 'Đánh giá chưa phản ánh đúng chính sách nghỉ bù Mega Sale.',
        ngayBaoCao: daysAgo(1),
      },
    ],
  });

  await prisma.baiViet.createMany({
    data: [
      {
        tieuDe: 'Cách MoMo tối ưu Microfrontend phục vụ 31 triệu người dùng',
        anhBiaUrl:
          'https://res.cloudinary.com/dbvlsf9bi/image/upload/v1776325179/vng_st3yi1.jpg',
        noiDung:
          '<p>Chia sẻ kiến trúc triển khai ReactJS & Next.js kết hợp CDN giúp giảm độ trễ tải Mini App trên toàn quốc xuống dưới 400ms.</p>',
        ngayDang: daysAgo(3),
        maCongTy: ctyMomo.maCongTy,
      },
      {
        tieuDe: 'FPT Software đẩy mạnh đào tạo kỹ sư AI & Automotive toàn cầu',
        anhBiaUrl:
          'https://cdn.haitrieu.com/wp-content/uploads/2022/01/Logo-FPT.png',
        noiDung:
          '<p>Hơn 5.000 kỹ sư FPT Software hoàn thành chứng chỉ Cloud & Generative AI để đáp ứng nhu cầu chuyển đổi số từ Mỹ và Nhật Bản.</p>',
        ngayDang: daysAgo(2),
        maCongTy: ctyFPT.maCongTy,
      },
    ],
  });

  // =====================================================================
  // I. THÔNG BÁO & NHẬT KÝ HOẠT ĐỘNG
  // =====================================================================
  console.log('🔔 Đang tạo Thông báo & Audit Logs...');

  await prisma.thongBao.createMany({
    data: [
      {
        tieuDe: '✅ Doanh nghiệp CodeGym Đà Nẵng đã được xác thực KYB',
        noiDung:
          'Chúc mừng Nguyễn Văn Minh! Hồ sơ CodeGym Đà Nẵng (MST: 0401915847) đã sẵn sàng để đăng tin và sử dụng các tính năng nhà tuyển dụng.',
        trangThai: 'CHUA_DOC',
        duongDan: '/employer-dashboard',
        maTaiKhoan: tkHRCodeGym.maTaiKhoan,
      },
      {
        tieuDe: '📩 Ứng viên mới ứng tuyển vào MoMo',
        noiDung:
          'Ứng viên Lê Hùng Cường (lehcun1099@gmail.com) và Trần Thảo Vy vừa nộp hồ sơ cho các vị trí Engineering tại MoMo.',
        trangThai: 'CHUA_DOC',
        duongDan: '/applications',
        maTaiKhoan: tkHRCuong.maTaiKhoan,
      },
      {
        tieuDe: '📅 Lịch phỏng vấn mới từ MoMo',
        noiDung:
          'HR Lê Hùng Cường đã gửi lời mời phỏng vấn vị trí Senior Frontend Engineer qua Google Meet.',
        trangThai: 'CHUA_DOC',
        duongDan: `/my-jobs/applied?applicationId=${donMomo1.maDon}`,
        maTaiKhoan: candQuan.tk.maTaiKhoan,
      },
      {
        tieuDe: 'Nhận xét phỏng vấn từ FPT Software',
        noiDung:
          'FPT Software vừa chia sẻ nhận xét đánh giá (4.8/5 sao) cho vị trí Senior Java Backend Engineer.',
        trangThai: 'CHUA_DOC',
        duongDan: `/my-jobs/applied?applicationId=${donFPTJava.maDon}`,
        maTaiKhoan: candNam.tk.maTaiKhoan,
      },
      {
        tieuDe:
          'Tin tuyển dụng mới chờ duyệt: Middle Frontend Engineer (Next.js / TypeScript) - Chờ duyệt',
        noiDung: `FPT Software (${jobFptPending.tenCongViec}) đang chờ Quản trị viên kiểm duyệt trước khi hiển thị công khai.`,
        trangThai: 'CHUA_DOC',
        duongDan: '/admin/jobs',
        maTaiKhoan: tkAdmin.maTaiKhoan,
      },
      {
        tieuDe: 'Đánh giá công ty mới chờ duyệt: FPT Software',
        noiDung:
          'Có bài đánh giá mới (4.4/5 sao) dành cho FPT Software đang chờ Quản trị viên kiểm duyệt tại mục Kiểm duyệt đánh giá.',
        trangThai: 'CHUA_DOC',
        duongDan: '/admin/reviews',
        maTaiKhoan: tkAdmin.maTaiKhoan,
      },
    ],
  });

  await seedAuditLogs(prisma, tkAdmin.maTaiKhoan, {
    codegymAccountId: tkHRCodeGym.maTaiKhoan,
    fptHrAccountId: tkHRFPT.maTaiKhoan,
    vngHrAccountId: tkHRVNG.maTaiKhoan,
    momoHrAccountId: tkHRCuong.maTaiKhoan,
    candidateVyAccountId: candVy.tk.maTaiKhoan,
    candidateQuanAccountId: candQuan.tk.maTaiKhoan,
    sampleJobId: jobFPTJava.maCongViec,
    sampleApplicationId: donMomo1.maDon,
  });

  console.log('');
  console.log('🎉 SEED THÀNH CÔNG!');
  console.log('   - 7 Công ty CDN: CodeGym Đà Nẵng, FPT Software, VNG, MoMo (Diamond + Spotlight), Shopee Vietnam, NAB, Viettel Solutions');
  console.log('   - Tài khoản Demo Ứng viên (100% CV): lehcun1099@gmail.com | Mật khẩu: 123456');
  console.log('   - Tài khoản Demo Nhà tuyển dụng (MoMo OWNER): lehcuong2907@gmail.com | Mật khẩu: 123456');
  console.log('   - Tài khoản Admin: admin@viecngon.vn | Mật khẩu: 123456');
  console.log('   - 16 Tin tuyển dụng với ngày đăng mới & hạn hiển thị 90 ngày tới');
}

main()
  .catch((error: unknown) => {
    console.error('❌ Lỗi trong quá trình Seed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
