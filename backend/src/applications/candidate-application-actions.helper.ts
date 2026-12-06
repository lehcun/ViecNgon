import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { normalizeApplicationStatus } from './application-status.helper';
import { RespondInterviewDto } from './dto/respond-interview.dto';

function isCancelledInterviewStatus(status?: string | null): boolean {
  const key = (status ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();
  return key.includes('HUY') || key.includes('CANCEL');
}

export async function withdrawApplicationHelper(
  prisma: PrismaService,
  userId: string,
  maDon: string,
  reason?: string,
) {
  const candidate = await prisma.ungVien.findUnique({
    where: { maTaiKhoan: userId },
    select: {
      maUngVien: true,
      tenUngVien: true,
      taiKhoan: { select: { tenNguoiDung: true } },
    },
  });
  if (!candidate) {
    throw new NotFoundException('Hồ sơ ứng viên này không tồn tại.');
  }

  const application = await prisma.donXinViec.findFirst({
    where: { maDon, maUngVien: candidate.maUngVien, deletedAt: null },
    include: {
      congViec: {
        select: {
          tenCongViec: true,
          nhaTuyenDung: { select: { maTaiKhoan: true } },
        },
      },
    },
  });
  if (!application) {
    throw new NotFoundException('Không tìm thấy đơn ứng tuyển này.');
  }

  const canonical =
    normalizeApplicationStatus(application.trangThai) ?? 'CHO_DUYET';
  if (canonical !== 'CHO_DUYET' && canonical !== 'DANG_XEM_XET') {
    throw new BadRequestException(
      'Chỉ có thể rút đơn khi hồ sơ đang chờ duyệt hoặc đang được xem xét.',
    );
  }

  const now = new Date();
  const cleanReason = reason?.trim().slice(0, 500) || null;
  const candidateName =
    candidate.tenUngVien || candidate.taiKhoan?.tenNguoiDung || 'Ứng viên';

  await prisma.$transaction(async (tx) => {
    await tx.donXinViec.update({
      where: { maDon },
      data: {
        trangThai: 'DA_RUT',
        lyDoRut: cleanReason,
        ngayRut: now,
      },
    });

    await tx.thongBao.create({
      data: {
        maTaiKhoan: application.congViec.nhaTuyenDung.maTaiKhoan,
        tieuDe: `Ứng viên rút đơn: ${candidateName}`.slice(0, 255),
        noiDung: `${candidateName} đã rút đơn ứng tuyển vị trí "${application.congViec.tenCongViec}"${cleanReason ? `. Lý do: ${cleanReason}` : '.'}`,
        trangThai: 'CHUA_DOC',
        duongDan: `/applications/${maDon}`.slice(0, 255),
      },
    });
  });

  return {
    message: 'Đã rút đơn ứng tuyển thành công.',
    applicationStatus: 'DA_RUT',
    withdrawReason: cleanReason,
    withdrawnAt: now.toISOString(),
  };
}

export async function respondToInterviewHelper(
  prisma: PrismaService,
  userId: string,
  maDon: string,
  maLich: string,
  dto: RespondInterviewDto,
) {
  const candidate = await prisma.ungVien.findUnique({
    where: { maTaiKhoan: userId },
    select: {
      maUngVien: true,
      tenUngVien: true,
      taiKhoan: { select: { tenNguoiDung: true } },
    },
  });
  if (!candidate) {
    throw new NotFoundException('Hồ sơ ứng viên này không tồn tại.');
  }

  const interview = await prisma.lichPhongVan.findFirst({
    where: {
      maLich,
      maDon,
      donXinViec: { maUngVien: candidate.maUngVien, deletedAt: null },
    },
    include: {
      donXinViec: {
        include: {
          congViec: {
            select: {
              tenCongViec: true,
              nhaTuyenDung: { select: { maTaiKhoan: true } },
            },
          },
        },
      },
    },
  });

  if (!interview) {
    throw new NotFoundException('Không tìm thấy lịch phỏng vấn này.');
  }

  if (isCancelledInterviewStatus(interview.trangThaiLich)) {
    throw new BadRequestException('Lịch phỏng vấn này đã bị hủy.');
  }

  const now = new Date();
  if (
    (dto.action === 'CONFIRM' || dto.action === 'RESCHEDULE_REQUEST') &&
    interview.thoiGian &&
    new Date(interview.thoiGian).getTime() <= now.getTime()
  ) {
    throw new BadRequestException(
      'Không thể xác nhận hoặc đề xuất đổi lịch phỏng vấn đã qua thời gian diễn ra.',
    );
  }

  const cleanProposedTime = dto.proposedTime?.trim().slice(0, 255) || null;
  const cleanMessage = dto.message?.trim().slice(0, 500) || null;

  if (dto.action === 'RESCHEDULE_REQUEST' && !cleanProposedTime) {
    throw new BadRequestException(
      'Vui lòng nhập khung thời gian đề xuất đổi lịch.',
    );
  }
  if (dto.action === 'DECLINE' && !cleanMessage) {
    throw new BadRequestException('Vui lòng nhập lý do từ chối phỏng vấn.');
  }

  const statusMap = {
    CONFIRM: 'DA_XAC_NHAN',
    RESCHEDULE_REQUEST: 'DE_XUAT_DOI_LICH',
    DECLINE: 'TU_CHOI',
  } as const;
  const nextStatus = statusMap[dto.action];

  const candidateName =
    candidate.tenUngVien || candidate.taiKhoan?.tenNguoiDung || 'Ứng viên';
  const jobTitle = interview.donXinViec.congViec.tenCongViec;

  const notifCopy =
    dto.action === 'CONFIRM'
      ? {
          title: `Ứng viên xác nhận phỏng vấn: ${candidateName}`,
          content: `${candidateName} đã xác nhận tham gia buổi phỏng vấn vị trí "${jobTitle}".`,
        }
      : dto.action === 'RESCHEDULE_REQUEST'
        ? {
            title: `Ứng viên đề xuất đổi lịch phỏng vấn: ${candidateName}`,
            content: `${candidateName} đề xuất dời lịch phỏng vấn vị trí "${jobTitle}" sang: ${cleanProposedTime}${cleanMessage ? ` (Ghi chú: ${cleanMessage})` : ''}.`,
          }
        : {
            title: `Ứng viên từ chối phỏng vấn: ${candidateName}`,
            content: `${candidateName} đã từ chối buổi phỏng vấn vị trí "${jobTitle}". Lý do: ${cleanMessage}`,
          };

  await prisma.$transaction(async (tx) => {
    await tx.lichPhongVan.update({
      where: { maLich },
      data: {
        trangThaiLich: nextStatus,
        phanHoiUngVien: cleanMessage,
        thoiGianDeXuat:
          dto.action === 'RESCHEDULE_REQUEST' ? cleanProposedTime : null,
        ngayPhanHoi: now,
      },
    });

    await tx.thongBao.create({
      data: {
        maTaiKhoan: interview.donXinViec.congViec.nhaTuyenDung.maTaiKhoan,
        tieuDe: notifCopy.title.slice(0, 255),
        noiDung: notifCopy.content,
        trangThai: 'CHUA_DOC',
        duongDan: `/applications/${maDon}`.slice(0, 255),
      },
    });
  });

  return {
    message: 'Đã gửi phản hồi lịch phỏng vấn tới Nhà tuyển dụng.',
    status: nextStatus,
    candidateResponse: cleanMessage,
    proposedTime:
      dto.action === 'RESCHEDULE_REQUEST' ? cleanProposedTime : null,
    respondedAt: now.toISOString(),
  };
}
