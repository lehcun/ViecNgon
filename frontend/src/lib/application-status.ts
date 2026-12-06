export type CanonicalApplicationStatus =
  | "CHO_DUYET"
  | "DANG_XEM_XET"
  | "PHONG_VAN"
  | "DUOC_NHAN"
  | "BI_LOAI"
  | "DA_RUT";

const STATUS_ALIASES: Record<string, CanonicalApplicationStatus> = {
  CHO_DUYET: "CHO_DUYET",
  CHUA_XEM: "CHO_DUYET",
  "CHỜ XỬ LÝ": "CHO_DUYET",
  "CHỜ DUYỆT": "CHO_DUYET",
  DANG_XEM_XET: "DANG_XEM_XET",
  DA_XEM: "DANG_XEM_XET",
  "ĐÃ XEM": "DANG_XEM_XET",
  PHU_HOP: "DANG_XEM_XET",
  "PHÙ HỢP": "DANG_XEM_XET",
  PHONG_VAN: "PHONG_VAN",
  "PHỎNG VẤN": "PHONG_VAN",
  DUOC_NHAN: "DUOC_NHAN",
  TRUNG_TUYEN: "DUOC_NHAN",
  "ĐƯỢC NHẬN": "DUOC_NHAN",
  "TRÚNG TUYỂN": "DUOC_NHAN",
  BI_LOAI: "BI_LOAI",
  TU_CHOI: "BI_LOAI",
  KHONG_PHU_HOP: "BI_LOAI",
  "TỪ CHỐI": "BI_LOAI",
  "KHÔNG PHÙ HỢP": "BI_LOAI",
  DA_RUT: "DA_RUT",
  "ĐÃ RÚT": "DA_RUT",
  "ĐÃ RÚT ĐƠN": "DA_RUT",
};

const TERMINAL_STATUSES = new Set<CanonicalApplicationStatus>([
  "DUOC_NHAN",
  "BI_LOAI",
  "DA_RUT",
]);

const ALLOWED_TRANSITIONS: Record<
  CanonicalApplicationStatus,
  Set<CanonicalApplicationStatus>
> = {
  CHO_DUYET: new Set(["DANG_XEM_XET", "PHONG_VAN", "BI_LOAI"]),
  DANG_XEM_XET: new Set(["PHONG_VAN", "BI_LOAI"]),
  PHONG_VAN: new Set(["PHONG_VAN", "DUOC_NHAN", "BI_LOAI"]),
  DUOC_NHAN: new Set(),
  BI_LOAI: new Set(),
  DA_RUT: new Set(),
};

export function normalizeApplicationStatus(
  status?: string | null,
): CanonicalApplicationStatus {
  const key = (status ?? "").trim().toUpperCase();
  return STATUS_ALIASES[key] ?? "CHO_DUYET";
}

export function isTerminalApplicationStatus(status?: string | null): boolean {
  return TERMINAL_STATUSES.has(normalizeApplicationStatus(status));
}

export function canTransitionApplicationStatus(
  currentStatus: string | undefined | null,
  targetStatus: string,
): boolean {
  const current = normalizeApplicationStatus(currentStatus);
  const target = normalizeApplicationStatus(targetStatus);
  return ALLOWED_TRANSITIONS[current].has(target);
}

export function getDisabledReason(
  currentStatus: string | undefined | null,
  targetStatus: CanonicalApplicationStatus,
): string | undefined {
  if (canTransitionApplicationStatus(currentStatus, targetStatus)) {
    return undefined;
  }

  const current = normalizeApplicationStatus(currentStatus);
  if (TERMINAL_STATUSES.has(current)) {
    return "Hồ sơ đã chốt kết quả, không thể thay đổi.";
  }
  if (current === targetStatus) {
    return targetStatus === "DANG_XEM_XET"
      ? "Hồ sơ đã ở trạng thái đang xem xét."
      : "Hồ sơ đã ở trạng thái này.";
  }
  if (targetStatus === "DANG_XEM_XET" && current === "PHONG_VAN") {
    return "Hồ sơ đã chuyển sang vòng phỏng vấn.";
  }
  if (targetStatus === "DUOC_NHAN" && current !== "PHONG_VAN") {
    return "Cần mời phỏng vấn trước khi đánh dấu trúng tuyển.";
  }
  return "Không thể chuyển sang trạng thái này.";
}

export function getDecisionEmailTemplate(params: {
  targetStatus: "DUOC_NHAN" | "BI_LOAI";
  candidateName: string;
  jobTitle: string;
  companyName?: string;
}): { subject: string; content: string } {
  const company = params.companyName?.trim() || "Bộ phận Tuyển dụng";

  if (params.targetStatus === "DUOC_NHAN") {
    return {
      subject: `[${company}] Thư mời nhận việc - Vị trí ${params.jobTitle}`,
      content: `Chào ${params.candidateName},\n\nChúc mừng bạn đã xuất sắc vượt qua vòng phỏng vấn và trúng tuyển vị trí ${params.jobTitle} tại ${company}.\n\nBộ phận Tuyển dụng sẽ sớm liên hệ với bạn để trao đổi chi tiết về thư mời nhận việc (Offer) và thời gian bắt đầu công việc.\n\nTrân trọng,\n${company}`,
    };
  }

  return {
    subject: `[${company}] Phản hồi kết quả ứng tuyển - Vị trí ${params.jobTitle}`,
    content: `Chào ${params.candidateName},\n\nCảm ơn bạn đã dành thời gian ứng tuyển vị trí ${params.jobTitle} tại ${company}.\n\nSau khi xem xét kỹ lưỡng, chúng tôi rất tiếc hồ sơ của bạn hiện chưa phù hợp với yêu cầu của vị trí trong đợt tuyển dụng này. Chúng tôi sẽ lưu giữ hồ sơ và hy vọng được hợp tác cùng bạn ở các cơ hội phù hợp hơn.\n\nChúc bạn nhiều thành công,\n${company}`,
  };
}
