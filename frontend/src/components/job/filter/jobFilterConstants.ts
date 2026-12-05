import type { SearchJobsQuery } from "@viecngon/types";

export const LEVELS = [
  { label: "Intern", value: "Intern" },
  { label: "Fresher", value: "Fresher" },
  { label: "Junior", value: "Junior" },
  { label: "Middle", value: "Middle" },
  { label: "Senior", value: "Senior" },
  { label: "Lead", value: "Lead" },
  { label: "Manager", value: "Manager" },
];

export const WORK_MODELS = [
  { label: "Tại văn phòng", value: "Tại văn phòng" },
  { label: "Remote", value: "Remote" },
  { label: "Hybrid", value: "Hybrid" },
];

export const SALARY_RANGES = [
  { label: "Dưới 10 triệu", value: "UNDER_10" },
  { label: "10 - 20 triệu", value: "10_20" },
  { label: "20 - 30 triệu", value: "20_30" },
  { label: "Trên 30 triệu", value: "OVER_30" },
  { label: "Thỏa thuận", value: "NEGOTIABLE" },
];

export const EXPERIENCES = [
  { label: "Không yêu cầu", value: "0" },
  { label: "Từ 1 năm", value: "1" },
  { label: "Từ 2 năm", value: "2" },
  { label: "Từ 3 năm", value: "3" },
  { label: "Từ 5 năm", value: "5" },
];

export const JOB_TYPES = [
  { label: "Full-time", value: "Full-time" },
  { label: "Part-time", value: "Part-time" },
  { label: "Freelance", value: "Freelance" },
];

export const SORT_OPTIONS = [
  { label: "Mới nhất", value: "NEWEST" },
  { label: "Lương cao nhất", value: "SALARY_DESC" },
  { label: "Xem nhiều nhất", value: "MOST_VIEWED" },
];

export const COMPANY_MODELS = [
  { label: "Product", value: "Product" },
  { label: "Outsource", value: "Outsource" },
];

export const POSTED_WITHIN_OPTIONS = [
  { label: "24 giờ qua", value: "24h" },
  { label: "7 ngày qua", value: "7d" },
  { label: "30 ngày qua", value: "30d" },
];

export const POPULAR_SKILL_FILTERS = [
  "ReactJS",
  "Next.js",
  "TypeScript",
  "Node.js",
  "NestJS",
  "Java",
  "Spring Boot",
  "Python",
  "AWS",
  "Docker",
];

export const CITY_FILTER_OPTIONS = [
  { label: "TP.HCM", value: "TP.HCM" },
  { label: "Hà Nội", value: "Hà Nội" },
  { label: "Đà Nẵng", value: "Đà Nẵng" },
  { label: "Cần Thơ", value: "Cần Thơ" },
  { label: "Hải Phòng", value: "Hải Phòng" },
  { label: "Bình Dương", value: "Bình Dương" },
  { label: "Khác", value: "Khác" },
];

export const SALARY_SLIDER_MIN = 0;
export const SALARY_SLIDER_MAX = 100; // triệu VNĐ
export const MILLION = 1_000_000;

export interface FilterDraftState {
  capBac: string;
  hinhThucLamViec: string;
  loaiHinh: string;
  yeuCauKinhNghiem: string;
  salaryRange: string;
  skills: string[];
  moHinhCongTy: string;
  postedWithin: string;
  minSalaryMil: number;
  maxSalaryMil: number;
  sortBy: string;
}

export function createDraftFromFilters(
  filters: SearchJobsQuery,
): FilterDraftState {
  const minFromQuery = filters.mucLuongMin
    ? Math.max(
        SALARY_SLIDER_MIN,
        Math.min(
          SALARY_SLIDER_MAX,
          Math.round(Number(filters.mucLuongMin) / MILLION),
        ),
      )
    : SALARY_SLIDER_MIN;

  const maxFromQuery = filters.mucLuongMax
    ? Math.max(
        SALARY_SLIDER_MIN,
        Math.min(
          SALARY_SLIDER_MAX,
          Math.round(Number(filters.mucLuongMax) / MILLION),
        ),
      )
    : SALARY_SLIDER_MAX;

  const parsedSkills = filters.skills
    ? filters.skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  return {
    capBac: filters.capBac || "",
    hinhThucLamViec: filters.hinhThucLamViec || "",
    loaiHinh: filters.loaiHinh || "",
    yeuCauKinhNghiem:
      filters.yeuCauKinhNghiem !== undefined
        ? String(filters.yeuCauKinhNghiem)
        : "",
    salaryRange: filters.salaryRange || "",
    skills: parsedSkills,
    moHinhCongTy: filters.moHinhCongTy || "",
    postedWithin: filters.postedWithin ? String(filters.postedWithin) : "",
    minSalaryMil: minFromQuery,
    maxSalaryMil: Math.max(minFromQuery, maxFromQuery),
    sortBy: filters.sortBy || "NEWEST",
  };
}
