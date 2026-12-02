import { PrismaClient } from '@prisma/client';

/**
 * Tạo bộ dữ liệu kịch bản test thủ công cho luồng:
 * - State machine chuyển trạng thái đơn ứng tuyển (1 chiều + khóa kết thúc)
 * - Gửi email thật tới ứng viên khi chốt DUOC_NHAN / BI_LOAI
 * - Thanh tiến trình 4 bước (ApplicationTracker) phía Ứng viên
 *
 * Tài khoản:
 * - Ứng viên: lehcun1099@gmail.com / 123456
 * - Nhà tuyển dụng: lehcuongthcs@gmail.com / 123456
 */
export async function seedStatusFlowScenarios(
  prisma: PrismaClient,
  hashedPassword: string,
): Promise<void> {
  console.log(
    '🧪 Đang tạo dữ liệu kịch bản test thủ công (lehcun1099@gmail.com & lehcuongthcs@gmail.com)...',
  );

  const now = new Date();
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

  // 1. Tạo Công ty & Chi nhánh cho HR lehcuongthcs@gmail.com
  const ctyTest = await prisma.congTy.create({
    data: {
      tenCongTy: 'ViecNgon Tech Labs',
      tenPhapLy: 'Công ty TNHH Công nghệ ViecNgon Labs',
      slug: 'viecngon-tech-labs',
      website: 'https://viecngo.id.vn',
      thanhPho: 'TP.HCM',
      diaChi: 'Tầng 12, Tòa nhà Innovation, Quận 1, TP.HCM',
      moHinhCongTy: 'Product',
      linhVuc: 'Nền tảng Tuyển dụng & AI',
      quyMo: '100-250 nhân viên',
      quocGia: 'Việt Nam',
      thoiGianLamViec: 'Thứ 2 - Thứ 6',
      chinhSachOT: 'Linh hoạt / Có lương OT',
      moTa: '<p><strong>ViecNgon Tech Labs</strong> phát triển nền tảng kết nối nhân tài IT thông minh ứng dụng AI.</p>',
      chiNhanhs: {
        create: [
          {
            thanhPho: 'TP.HCM',
            diaChi: 'Tầng 12, Tòa nhà Innovation, Quận 1, TP.HCM',
          },
          {
            thanhPho: 'Hà Nội',
            diaChi: 'Tầng 8, Tòa nhà Discovery Complex, Cầu Giấy, Hà Nội',
          },
        ],
      },
    },
    include: { chiNhanhs: true },
  });

  // 2. Tài khoản Nhà tuyển dụng: lehcuongthcs@gmail.com
  const tkHRTest = await prisma.taiKhoan.create({
    data: {
      email: 'lehcuongthcs@gmail.com',
      tenNguoiDung: 'Lê Hùng Cường (HR)',
      matKhau: hashedPassword,
      sdt: '0901112233',
      vaiTro: 'NHATUYENDUNG',
      trangThai: 'HOATDONG',
      emailVerifiedAt: now,
    },
  });

  const hrTest = await prisma.nhaTuyenDung.create({
    data: {
      hoTen: 'Lê Hùng Cường (HR)',
      chucVu: 'Tech Lead & Talent Partner',
      soDienThoai: '0901112233',
      vaiTroTrongCongTy: 'OWNER',
      maCongTy: ctyTest.maCongTy,
      maTaiKhoan: tkHRTest.maTaiKhoan,
    },
  });

  // 3. Tài khoản Ứng viên: lehcun1099@gmail.com (Hồ sơ đầy đủ >= 70% để nộp CV trực tiếp)
  const tkUVTest = await prisma.taiKhoan.create({
    data: {
      email: 'lehcun1099@gmail.com',
      tenNguoiDung: 'Lê Hùng Cường (Ứng viên)',
      matKhau: hashedPassword,
      sdt: '0909998877',
      vaiTro: 'UNGVIEN',
      trangThai: 'HOATDONG',
      emailVerifiedAt: now,
    },
  });

  const uvTest = await prisma.ungVien.create({
    data: {
      maTaiKhoan: tkUVTest.maTaiKhoan,
      tenUngVien: 'Lê Hùng Cường',
      ngaySinh: new Date('1999-09-10'),
      gioiTinh: 'Nam',
      soNamKinhNghiem: 4,
      chuyenMon: 'Senior Fullstack Engineer (NestJS / Next.js)',
      diaChi: 'Quận 1, TP.HCM',
      trangThaiPortfolio: 'Public',
      cvUrl: 'https://res.cloudinary.com/demo/raw/upload/v1/cv/lehcun-cv.pdf',
      loaiCvMacDinh: 'ONLINE',
      gioiThieuBanThan:
        '<p>Kỹ sư phần mềm Fullstack với hơn <strong>4 năm kinh nghiệm</strong> phát triển hệ thống NestJS, Next.js, SQL Server và Docker.</p>',
      danhSachFileCv: {
        create: [
          {
            tenFile: 'LeHungCuong_Senior_Fullstack_CV.pdf',
            fileUrl:
              'https://res.cloudinary.com/demo/raw/upload/v1/cv/lehcun-cv.pdf',
          },
        ],
      },
      kinhNghiems: {
        create: [
          {
            tenCongTy: 'ViecNgon Engineering',
            viTri: 'Senior Fullstack Developer',
            ngayBatDau: new Date('2023-03-01'),
            ngayKetThuc: null,
            moTaChiTiet:
              '<ul><li>Thiết kế kiến trúc Monorepo NestJS 11 + Next.js 16 + SQL Server.</li><li>Tích hợp AI CV Parsing và tối ưu truy vấn Prisma ORM.</li></ul>',
          },
          {
            tenCongTy: 'FinTech Solutions VN',
            viTri: 'Backend Developer (Node.js / TypeScript)',
            ngayBatDau: new Date('2021-06-01'),
            ngayKetThuc: new Date('2023-02-28'),
            moTaChiTiet:
              '<ul><li>Xây dựng API thanh toán và hệ thống thông báo thời gian thực.</li></ul>',
          },
        ],
      },
      hocVans: {
        create: [
          {
            tenTruong: 'Đại học Công nghệ Thông tin (UIT)',
            nganhHoc: 'Kỹ thuật Phần mềm',
            ngayBatDau: new Date('2017-09-01'),
            ngayTotNghiep: new Date('2021-06-30'),
            gpa: '3.65/4.0',
          },
        ],
      },
    },
    include: { danhSachFileCv: true },
  });

  if (uvTest.danhSachFileCv[0]) {
    await prisma.ungVien.update({
      where: { maUngVien: uvTest.maUngVien },
      data: { maFileCvMacDinh: uvTest.danhSachFileCv[0].maFileCv },
    });
  }

  const skills = await prisma.kyNang.findMany({
    where: {
      tenKyNang: {
        in: ['NestJS', 'Next.js', 'TypeScript', 'ReactJS', 'Docker', 'SQL Server'],
      },
    },
  });
  if (skills.length > 0) {
    await prisma.ungVienKyNang.createMany({
      data: skills.map((s) => ({
        maUngVien: uvTest.maUngVien,
        maKyNang: s.maKyNang,
        mucDo: 'Thành thạo',
      })),
    });
  }

  const skillIds = skills.slice(0, 4).map((s) => ({ maKyNang: s.maKyNang }));

  const createScenarioJob = async (params: {
    title: string;
    slug: string;
    minSalary: number;
    maxSalary: number;
    level: string;
    workModel: string;
    daysBack: number;
  }) =>
    prisma.congViec.create({
      data: {
        tenCongViec: params.title,
        slug: params.slug,
        moTa: `<p>Vị trí <strong>${params.title}</strong> tại ViecNgon Tech Labs phục vụ kiểm thử toàn bộ quy trình tuyển dụng.</p>`,
        yeuCauCongViec:
          '<ul><li>Kinh nghiệm thực chiến với TypeScript, NestJS/Next.js và cơ sở dữ liệu quan hệ.</li></ul>',
        phucLoi:
          '<ul><li>Lương cạnh tranh, thưởng KPI quý, bảo hiểm sức khỏe cao cấp.</li></ul>',
        mucLuongToiThieu: params.minSalary,
        mucLuongToiDa: params.maxSalary,
        yeuCauKinhNghiem: 3,
        capBac: params.level,
        thanhPho: 'TP.HCM',
        loaiHinh: 'Full-time',
        hinhThucLamViec: params.workModel,
        ngayDang: daysAgo(params.daysBack),
        lastRefreshedAt: daysAgo(params.daysBack),
        ngayHetHan: daysAhead(30),
        luotXem: 120,
        trangThai: 'Đang tuyển',
        doUuTien: 2,
        maNTD: hrTest.maNTD,
        maChiNhanh: ctyTest.chiNhanhs[0].maChiNhanh,
        ...(skillIds.length > 0
          ? { congViecKyNangs: { create: skillIds } }
          : {}),
      },
    });

  // 4. Tạo 6 Job + 5 đơn ứng tuyển phủ đủ mọi trạng thái + 1 Job chưa nộp
  const job1 = await createScenarioJob({
    title: '[Test 1 - Đã ứng tuyển] Senior NestJS Backend Engineer',
    slug: 'test-1-senior-nestjs-backend-engineer',
    minSalary: 30000000,
    maxSalary: 45000000,
    level: 'Senior',
    workModel: 'Hybrid',
    daysBack: 1,
  });
  const job2 = await createScenarioJob({
    title: '[Test 2 - Đang xem xét] Fullstack Next.js & TypeScript Developer',
    slug: 'test-2-fullstack-nextjs-typescript-developer',
    minSalary: 28000000,
    maxSalary: 42000000,
    level: 'Middle',
    workModel: 'Hybrid',
    daysBack: 2,
  });
  const job3 = await createScenarioJob({
    title: '[Test 3 - Phỏng vấn] Lead Cloud & DevOps Engineer',
    slug: 'test-3-lead-cloud-devops-engineer',
    minSalary: 45000000,
    maxSalary: 65000000,
    level: 'Lead',
    workModel: 'Tại văn phòng',
    daysBack: 3,
  });
  const job4 = await createScenarioJob({
    title: '[Test 4 - Trúng tuyển] Staff Frontend Architect (React 19)',
    slug: 'test-4-staff-frontend-architect-react-19',
    minSalary: 50000000,
    maxSalary: 70000000,
    level: 'Senior',
    workModel: 'Remote',
    daysBack: 4,
  });
  const job5 = await createScenarioJob({
    title: '[Test 5 - Chưa phù hợp] QA Automation Engineer (Playwright)',
    slug: 'test-5-qa-automation-engineer-playwright',
    minSalary: 20000000,
    maxSalary: 32000000,
    level: 'Middle',
    workModel: 'Hybrid',
    daysBack: 5,
  });
  await createScenarioJob({
    title: '[Test 6 - Chưa nộp] Senior Golang Microservices Engineer',
    slug: 'test-6-senior-golang-microservices-engineer',
    minSalary: 38000000,
    maxSalary: 55000000,
    level: 'Senior',
    workModel: 'Hybrid',
    daysBack: 0,
  });

  await prisma.donXinViec.createMany({
    data: [
      {
        maCongViec: job1.maCongViec,
        maUngVien: uvTest.maUngVien,
        trangThai: 'CHO_DUYET',
        ngayNop: daysAgo(1),
        fileCvUrl: uvTest.cvUrl,
        chiTiet:
          '<p>Em xin ứng tuyển vị trí Senior NestJS Backend Engineer (kịch bản 1 - Đã ứng tuyển).</p>',
        aiMatchScore: 92,
      },
      {
        maCongViec: job2.maCongViec,
        maUngVien: uvTest.maUngVien,
        trangThai: 'DANG_XEM_XET',
        ngayNop: daysAgo(2),
        fileCvUrl: uvTest.cvUrl,
        chiTiet:
          '<p>Em xin ứng tuyển vị trí Fullstack Next.js (kịch bản 2 - Đang xem xét).</p>',
        aiMatchScore: 89,
      },
      {
        maCongViec: job4.maCongViec,
        maUngVien: uvTest.maUngVien,
        trangThai: 'DUOC_NHAN',
        ngayNop: daysAgo(4),
        fileCvUrl: uvTest.cvUrl,
        chiTiet:
          '<p>Em xin ứng tuyển vị trí Staff Frontend Architect (kịch bản 4 - Trúng tuyển).</p>',
        aiMatchScore: 95,
      },
      {
        maCongViec: job5.maCongViec,
        maUngVien: uvTest.maUngVien,
        trangThai: 'BI_LOAI',
        ngayNop: daysAgo(5),
        fileCvUrl: uvTest.cvUrl,
        chiTiet:
          '<p>Em xin ứng tuyển vị trí QA Automation Engineer (kịch bản 5 - Chưa phù hợp).</p>',
        aiMatchScore: 68,
      },
    ],
  });

  // Tạo đơn PHONG_VAN kèm lịch phỏng vấn để test ngay kịch bản Phỏng vấn -> Trúng tuyển + Email
  const donPhongVan = await prisma.donXinViec.create({
    data: {
      maCongViec: job3.maCongViec,
      maUngVien: uvTest.maUngVien,
      trangThai: 'PHONG_VAN',
      ngayNop: daysAgo(3),
      fileCvUrl: uvTest.cvUrl,
      chiTiet:
        '<p>Em xin ứng tuyển vị trí Lead Cloud & DevOps Engineer (kịch bản 3 - Phỏng vấn).</p>',
      aiMatchScore: 90,
    },
  });

  await prisma.lichPhongVan.create({
    data: {
      maDon: donPhongVan.maDon,
      thoiGian: daysAhead(2),
      hinhThuc: 'ONLINE',
      linkMeeting: 'https://meet.google.com/viecngon-test-demo',
      trangThaiLich: 'Đã lên lịch',
      ghiChu: 'Phỏng vấn kỹ thuật vòng 1 cùng Tech Lead ViecNgon Tech Labs',
    },
  });
}
