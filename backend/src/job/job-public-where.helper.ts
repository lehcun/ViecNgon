import { Prisma } from '@prisma/client';
import { canonicalCityKey } from 'src/company/company.mapper';
import { GetJobsFilterDto } from './dto/get-jobs-filter.dto';
import { SearchJobsDto } from './dto/search-jobs.dto';

const SALARY_RANGE_MAP: Record<string, Prisma.CongViecWhereInput> = {
  UNDER_10: {
    OR: [
      { mucLuongToiDa: { lte: 10000000, gt: 0 } },
      {
        AND: [
          { mucLuongToiDa: null },
          { mucLuongToiThieu: { lte: 10000000, gt: 0 } },
        ],
      },
    ],
  },
  '10_20': {
    OR: [
      {
        AND: [
          { mucLuongToiThieu: { lte: 20000000 } },
          { mucLuongToiDa: { gte: 10000000 } },
        ],
      },
      {
        AND: [
          { mucLuongToiThieu: null },
          { mucLuongToiDa: { gte: 10000000, lte: 20000000 } },
        ],
      },
      {
        AND: [
          { mucLuongToiDa: null },
          { mucLuongToiThieu: { gte: 10000000, lte: 20000000 } },
        ],
      },
    ],
  },
  '20_30': {
    OR: [
      {
        AND: [
          { mucLuongToiThieu: { lte: 30000000 } },
          { mucLuongToiDa: { gte: 20000000 } },
        ],
      },
      {
        AND: [
          { mucLuongToiThieu: null },
          { mucLuongToiDa: { gte: 20000000, lte: 30000000 } },
        ],
      },
      {
        AND: [
          { mucLuongToiDa: null },
          { mucLuongToiThieu: { gte: 20000000, lte: 30000000 } },
        ],
      },
    ],
  },
  OVER_30: {
    OR: [
      { mucLuongToiDa: { gte: 30000000 } },
      { mucLuongToiThieu: { gte: 30000000 } },
    ],
  },
};

function appendSalaryFilter(
  andConditions: Prisma.CongViecWhereInput[],
  filters: SearchJobsDto | GetJobsFilterDto,
) {
  const { mucLuongMin, mucLuongMax, salaryRange, negotiable } =
    filters as SearchJobsDto;
  const legacySalary = (filters as GetJobsFilterDto).mucLuong;

  if (negotiable || salaryRange === 'NEGOTIABLE') {
    andConditions.push({
      OR: [
        { mucLuongToiThieu: null, mucLuongToiDa: null },
        { mucLuongToiDa: { lte: 0 } },
      ],
    });
    return;
  }

  if (salaryRange && SALARY_RANGE_MAP[salaryRange]) {
    andConditions.push(SALARY_RANGE_MAP[salaryRange]);
    return;
  }

  if (mucLuongMin !== undefined || mucLuongMax !== undefined) {
    if (mucLuongMin !== undefined) {
      andConditions.push({
        OR: [
          { mucLuongToiDa: { gte: Number(mucLuongMin) } },
          { mucLuongToiThieu: { gte: Number(mucLuongMin) } },
        ],
      });
    }
    if (mucLuongMax !== undefined) {
      andConditions.push({
        OR: [
          { mucLuongToiThieu: { lte: Number(mucLuongMax) } },
          { mucLuongToiDa: { lte: Number(mucLuongMax) } },
        ],
      });
    }
    return;
  }

  if (legacySalary) {
    andConditions.push({
      OR: [
        { mucLuongToiDa: { gte: Number(legacySalary) } },
        { mucLuongToiThieu: { gte: Number(legacySalary) } },
      ],
    });
  }
}

export function buildPublicJobsWhere(
  filters: SearchJobsDto | GetJobsFilterDto,
  now: Date,
): Prisma.CongViecWhereInput {
  const {
    keyword,
    thanhPho,
    loaiHinh,
    hinhThucLamViec,
    capBac,
    yeuCauKinhNghiem,
    skills,
    moHinhCongTy,
    postedWithin,
  } = filters as SearchJobsDto;

  const andConditions: Prisma.CongViecWhereInput[] = [
    { deletedAt: null },
    {
      OR: [
        { trangThai: 'DA_DUYET' },
        { trangThai: 'Đang tuyển' },
        { trangThai: 'ACTIVE' },
      ],
    },
    { OR: [{ ngayHetHan: null }, { ngayHetHan: { gte: now } }] },
  ];

  if (keyword?.trim()) {
    const kw = keyword.trim();
    andConditions.push({
      OR: [
        { tenCongViec: { contains: kw } },
        { nhaTuyenDung: { congTy: { tenCongTy: { contains: kw } } } },
        {
          congViecKyNangs: {
            some: { kyNang: { tenKyNang: { contains: kw } } },
          },
        },
      ],
    });
  }

  if (thanhPho?.trim()) {
    const cityKey = canonicalCityKey(thanhPho.trim());
    if (cityKey === 'hcm') {
      andConditions.push({
        OR: [
          { thanhPho: { contains: 'Hồ Chí Minh' } },
          { thanhPho: { contains: 'HCM' } },
        ],
      });
    } else if (cityKey === 'hanoi') {
      andConditions.push({
        OR: [
          { thanhPho: { contains: 'Hà Nội' } },
          { thanhPho: { contains: 'Ha Noi' } },
        ],
      });
    } else if (cityKey === 'danang') {
      andConditions.push({
        OR: [
          { thanhPho: { contains: 'Đà Nẵng' } },
          { thanhPho: { contains: 'Da Nang' } },
        ],
      });
    } else {
      andConditions.push({ thanhPho: { contains: thanhPho.trim() } });
    }
  }
  if (loaiHinh?.trim()) {
    andConditions.push({ loaiHinh: { contains: loaiHinh.trim() } });
  }
  if (hinhThucLamViec?.trim()) {
    andConditions.push({
      hinhThucLamViec: { contains: hinhThucLamViec.trim() },
    });
  }
  if (capBac?.trim()) {
    andConditions.push({ capBac: { contains: capBac.trim() } });
  }

  if (yeuCauKinhNghiem !== undefined && yeuCauKinhNghiem !== null) {
    const expNum = Number(yeuCauKinhNghiem);
    if (!Number.isNaN(expNum)) {
      andConditions.push(
        expNum === 0
          ? { OR: [{ yeuCauKinhNghiem: null }, { yeuCauKinhNghiem: 0 }] }
          : { yeuCauKinhNghiem: { gte: expNum } },
      );
    }
  }

  if (skills?.trim()) {
    const parsedSkills = skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);
    if (parsedSkills.length > 0) {
      andConditions.push({
        OR: parsedSkills.map((skillName) => ({
          congViecKyNangs: {
            some: { kyNang: { tenKyNang: { contains: skillName } } },
          },
        })),
      });
    }
  }

  if (moHinhCongTy?.trim()) {
    andConditions.push({
      nhaTuyenDung: {
        congTy: { moHinhCongTy: { contains: moHinhCongTy.trim() } },
      },
    });
  }

  if (postedWithin === '24h' || postedWithin === '7d' || postedWithin === '30d') {
    const days = postedWithin === '24h' ? 1 : postedWithin === '7d' ? 7 : 30;
    const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    andConditions.push({ ngayDang: { gte: cutoff } });
  }

  appendSalaryFilter(andConditions, filters);
  return { AND: andConditions };
}
