import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { v2 as cloudinary } from 'cloudinary';
import {
  CloudinaryService,
  sanitizeCvFileName,
  type UploadedBinaryFile,
} from './cloudinary.service';

describe('CloudinaryService', () => {
  let service: CloudinaryService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [CloudinaryService],
    }).compile();

    service = module.get<CloudinaryService>(CloudinaryService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('sanitizeCvFileName', () => {
    it('chuyển tiếng Việt có dấu thành ASCII sạch và giữ đuôi .pdf', () => {
      expect(sanitizeCvFileName('Nguyễn Văn Đạt - CV!@#.pdf')).toBe(
        'Nguyen_Van_Dat_-_CV.pdf',
      );
    });

    it('sửa lỗi mojibake Latin-1 từ Multer', () => {
      const mojibake = Buffer.from('Nguyễn_Văn_A.pdf', 'utf8').toString(
        'latin1',
      );
      expect(sanitizeCvFileName(mojibake)).toBe('Nguyen_Van_A.pdf');
    });

    it('dùng tên mặc định khi rỗng và cắt tối đa 120 ký tự phần tên', () => {
      expect(sanitizeCvFileName('   ')).toBe('CV_ViecNgon.pdf');
      expect(sanitizeCvFileName(undefined)).toBe('CV_ViecNgon.pdf');
      const longName = `${'a'.repeat(150)}.pdf`;
      expect(sanitizeCvFileName(longName)).toBe(`${'a'.repeat(120)}.pdf`);
    });
  });

  describe('uploadCvPdf', () => {
    it('từ chối file sai mimetype hoặc giả mạo magic bytes %PDF hoặc quá 5MB', async () => {
      await expect(
        service.uploadCvPdf({
          mimetype: 'text/html',
          buffer: Buffer.from('<html></html>'),
          originalname: 'evil.html',
        }),
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.uploadCvPdf({
          mimetype: 'application/pdf',
          buffer: Buffer.from('<svg onload=alert(1)>'),
          originalname: 'fake.pdf',
        }),
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.uploadCvPdf({
          mimetype: 'application/pdf',
          buffer: Buffer.from('%PDF-1.4\n'),
          size: 5 * 1024 * 1024 + 1,
          originalname: 'big.pdf',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('upload PDF hợp lệ với public_id có hậu tố 8 ký tự và overwrite=false', async () => {
      const uploadSpy = jest
        .spyOn(cloudinary.uploader, 'upload')
        .mockResolvedValue({
          secure_url: 'https://res.cloudinary.com/demo/cv.pdf',
        } as never);

      const file: UploadedBinaryFile = {
        mimetype: 'application/pdf',
        buffer: Buffer.from('%PDF-1.4\nHello'),
        size: 15,
        originalname: 'CV.pdf',
      };

      const url = await service.uploadCvPdf(file);

      expect(url).toBe('https://res.cloudinary.com/demo/cv.pdf');
      expect(uploadSpy).toHaveBeenCalledWith(
        expect.stringContaining('data:application/pdf;base64,'),
        expect.objectContaining({
          folder: 'viecngon_cvs',
          resource_type: 'auto',
          overwrite: false,
          public_id: expect.stringMatching(/^CV_[0-9a-f]{8}$/),
        }),
      );
    });
  });

  describe('uploadImage & uploadBusinessLicense', () => {
    it('chặn ảnh sai mimetype hoặc vượt quá 5MB', async () => {
      await expect(
        service.uploadImage({
          mimetype: 'image/svg+xml',
          buffer: Buffer.from('<svg/>'),
        }),
      ).rejects.toThrow(BadRequestException);

      await expect(
        service.uploadImage({
          mimetype: 'image/png',
          buffer: Buffer.from('png'),
          size: 5 * 1024 * 1024 + 1,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('chặn GPKD PDF giả mạo không có magic bytes %PDF', async () => {
      await expect(
        service.uploadBusinessLicense({
          mimetype: 'application/pdf',
          buffer: Buffer.from('NOT_A_PDF'),
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
