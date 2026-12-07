import { SetMetadata } from '@nestjs/common';

export const ALLOW_PENDING_EMPLOYER_KEY = 'allowPendingEmployer';

/**
 * Cho phép tài khoản NHATUYENDUNG đang ở trạng thái CHUAKICHHOAT truy cập
 * các endpoint quản lý hồ sơ KYB (xem tiến độ, nộp lại MST/GPKD).
 */
export const AllowPendingEmployer = () =>
  SetMetadata(ALLOW_PENDING_EMPLOYER_KEY, true);
