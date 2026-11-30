import type {
  CompanyInfo,
  CompanyProfileCompletionField,
  CompanyProfileResponse,
  CompanySectionImages,
} from "@viecngon/types";
import type { BranchFormItem } from "./CompanyBranchesManager";

export type ProfileTab =
  | "general"
  | "culture"
  | "media"
  | "branches"
  | "posts"
  | "reviews";

export const COMPANY_MODEL_OPTIONS = [
  "Sản phẩm",
  "Thuê ngoài (Outsource)",
  "Sản phẩm & Dịch vụ",
  "Tư vấn giải pháp IT",
];

export const COMPANY_SIZE_OPTIONS = [
  "1 - 50 nhân viên",
  "51 - 150 nhân viên",
  "151 - 300 nhân viên",
  "301 - 500 nhân viên",
  "501 - 1,000 nhân viên",
  "1,000+ nhân viên",
];

export const COUNTRY_OPTIONS = [
  "Việt Nam",
  "Hàn Quốc",
  "Nhật Bản",
  "Singapore",
  "Mỹ",
  "Úc",
  "Châu Âu",
  "Đa quốc gia",
];

export const WORKING_TIME_OPTIONS = [
  "Thứ 2 - Thứ 6",
  "Thứ 2 - Sáng Thứ 7",
  "Linh hoạt (Hybrid)",
];

export const OT_POLICY_OPTIONS = [
  "Không có OT",
  "Thêm lương OT",
  "Nghỉ bù linh hoạt",
  "Thưởng theo dự án",
];

export const MISSING_FIELD_META: Record<
  CompanyProfileCompletionField,
  { label: string; tab: ProfileTab }
> = {
  tenCongTy: { label: "Tên công ty", tab: "general" },
  logoUrl: { label: "Logo doanh nghiệp", tab: "general" },
  aboutMe: { label: "Văn hóa & Con người", tab: "culture" },
  moTa: { label: "Mô tả chi tiết công ty", tab: "general" },
  phucLoi: { label: "Phúc lợi & Đãi ngộ", tab: "culture" },
  linhVuc: { label: "Lĩnh vực hoạt động", tab: "general" },
  website: { label: "Website chính thức", tab: "general" },
  thanhPho: { label: "Thành phố", tab: "general" },
  diaChi: { label: "Địa chỉ trụ sở chính", tab: "general" },
  quyMo: { label: "Quy mô nhân sự", tab: "general" },
  quocGia: { label: "Quốc gia", tab: "general" },
  moHinhCongTy: { label: "Mô hình công ty", tab: "general" },
  thoiGianLamViec: { label: "Thời gian làm việc", tab: "general" },
  chiNhanhs: { label: "Danh sách chi nhánh", tab: "branches" },
};

export function buildSelectOptions(
  presets: string[],
  currentValue?: string | null,
) {
  const trimmed = currentValue?.trim();
  if (!trimmed || presets.includes(trimmed)) return presets;
  return [trimmed, ...presets];
}

export function getCompanyInitials(name?: string | null): string {
  if (!name?.trim()) return "VN";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

function parseAwardsList(raw?: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(/[;\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function createInitialFormState(profileData: CompanyProfileResponse): {
  companyForm: Partial<CompanyInfo>;
  sectors: string[];
  awardsList: string[];
  sectionImages: CompanySectionImages;
  branchesList: BranchFormItem[];
} {
  return {
    companyForm: {
      tenCongTy: profileData.company.tenCongTy || "",
      tenPhapLy: profileData.company.tenPhapLy || "",
      slug: profileData.company.slug || "",
      moTa: profileData.company.moTa || "",
      phucLoi: profileData.company.phucLoi || "",
      chuyenMon: profileData.company.chuyenMon || "",
      aboutMe: profileData.company.aboutMe || "",
      logoUrl: profileData.company.logoUrl || "",
      website: profileData.company.website || "",
      thanhPho: profileData.company.thanhPho || "Hà Nội",
      diaChi: profileData.company.diaChi || "",
      moHinhCongTy: profileData.company.moHinhCongTy || "Sản phẩm",
      quyMo: profileData.company.quyMo || "151 - 300 nhân viên",
      quocGia: profileData.company.quocGia || "Việt Nam",
      thoiGianLamViec: profileData.company.thoiGianLamViec || "Thứ 2 - Thứ 6",
      chinhSachOT: profileData.company.chinhSachOT || "Không có OT",
      giaiThuong: profileData.company.giaiThuong || "",
    },
    sectors: profileData.company.linhVuc ?? [],
    awardsList: parseAwardsList(profileData.company.giaiThuong),
    sectionImages: {
      introImages: profileData.company.sectionImages?.introImages ?? [],
      cultureImages: profileData.company.sectionImages?.cultureImages ?? [],
    },
    branchesList: (profileData.branches ?? []).map((b) => ({
      localKey: b.maChiNhanh,
      maChiNhanh: b.maChiNhanh,
      thanhPho: b.thanhPho,
      diaChi: b.diaChi,
      mapUrl: b.mapUrl || "",
      viDo: b.viDo !== null && b.viDo !== undefined ? String(b.viDo) : "",
      kinhDo:
        b.kinhDo !== null && b.kinhDo !== undefined ? String(b.kinhDo) : "",
    })),
  };
}

export function serializeProfileSnapshot(state: {
  companyForm: Partial<CompanyInfo>;
  sectors: string[];
  awardsList: string[];
  sectionImages: CompanySectionImages;
  branchesList: BranchFormItem[];
}): string {
  return JSON.stringify({
    tenCongTy: state.companyForm.tenCongTy || "",
    tenPhapLy: state.companyForm.tenPhapLy || "",
    moTa: state.companyForm.moTa || "",
    phucLoi: state.companyForm.phucLoi || "",
    chuyenMon: state.companyForm.chuyenMon || "",
    aboutMe: state.companyForm.aboutMe || "",
    logoUrl: state.companyForm.logoUrl || "",
    website: state.companyForm.website || "",
    thanhPho: state.companyForm.thanhPho || "",
    diaChi: state.companyForm.diaChi || "",
    moHinhCongTy: state.companyForm.moHinhCongTy || "",
    quyMo: state.companyForm.quyMo || "",
    quocGia: state.companyForm.quocGia || "",
    thoiGianLamViec: state.companyForm.thoiGianLamViec || "",
    chinhSachOT: state.companyForm.chinhSachOT || "",
    giaiThuong: state.awardsList.join("; "),
    sectors: state.sectors,
    sectionImages: state.sectionImages,
    branches: state.branchesList.map((b) => ({
      maChiNhanh: b.maChiNhanh || "",
      thanhPho: b.thanhPho,
      diaChi: b.diaChi,
      viDo: b.viDo,
      kinhDo: b.kinhDo,
    })),
  });
}

