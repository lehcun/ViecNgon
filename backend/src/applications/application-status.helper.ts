import { BadRequestException } from '@nestjs/common';

export type CanonicalApplicationStatus =
  | 'CHO_DUYET'
  | 'DANG_XEM_XET'
  | 'PHONG_VAN'
  | 'DUOC_NHAN'
  | 'BI_LOAI'
  | 'DA_RUT';

const STATUS_ALIASES: Record<string, CanonicalApplicationStatus> = {
  CHO_DUYET: 'CHO_DUYET',
  CHUA_XEM: 'CHO_DUYET',
  'CHỜ XỬ LÝ': 'CHO_DUYET',
  'CHỜ DUYỆT': 'CHO_DUYET',
  DANG_XEM_XET: 'DANG_XEM_XET',
  DA_XEM: 'DANG_XEM_XET',
  'ĐÃ XEM': 'DANG_XEM_XET',
  PHU_HOP: 'DANG_XEM_XET',
  'PHÙ HỢP': 'DANG_XEM_XET',
  PHONG_VAN: 'PHONG_VAN',
  'PHỎNG VẤN': 'PHONG_VAN',
  DUOC_NHAN: 'DUOC_NHAN',
  TRUNG_TUYEN: 'DUOC_NHAN',
  'ĐƯỢC NHẬN': 'DUOC_NHAN',
  'TRÚNG TUYỂN': 'DUOC_NHAN',
  BI_LOAI: 'BI_LOAI',
  TU_CHOI: 'BI_LOAI',
  KHONG_PHU_HOP: 'BI_LOAI',
  'TỪ CHỐI': 'BI_LOAI',
  'KHÔNG PHÙ HỢP': 'BI_LOAI',
  DA_RUT: 'DA_RUT',
  'ĐÃ RÚT': 'DA_RUT',
  'ĐÃ RÚT ĐƠN': 'DA_RUT',
};

const TARGET_STATUSES = new Set<CanonicalApplicationStatus>([
  'DANG_XEM_XET',
  'PHONG_VAN',
  'DUOC_NHAN',
  'BI_LOAI',
]);

const TERMINAL_STATUSES = new Set<CanonicalApplicationStatus>([
  'DUOC_NHAN',
  'BI_LOAI',
  'DA_RUT',
]);

const ALLOWED_TRANSITIONS: Record<
  CanonicalApplicationStatus,
  Set<CanonicalApplicationStatus>
> = {
  CHO_DUYET: new Set(['DANG_XEM_XET', 'PHONG_VAN', 'BI_LOAI']),
  DANG_XEM_XET: new Set(['PHONG_VAN', 'BI_LOAI']),
  PHONG_VAN: new Set(['PHONG_VAN', 'DUOC_NHAN', 'BI_LOAI']),
  DUOC_NHAN: new Set(),
  BI_LOAI: new Set(),
  DA_RUT: new Set(),
};

export function normalizeApplicationStatus(
  status?: string | null,
): CanonicalApplicationStatus | null {
  const key = (status ?? '').trim().toUpperCase();
  return STATUS_ALIASES[key] ?? null;
}

export function isTerminalApplicationStatus(status?: string | null): boolean {
  const canonical = normalizeApplicationStatus(status);
  return canonical ? TERMINAL_STATUSES.has(canonical) : false;
}

export function validateStatusTransition(
  currentStatus: string | null | undefined,
  nextStatus: string,
): CanonicalApplicationStatus {
  const next = normalizeApplicationStatus(nextStatus);
  if (!next || !TARGET_STATUSES.has(next)) {
    throw new BadRequestException('Trạng thái tuyển dụng không hợp lệ.');
  }

  const current = normalizeApplicationStatus(currentStatus) ?? 'CHO_DUYET';
  if (TERMINAL_STATUSES.has(current)) {
    throw new BadRequestException(
      'Hồ sơ đã chốt kết quả, không thể thay đổi trạng thái.',
    );
  }

  if (current === next && next !== 'PHONG_VAN') {
    throw new BadRequestException('Hồ sơ đã ở trạng thái này.');
  }

  if (next === 'DUOC_NHAN' && current !== 'PHONG_VAN') {
    throw new BadRequestException(
      'Cần chuyển sang vòng Phỏng vấn trước khi đánh dấu trúng tuyển.',
    );
  }

  if (!ALLOWED_TRANSITIONS[current].has(next)) {
    throw new BadRequestException(
      'Không thể quay lùi hoặc chuyển sang trạng thái này.',
    );
  }

  return next;
}

export function buildStatusNotification(params: {
  nextStatus: CanonicalApplicationStatus;
  jobTitle: string;
  companyName: string;
}): { tieuDe: string; noiDung: string } | null {
  const company = params.companyName || 'Nhà tuyển dụng';
  if (params.nextStatus === 'DANG_XEM_XET') {
    return {
      tieuDe: 'Hồ sơ của bạn đang được xem xét'.slice(0, 255),
      noiDung: `Nhà tuyển dụng ${company} đang xem xét hồ sơ ứng tuyển vị trí ${params.jobTitle} của bạn.`,
    };
  }
  if (params.nextStatus === 'DUOC_NHAN') {
    return {
      tieuDe: 'Chúc mừng! Bạn đã trúng tuyển'.slice(0, 255),
      noiDung: `Nhà tuyển dụng ${company} đã đánh dấu bạn trúng tuyển vị trí ${params.jobTitle}. Vui lòng kiểm tra email để xem thông tin chi tiết.`,
    };
  }
  if (params.nextStatus === 'BI_LOAI') {
    return {
      tieuDe: 'Cập nhật kết quả ứng tuyển'.slice(0, 255),
      noiDung: `Cảm ơn bạn đã ứng tuyển vị trí ${params.jobTitle} tại ${company}. Rất tiếc hồ sơ hiện chưa phù hợp ở đợt tuyển dụng này.`,
    };
  }
  return null;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function buildDecisionEmailHtml(params: {
  nextStatus: 'DUOC_NHAN' | 'BI_LOAI';
  candidateName: string;
  jobTitle: string;
  companyName: string;
  customSubject?: string;
  customContent?: string;
}): { subject: string; html: string } {
  const company = params.companyName || 'Nhà tuyển dụng ViecNgon';
  const defaultSubject =
    params.nextStatus === 'DUOC_NHAN'
      ? `[${company}] Thư mời nhận việc - Vị trí ${params.jobTitle}`
      : `[${company}] Phản hồi kết quả ứng tuyển - Vị trí ${params.jobTitle}`;

  const defaultBody =
    params.nextStatus === 'DUOC_NHAN'
      ? `Chào ${params.candidateName},\n\nChúc mừng bạn đã xuất sắc vượt qua vòng phỏng vấn và trúng tuyển vị trí ${params.jobTitle} tại ${company}.\n\nBộ phận Tuyển dụng sẽ sớm liên hệ với bạn để trao đổi chi tiết về thư mời nhận việc (Offer) và thời gian bắt đầu công việc.\n\nTrân trọng,\n${company}`
      : `Chào ${params.candidateName},\n\nCảm ơn bạn đã dành thời gian ứng tuyển vị trí ${params.jobTitle} tại ${company}.\n\nSau khi xem xét kỹ lưỡng, chúng tôi rất tiếc hồ sơ của bạn hiện chưa phù hợp với yêu cầu của vị trí trong đợt tuyển dụng này. Chúng tôi sẽ lưu giữ hồ sơ và hy vọng được hợp tác cùng bạn ở các cơ hội phù hợp hơn.\n\nChúc bạn nhiều thành công,\n${company}`;

  const subject = (params.customSubject?.trim() || defaultSubject).slice(
    0,
    200,
  );
  const rawBody = params.customContent?.trim() || defaultBody;
  const formattedBody = escapeHtml(rawBody).replaceAll('\n', '<br/>');

  return {
    subject,
    html: `<div style="font-family: Arial, sans-serif; line-height: 1.65; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px;">
  <div style="font-size: 14px;">${formattedBody}</div>
</div>`,
  };
}

export function buildNewApplicationEmailHtml(params: {
  hrName: string;
  candidateName: string;
  jobTitle: string;
  applicationUrl: string;
}): { subject: string; html: string } {
  const subject =
    `[ViecNgon] Ứng viên mới cho vị trí ${params.jobTitle}`.slice(0, 200);
  return {
    subject,
    html: `<div style="font-family: Arial, sans-serif; line-height: 1.65; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px;">
  <h2 style="margin-top: 0; color: #2563EB;">Có hồ sơ ứng tuyển mới</h2>
  <p>Chào ${escapeHtml(params.hrName)},</p>
  <p>Ứng viên <strong>${escapeHtml(params.candidateName)}</strong> vừa nộp hồ sơ ứng tuyển vào vị trí <strong>${escapeHtml(params.jobTitle)}</strong>.</p>
  <p style="margin-top: 20px;">
    <a href="${escapeHtml(params.applicationUrl)}" style="display: inline-block; padding: 10px 18px; background: #2563EB; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 600;">Xem hồ sơ ứng viên</a>
  </p>
</div>`,
  };
}

export function buildInterviewFallbackEmailHtml(params: {
  candidateName: string;
  companyName: string;
  jobTitle: string;
  interviewTitle: string;
  scheduledAtText: string;
  isOnline: boolean;
  location?: string | null;
  meetingLink?: string | null;
  note?: string | null;
}): { subject: string; html: string } {
  const subject =
    `[${params.companyName}] Thư mời phỏng vấn: ${params.interviewTitle}`.slice(
      0,
      200,
    );
  const modeLabel = params.isOnline
    ? 'Phỏng vấn trực tuyến (Online)'
    : 'Phỏng vấn trực tiếp tại văn phòng';
  const detailLine = params.isOnline
    ? params.meetingLink
      ? `<p><strong>Link phòng họp:</strong> <a href="${escapeHtml(params.meetingLink)}">${escapeHtml(params.meetingLink)}</a></p>`
      : '<p><strong>Link phòng họp:</strong> Nhà tuyển dụng sẽ gửi thông tin phòng họp trực tuyến trước giờ phỏng vấn.</p>'
    : `<p><strong>Địa điểm:</strong> ${escapeHtml(params.location || 'Theo thông báo từ Nhà tuyển dụng')}</p>`;
  const noteLine = params.note
    ? `<p><strong>Ghi chú từ HR:</strong><br/>${escapeHtml(params.note).replaceAll('\n', '<br/>')}</p>`
    : '';

  return {
    subject,
    html: `<div style="font-family: Arial, sans-serif; line-height: 1.65; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px;">
  <h2 style="margin-top: 0; color: #2563EB;">Thư mời phỏng vấn từ ${escapeHtml(params.companyName)}</h2>
  <p>Chào ${escapeHtml(params.candidateName)},</p>
  <p>Bạn có lịch hẹn phỏng vấn cho vị trí <strong>${escapeHtml(params.jobTitle)}</strong>:</p>
  <p><strong>Chủ đề:</strong> ${escapeHtml(params.interviewTitle)}</p>
  <p><strong>Thời gian:</strong> ${escapeHtml(params.scheduledAtText)} (GMT+7)</p>
  <p><strong>Hình thức:</strong> ${modeLabel}</p>
  ${detailLine}
  ${noteLine}
</div>`,
  };
}
