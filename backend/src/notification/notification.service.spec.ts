import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock } from 'src/test/prisma-mock.util';
import { NotificationFilter } from './dto/get-notifications.dto';
import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;
  let prisma: ReturnType<typeof createPrismaMock>;

  beforeEach(async () => {
    prisma = createPrismaMock();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<NotificationService>(NotificationService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('lọc danh sách thông báo theo từ khóa q và trạng thái UNREAD dùng groupBy', async () => {
    prisma.thongBao.findMany.mockResolvedValue([
      {
        maThongBao: 'tb-1',
        tieuDe: 'Nhà tuyển dụng mới chờ kích hoạt: MoMo',
        noiDung: 'HR MoMo vừa đăng ký',
        trangThai: 'CHUA_DOC',
        ngayTao: new Date('2026-04-01T08:00:00.000Z'),
      },
    ]);
    prisma.thongBao.groupBy.mockResolvedValue([
      { trangThai: 'CHUA_DOC', _count: { _all: 1 } },
      { trangThai: 'DA_DOC', _count: { _all: 2 } },
    ]);
    prisma.thongBao.count.mockResolvedValueOnce(1);

    const res = await service.getNotifications('admin-1', {
      filter: NotificationFilter.UNREAD,
      q: 'MoMo',
      page: 1,
      limit: 10,
    });

    expect(res.data).toHaveLength(1);
    expect(res.total).toBe(1);
    expect(res.unreadCount).toBe(1);
    expect(res.allCount).toBe(3);
  });

  it('kẹp limit tối đa 100 và bỏ qua truy vấn count thừa khi không có từ khóa q', async () => {
    prisma.thongBao.findMany.mockResolvedValue([]);
    prisma.thongBao.groupBy.mockResolvedValue([
      { trangThai: 'CHUA_DOC', _count: { _all: 4 } },
      { trangThai: 'DA_DOC', _count: { _all: 6 } },
    ]);

    const res = await service.getNotifications('user-1', {
      filter: NotificationFilter.UNREAD,
      page: 1,
      limit: 999999,
    });

    expect(res.limit).toBe(100);
    expect(res.total).toBe(4);
    expect(res.allCount).toBe(10);
    expect(prisma.thongBao.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 100 }),
    );
    expect(prisma.thongBao.count).not.toHaveBeenCalled();
  });

  it('chặn xóa thông báo không thuộc sở hữu hoặc xóa trùng bằng deleteMany (anti-IDOR)', async () => {
    prisma.thongBao.deleteMany.mockResolvedValue({ count: 0 });

    await expect(
      service.deleteNotification('tb-other', 'admin-1'),
    ).rejects.toThrow(NotFoundException);
  });

  it('xóa thành công 1 thông báo thuộc sở hữu của Admin', async () => {
    prisma.thongBao.deleteMany.mockResolvedValue({ count: 1 });

    const res = await service.deleteNotification('tb-1', 'admin-1');

    expect(res.deletedCount).toBe(1);
    expect(prisma.thongBao.deleteMany).toHaveBeenCalledWith({
      where: { maThongBao: 'tb-1', maTaiKhoan: 'admin-1' },
    });
  });

  it('xóa toàn bộ thông báo đã đọc của người dùng hiện tại', async () => {
    prisma.thongBao.deleteMany.mockResolvedValue({ count: 4 });

    const res = await service.deleteReadNotifications('admin-1');

    expect(res.deletedCount).toBe(4);
    expect(prisma.thongBao.deleteMany).toHaveBeenCalledWith({
      where: { maTaiKhoan: 'admin-1', trangThai: 'DA_DOC' },
    });
  });

  it('tài khoản HR nhận danh sách phân trang có actionUrl và bị chặn đánh dấu đã đọc thông báo của người khác (anti-IDOR)', async () => {
    prisma.thongBao.findMany.mockResolvedValue([
      {
        maThongBao: 'tb-hr-1',
        tieuDe: 'Ứng viên mới: Nguyễn Minh Tuấn',
        noiDung: 'AI Match 92% phù hợp',
        trangThai: 'CHUA_DOC',
        duongDan: '/applications/app-1',
        ngayTao: new Date('2026-12-04T06:00:00.000Z'),
      },
    ]);
    prisma.thongBao.groupBy.mockResolvedValue([
      { trangThai: 'CHUA_DOC', _count: { _all: 1 } },
      { trangThai: 'DA_DOC', _count: { _all: 2 } },
    ]);

    const res = await service.getNotifications('hr-1', {
      filter: NotificationFilter.ALL,
      page: 1,
      limit: 5,
    });

    expect(res.data[0]).toMatchObject({
      id: 'tb-hr-1',
      actionUrl: '/applications/app-1',
      status: 'CHUA_DOC',
    });
    expect(res.unreadCount).toBe(1);
    expect(res.readCount).toBe(2);
    expect(res.allCount).toBe(3);

    prisma.thongBao.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.markAsRead('tb-other', 'hr-1')).rejects.toThrow(
      NotFoundException,
    );
  });
});
