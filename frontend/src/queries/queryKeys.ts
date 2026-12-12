import type {
  AdminAuditLogQueryParams,
  AdminCompanyQueryParams,
  AdminJobQueryParams,
  AdminPackageQueryParams,
  AdminReviewsQueryParams,
  AdminSkillQueryParams,
  AdminTransactionQueryParams,
  AdminUserQueryParams,
  JobFilterParams,
} from "@viecngon/types";

// --- QUẢN LÝ JOBS ---
export const jobKeys = {
  all: ["jobs"],

  // Danh sách việc làm nói chung
  lists: () => [...jobKeys.all, "list"],

  // Danh sách việc làm có bộ lọc (ví dụ: title, mức lương, ReactJS, Java...)
  list: (filters: JobFilterParams) => [...jobKeys.lists(), { filters }],

  // Chi tiết một công việc
  details: () => [...jobKeys.all, "detail"],
  detail: (id: string) => [...jobKeys.details(), id],
  employerDeleteCheck: (id: string) =>
    [...jobKeys.detail(id), "employer-delete-check"] as const,

  // (Tính năng mở rộng) Việc làm đã lưu, đã ứng tuyển của ứng viên
  saved: () => [...jobKeys.all, "saved"],
  applied: () => [...jobKeys.all, "applied"],
  recommended: (limit = 12) => [...jobKeys.all, "recommended", limit] as const,
  featured: () => [...jobKeys.all, "featured"] as const,
  matchPreview: (jobId: string) => [...jobKeys.all, "match-preview", jobId],
};

// --- QUẢN LÝ ĐƠN ỨNG TUYỂN (EMPLOYER) ---
export const applicationKeys = {
  all: ["applications"] as const,
  employerList: (scope: string) =>
    [...applicationKeys.all, "employer", scope] as const,
  detail: (maDon: string) => [...applicationKeys.all, "detail", maDon] as const,
  aiAnalysis: (maDon: string) =>
    [...applicationKeys.all, "ai-analysis", maDon] as const,
};

// --- QUẢN LÝ COMPANIES ---
export const companyKeys = {
  all: ["companies"],

  // Danh sách công ty (Top IT companies...)
  lists: () => [...companyKeys.all, "list"],
  list: (filters: JobFilterParams) => [...companyKeys.lists(), { filters }],
  directory: (filters: Record<string, unknown>) =>
    [...companyKeys.all, "directory", filters] as const,
  featuredBanners: () => [...companyKeys.all, "featured-banners"] as const,
  employerLanding: () => [...companyKeys.all, "employer-landing"] as const,

  // Chi tiết hồ sơ công ty
  details: () => [...companyKeys.all, "detail"],
  detail: (id: string) => [...companyKeys.details(), id],
  followStatus: (companyId: string) =>
    [...companyKeys.detail(companyId), "follow-status"] as const,

  // Lấy danh sách các jobs thuộc về 1 công ty cụ thể
  // (Rất hữu ích khi hiển thị trên trang chi tiết công ty hoặc dashboard nhà tuyển dụng)
  jobs: (companyId: string) => [...companyKeys.detail(companyId), "jobs"],
};

// --- QUẢN LÝ ADMIN DASHBOARD ---
export const adminDashboardKeys = {
  all: ["admin"] as const,
  metrics: () => [...adminDashboardKeys.all, "metrics"] as const,
  userGrowth: (period: string) =>
    [...adminDashboardKeys.all, "charts", "user-growth", period] as const,
  applicationStats: (period: string) =>
    [...adminDashboardKeys.all, "charts", "application-stats", period] as const,
  recentTransactions: () =>
    [...adminDashboardKeys.all, "recent-transactions"] as const,
  revenueBreakdown: () =>
    [...adminDashboardKeys.all, "revenue-breakdown"] as const,
};

// --- QUẢN LÝ NGƯỜI DÙNG (ADMIN) ---
export const adminUserKeys = {
  all: ["admin", "users"] as const,
  lists: () => [...adminUserKeys.all, "list"] as const,
  list: (params: AdminUserQueryParams) =>
    [...adminUserKeys.lists(), params] as const,
  details: () => [...adminUserKeys.all, "detail"] as const,
  detail: (id: string) => [...adminUserKeys.details(), id] as const,
  deleteCheck: (id: string) =>
    [...adminUserKeys.detail(id), "delete-check"] as const,
};

// --- QUẢN LÝ DOANH NGHIỆP & KYB (ADMIN) ---
export const adminCompanyKeys = {
  all: ["admin", "companies"] as const,
  lists: () => [...adminCompanyKeys.all, "list"] as const,
  list: (params: AdminCompanyQueryParams) =>
    [...adminCompanyKeys.lists(), params] as const,
  details: () => [...adminCompanyKeys.all, "detail"] as const,
  detail: (id: string) => [...adminCompanyKeys.details(), id] as const,
};

// --- KIỂM DUYỆT TIN TUYỂN DỤNG (ADMIN) ---
export const adminJobKeys = {
  all: ["admin", "jobs"] as const,
  lists: () => [...adminJobKeys.all, "list"] as const,
  list: (params: AdminJobQueryParams) =>
    [...adminJobKeys.lists(), params] as const,
  details: () => [...adminJobKeys.all, "detail"] as const,
  detail: (id: string) => [...adminJobKeys.details(), id] as const,
  deleteCheck: (id: string) =>
    [...adminJobKeys.detail(id), "delete-check"] as const,
};

// --- QUẢN LÝ GÓI DỊCH VỤ & GIAO DỊCH (ADMIN) ---
export const adminPackageKeys = {
  all: ["admin", "packages"] as const,
  lists: () => [...adminPackageKeys.all, "list"] as const,
  list: (params: AdminPackageQueryParams) =>
    [...adminPackageKeys.lists(), params] as const,
  transactions: () => [...adminPackageKeys.all, "transactions"] as const,
  transactionList: (params: AdminTransactionQueryParams) =>
    [...adminPackageKeys.transactions(), params] as const,
};

// --- QUẢN LÝ TỪ ĐIỂN KỸ NĂNG (DÙNG CHUNG) ---
export const skillKeys = {
  all: ["allSkill"] as const,
};

// --- QUẢN LÝ TỪ ĐIỂN KỸ NĂNG (ADMIN) ---
export const adminSkillKeys = {
  all: ["admin", "skills"] as const,
  lists: () => [...adminSkillKeys.all, "list"] as const,
  list: (params: AdminSkillQueryParams) =>
    [...adminSkillKeys.lists(), params] as const,
};

// --- THÔNG BÁO QUẢN TRỊ VIÊN (ADMIN) ---
export const adminNotificationKeys = {
  all: ["admin", "notifications"] as const,
  lists: () => [...adminNotificationKeys.all, "list"] as const,
  list: (params: {
    filter?: string;
    q?: string;
    page?: number;
    limit?: number;
  }) => [...adminNotificationKeys.lists(), params] as const,
  unreadCount: () => [...adminNotificationKeys.all, "unread-count"] as const,
};

// --- THÔNG BÁO NHÀ TUYỂN DỤNG (EMPLOYER) ---
export const employerNotificationKeys = {
  all: ["employer", "notifications"] as const,
  lists: () => [...employerNotificationKeys.all, "list"] as const,
  list: (params: { filter?: string; q?: string; page?: number; limit?: number }) =>
    [...employerNotificationKeys.lists(), params] as const,
  unreadCount: () => [...employerNotificationKeys.all, "unread-count"] as const,
};

// --- QUẢN LÝ GÓI DỊCH VỤ TUYỂN DỤNG ---
export const packageKeys = {
  all: ["packages"] as const,
  myCampaigns: () => ["my-campaigns"] as const,
  quota: () => ["campaigns", "quota"] as const,
};

export const recruiterKeys = {
  all: ["recruiter"] as const,
  profile: () => ["recruiterProfile"] as const,
  dashboardOverview: (range: string, scope?: string) =>
    [...recruiterKeys.all, "dashboard-overview", range, scope ?? "default"] as const,
  companyProfile: () => [...recruiterKeys.all, "company-profile"] as const,
  companyHrs: () => [...recruiterKeys.all, "company-hrs"] as const,
  teamOverview: () => [...recruiterKeys.all, "team-overview"] as const,
  kybStatus: () => [...recruiterKeys.all, "kyb-status"] as const,
  spotlightBanner: () => [...recruiterKeys.all, "spotlight-banner"] as const,
  teamInvitePreview: (token: string) =>
    ["auth", "team-invite", token] as const,
};

export const candidateKeys = {
  all: ["candidate"] as const,
  profile: () => ["candidateProfile"] as const,
  appliedJobs: () => ["appliedJobs"] as const,
  savedJobs: () => ["candidate", "saved-jobs"] as const,
  savedJobIds: () => ["candidate", "saved-job-ids"] as const,
  followedCompanies: () => ["candidate", "followed-companies"] as const,
};

// --- HỆ THỐNG ĐÁNH GIÁ (CÔNG TY & ỨNG VIÊN) ---
export const reviewKeys = {
  all: ["reviews"] as const,
  company: (companyId: string) => [...reviewKeys.all, "company", companyId] as const,
  application: (maDon: string) =>
    [...reviewKeys.all, "application", maDon] as const,
};

// --- KIỂM DUYỆT ĐÁNH GIÁ (ADMIN) ---
export const adminReviewKeys = {
  all: ["admin", "reviews"] as const,
  lists: () => [...adminReviewKeys.all, "list"] as const,
  list: (params: AdminReviewsQueryParams) =>
    [...adminReviewKeys.lists(), params] as const,
};

// --- NHẬT KÝ HOẠT ĐỘNG HỆ THỐNG (ADMIN AUDIT LOGS) ---
export const adminAuditLogKeys = {
  all: ["admin", "audit-logs"] as const,
  lists: () => [...adminAuditLogKeys.all, "list"] as const,
  list: (params: AdminAuditLogQueryParams) =>
    [...adminAuditLogKeys.lists(), params] as const,
};

