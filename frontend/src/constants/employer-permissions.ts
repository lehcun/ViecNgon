export type PermissionAccessLevel = "full" | "own_only" | "read_only" | "none";

export interface PermissionMatrixRow {
  id: string;
  action: string;
  detail: string;
  ownerLevel: PermissionAccessLevel;
  ownerNote: string;
  recruiterLevel: PermissionAccessLevel;
  recruiterNote: string;
}

export interface PermissionMatrixGroup {
  id: string;
  title: string;
  rows: PermissionMatrixRow[];
}

export interface HandoverWorkflowStep {
  step: number;
  title: string;
  description: string;
  roleHint: string;
}

export const PERMISSION_LEVEL_META: Record<
  PermissionAccessLevel,
  { label: string; badgeClass: string }
> = {
  full: {
    label: "Toàn quyền",
    badgeClass: "bg-success-light text-success-text border-success-border",
  },
  own_only: {
    label: "Theo tin phụ trách",
    badgeClass: "bg-info-light text-info-text border-info-border",
  },
  read_only: {
    label: "Chỉ đọc",
    badgeClass: "bg-warning-light text-warning-text border-warning-border",
  },
  none: {
    label: "Không có quyền",
    badgeClass: "bg-surface-subtle text-text-muted border-border-default",
  },
};

export const EMPLOYER_PERMISSION_GROUPS: PermissionMatrixGroup[] = [
  {
    id: "jobs",
    title: "1. Tin tuyển dụng",
    rows: [
      {
        id: "job-create",
        action: "Tạo & đăng tin tuyển dụng mới",
        detail: "Đăng tin mới và sử dụng chung lượt đăng tin (credits) của công ty",
        ownerLevel: "full",
        ownerNote: "Đăng bằng credit công ty",
        recruiterLevel: "own_only",
        recruiterNote: "Tin tạo ra thuộc quyền HR đó",
      },
      {
        id: "job-view",
        action: "Xem danh sách & chi tiết tin",
        detail: "Chuyển đổi phạm vi Tin của tôi và Toàn công ty",
        ownerLevel: "full",
        ownerNote: "Mặc định Tin của tôi, bật Toàn công ty để giám sát",
        recruiterLevel: "own_only",
        recruiterNote: "Chỉ xem các tin do chính mình phụ trách",
      },
      {
        id: "job-edit",
        action: "Chỉnh sửa, ẩn/hiện, đăng lại, xóa tin",
        detail: "Thay đổi nội dung tin tuyển dụng đang hoạt động",
        ownerLevel: "own_only",
        ownerNote: "Chỉ sửa tin mình phụ trách; tin HR khác ở chế độ Chỉ đọc",
        recruiterLevel: "own_only",
        recruiterNote: "Chỉ thao tác trên tin do mình phụ trách",
      },
      {
        id: "job-reassign",
        action: "Chuyển người phụ trách (Bàn giao tin)",
        detail: "Chuyển giao quyền quản lý tin + toàn bộ CV sang HR khác cùng công ty",
        ownerLevel: "full",
        ownerNote: "Ghi Audit Log và gửi thông báo cho HR",
        recruiterLevel: "none",
        recruiterNote: "Chỉ Owner thực hiện để đảm bảo kiểm soát",
      },
    ],
  },
  {
    id: "candidates",
    title: "2. Ứng viên, AI Match & Phỏng vấn",
    rows: [
      {
        id: "app-view",
        action: "Xem hồ sơ ứng viên & kết quả AI",
        detail: "Xem CV PDF, phân tích AI Matching và lịch sử đánh giá hội đồng",
        ownerLevel: "full",
        ownerNote: "Xem hồ sơ mình quản lý hoặc bật Toàn công ty (Chỉ đọc)",
        recruiterLevel: "own_only",
        recruiterNote: "Chỉ xem ứng viên nộp vào tin mình phụ trách",
      },
      {
        id: "app-process",
        action: "Đổi trạng thái, gửi email, đặt lịch phỏng vấn",
        detail: "Xử lý quy trình tuyển dụng, quét lại AI và tạo phiếu đánh giá",
        ownerLevel: "own_only",
        ownerNote: "Chỉ thao tác khi là người phụ trách (hoặc sau khi bàn giao)",
        recruiterLevel: "own_only",
        recruiterNote: "Xử lý trọn vẹn ứng viên thuộc tin mình quản lý",
      },
    ],
  },
  {
    id: "company",
    title: "3. Hồ sơ công ty & Thương hiệu",
    rows: [
      {
        id: "company-view",
        action: "Xem thông tin & trang công khai công ty",
        detail: "Theo dõi đánh giá ứng viên và các chi nhánh hiện có",
        ownerLevel: "full",
        ownerNote: "Xem toàn bộ dữ liệu công ty",
        recruiterLevel: "read_only",
        recruiterNote: "Xem thông tin công ty để nắm bối cảnh tuyển dụng",
      },
      {
        id: "company-edit",
        action: "Sửa hồ sơ công ty, logo, chi nhánh, bài viết",
        detail: "Cập nhật thông tin pháp lý, văn hóa, ảnh section và tin tức công ty",
        ownerLevel: "full",
        ownerNote: "Toàn quyền cập nhật thương hiệu",
        recruiterLevel: "none",
        recruiterNote: "Tránh sửa nhầm thông tin thương hiệu chung",
      },
    ],
  },
  {
    id: "packages",
    title: "4. Gói dịch vụ & Chiến dịch",
    rows: [
      {
        id: "pkg-credits",
        action: "Sử dụng lượt đăng tin (credits) còn lại",
        detail: "Dùng credit chung của công ty khi đăng bài tuyển dụng",
        ownerLevel: "full",
        ownerNote: "Dùng chung ngân sách công ty",
        recruiterLevel: "own_only",
        recruiterNote: "Dùng chung credit nhưng chỉ quản lý tin của mình",
      },
      {
        id: "pkg-buy",
        action: "Mua gói dịch vụ & cấu hình Banner Nổi bật",
        detail: "Thanh toán gói quảng cáo và chỉnh sửa Spotlight Banner trang chủ",
        ownerLevel: "full",
        ownerNote: "Kiểm soát ngân sách và quảng cáo công ty",
        recruiterLevel: "none",
        recruiterNote: "Liên hệ Owner khi cần mua thêm gói hoặc đổi Banner",
      },
    ],
  },
];

export const ANTI_CONFLICT_WORKFLOW_STEPS: HandoverWorkflowStep[] = [
  {
    step: 1,
    title: "Cô lập dữ liệu theo HR phụ trách",
    description:
      "Mỗi tin tuyển dụng và các CV nộp vào tin đó gắn trực tiếp với 1 HR phụ trách. HR tuyển dụng chỉ thấy và xử lý đúng tệp việc mình quản lý, không thể xem hoặc chạm nhầm ứng viên của đồng nghiệp.",
    roleHint: "Áp dụng cho mọi tài khoản HR tuyển dụng (RECRUITER)",
  },
  {
    step: 2,
    title: "Giám sát toàn công ty ở chế độ Chỉ đọc",
    description:
      "Quản trị viên công ty mặc định xem phạm vi Của tôi để thao tác gọn gàng, và có thể bật sang Toàn công ty để theo dõi tiến độ tuyển dụng của từng HR mà không lo vô tình sửa nhầm hay gửi trùng email.",
    roleHint: "Dành riêng cho Quản trị viên công ty (OWNER)",
  },
  {
    step: 3,
    title: "Bàn giao trước khi tiếp nhận xử lý",
    description:
      "Khi có HR nghỉ phép, nghỉ việc hoặc cần hỗ trợ gấp, Owner dùng nút Bàn giao để chuyển quyền phụ trách sang HR mới (hoặc tự nhận về mình). Hệ thống chuyển trọn vẹn tin + CV, gửi thông báo và lưu Audit Log.",
    roleHint: "Khóa xung đột ghi đồng thời & bảo toàn lịch sử",
  },
];
