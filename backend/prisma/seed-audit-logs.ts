import { PrismaClient } from '@prisma/client';

/**
 * Tạo dữ liệu mẫu Nhật ký hoạt động (Audit Logs) đa vai trò & đa mức độ
 * đồng bộ với tập tài khoản thực tế trong seed.ts.
 */
export async function seedAuditLogs(
  prisma: PrismaClient,
  adminAccountId: string,
  refs?: {
    codegymAccountId?: string;
    fptHrAccountId?: string;
    vngHrAccountId?: string;
    momoHrAccountId?: string;
    candidateVyAccountId?: string;
    candidateQuanAccountId?: string;
    sampleJobId?: string;
    sampleApplicationId?: string;
  },
): Promise<void> {
  console.log('📜 Đang tạo dữ liệu mẫu Nhật ký hoạt động hệ thống...');

  const now = new Date();
  const minutesAgo = (mins: number): Date =>
    new Date(now.getTime() - mins * 60_000);

  await prisma.nhatKyHoatDong.createMany({
    data: [
      {
        actorId: adminAccountId,
        actorEmail: 'admin@viecngon.vn',
        actorRole: 'ADMIN',
        action: 'ADMIN_APPROVE_KYB',
        module: 'COMPANY',
        entityType: 'COMPANY',
        entityId: 'codegym-da-nang-403624',
        summary: 'Quản trị viên xác thực doanh nghiệp (KYB) cho CodeGym Đà Nẵng.',
        status: 'SUCCESS',
        severity: 'INFO',
        ipAddress: '118.69.182.14',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0',
        requestId: 'req-seed-001',
        metadataJson: JSON.stringify({
          before: 'CHO_XAC_THUC',
          after: 'DA_XAC_THUC',
          taxCode: '0401915847',
        }),
        ngayTao: minutesAgo(10),
      },
      {
        actorId: refs?.codegymAccountId ?? 'tk-hr-codegym',
        actorEmail: 'hr@codegym.com',
        actorRole: 'NHATUYENDUNG',
        action: 'LOGIN_SUCCESS',
        module: 'AUTH',
        entityType: 'ACCOUNT',
        entityId: refs?.codegymAccountId ?? 'tk-hr-codegym',
        summary: 'Tài khoản hr@codegym.com (NHATUYENDUNG) đăng nhập thành công.',
        status: 'SUCCESS',
        severity: 'INFO',
        ipAddress: '14.232.91.18',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0',
        requestId: 'req-seed-002',
        ngayTao: minutesAgo(18),
      },
      {
        actorId: refs?.momoHrAccountId ?? 'tk-hr-momo',
        actorEmail: 'lehcuong2907@gmail.com',
        actorRole: 'NHATUYENDUNG',
        action: 'EMPLOYER_UPDATE_APPLICATION_STATUS',
        module: 'APPLICATION',
        entityType: 'APPLICATION',
        entityId: refs?.sampleApplicationId ?? 'don-momo-01',
        summary:
          'NTD đổi trạng thái đơn "Senior Frontend Engineer" sang PHONG_VAN và gửi lịch Google Meet.',
        status: 'SUCCESS',
        severity: 'INFO',
        ipAddress: '171.244.10.22',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Edge/131.0',
        requestId: 'req-seed-003',
        metadataJson: JSON.stringify({
          before: 'DANG_XEM_XET',
          after: 'PHONG_VAN',
        }),
        ngayTao: minutesAgo(30),
      },
      {
        actorId: refs?.candidateQuanAccountId ?? 'tk-uv-quan',
        actorEmail: 'quan.nguyen.fe@gmail.com',
        actorRole: 'UNGVIEN',
        action: 'CANDIDATE_APPLY_JOB',
        module: 'APPLICATION',
        entityType: 'APPLICATION',
        entityId: refs?.sampleApplicationId ?? 'don-momo-01',
        summary:
          'Ứng viên nộp đơn ứng tuyển vào vị trí Senior Frontend Engineer (ReactJS / Next.js).',
        status: 'SUCCESS',
        severity: 'INFO',
        ipAddress: '14.232.91.55',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X) Safari/17.6',
        requestId: 'req-seed-004',
        ngayTao: minutesAgo(45),
      },
      {
        actorId: adminAccountId,
        actorEmail: 'admin@viecngon.vn',
        actorRole: 'ADMIN',
        action: 'ADMIN_APPROVE_JOB',
        module: 'JOB',
        entityType: 'JOB',
        entityId: refs?.sampleJobId ?? 'job-fpt-java',
        summary:
          'Đã duyệt hiển thị công khai tin "Senior Java Backend Engineer (Global Banking Project)".',
        status: 'SUCCESS',
        severity: 'INFO',
        ipAddress: '118.69.182.14',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0',
        requestId: 'req-seed-005',
        metadataJson: JSON.stringify({
          before: 'CHO_DUYET',
          after: 'Đang tuyển',
        }),
        ngayTao: minutesAgo(75),
      },
      {
        actorId: refs?.fptHrAccountId ?? 'tk-hr-fpt',
        actorEmail: 'hr.fpt@fptsoftware.com',
        actorRole: 'NHATUYENDUNG',
        action: 'EMPLOYER_PURCHASE_PACKAGE',
        module: 'PACKAGE',
        entityType: 'CAMPAIGN',
        entityId: 'camp-fpt-diamond',
        summary:
          'FPT Software mua và kích hoạt "Gói Diamond / Doanh nghiệp" (+10 lượt đăng tin).',
        status: 'SUCCESS',
        severity: 'INFO',
        ipAddress: '115.79.33.101',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0',
        requestId: 'req-seed-006',
        metadataJson: JSON.stringify({ amount: 8000000, postCredits: 10 }),
        ngayTao: minutesAgo(120),
      },
      {
        actorId: refs?.candidateVyAccountId ?? 'tk-uv-vy',
        actorEmail: 'vy.tran.fullstack@gmail.com',
        actorRole: 'UNGVIEN',
        action: 'CHANGE_PASSWORD',
        module: 'AUTH',
        entityType: 'ACCOUNT',
        entityId: refs?.candidateVyAccountId ?? 'tk-uv-vy',
        summary: 'Ứng viên đổi mật khẩu tài khoản.',
        status: 'SUCCESS',
        severity: 'INFO',
        ipAddress: '27.72.58.19',
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Safari/604.1',
        requestId: 'req-seed-007',
        ngayTao: minutesAgo(210),
      },
      {
        actorId: 'tk-unknown-1',
        actorEmail: 'spammer.bot@example.com',
        actorRole: 'UNGVIEN',
        action: 'ACCOUNT_LOCKED',
        module: 'AUTH',
        entityType: 'ACCOUNT',
        entityId: 'tk-uv-spam',
        summary:
          'Khóa tạm thời 15 phút tài khoản spammer.bot@example.com do nhập sai mật khẩu 5 lần.',
        status: 'FAILED',
        severity: 'CRITICAL',
        ipAddress: '45.134.12.77',
        userAgent: 'curl/8.5.0',
        requestId: 'req-seed-008',
        ngayTao: minutesAgo(360),
      },
    ],
  });
}
