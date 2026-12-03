import { PrismaClient } from '@prisma/client';

/**
 * Tạo công ty & tin tuyển dụng test cho Nhà tuyển dụng lehcuongthcs@gmail.com.
 * Tài khoản Nhà tuyển dụng: lehcuongthcs@gmail.com / 123456
 */
export async function seedStatusFlowScenarios(
  prisma: PrismaClient,
  hashedPassword: string,
): Promise<void> {
  console.log(
    '🧪 Đang tạo dữ liệu Công ty & Tin tuyển dụng cho HR lehcuongthcs@gmail.com...',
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

  const skills = await prisma.kyNang.findMany({
    where: {
      tenKyNang: {
        in: ['NestJS', 'Next.js', 'TypeScript', 'ReactJS', 'Docker', 'SQL Server'],
      },
    },
  });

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
        moTa: `<p>Vị trí <strong>${params.title}</strong> tại ViecNgon Tech Labs phục vụ kiểm thử quy trình tuyển dụng.</p>`,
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

  // 3. Tạo 6 Job cho ViecNgon Tech Labs
  await createScenarioJob({
    title: '[Test 1 - Đã ứng tuyển] Senior NestJS Backend Engineer',
    slug: 'test-1-senior-nestjs-backend-engineer',
    minSalary: 30000000,
    maxSalary: 45000000,
    level: 'Senior',
    workModel: 'Hybrid',
    daysBack: 1,
  });
  await createScenarioJob({
    title: '[Test 2 - Đang xem xét] Fullstack Next.js & TypeScript Developer',
    slug: 'test-2-fullstack-nextjs-typescript-developer',
    minSalary: 28000000,
    maxSalary: 42000000,
    level: 'Middle',
    workModel: 'Hybrid',
    daysBack: 2,
  });
  await createScenarioJob({
    title: '[Test 3 - Phỏng vấn] Lead Cloud & DevOps Engineer',
    slug: 'test-3-lead-cloud-devops-engineer',
    minSalary: 45000000,
    maxSalary: 65000000,
    level: 'Lead',
    workModel: 'Tại văn phòng',
    daysBack: 3,
  });
  await createScenarioJob({
    title: '[Test 4 - Trúng tuyển] Staff Frontend Architect (React 19)',
    slug: 'test-4-staff-frontend-architect-react-19',
    minSalary: 50000000,
    maxSalary: 70000000,
    level: 'Senior',
    workModel: 'Remote',
    daysBack: 4,
  });
  await createScenarioJob({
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
}
