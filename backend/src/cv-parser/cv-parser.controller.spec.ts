import { BadRequestException } from '@nestjs/common';
import type { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock } from 'src/test/prisma-mock.util';
import { CvParserController } from './cv-parser.controller';
import type { CvParserService, UploadedPdfFile } from './cv-parser.service';

describe('CvParserController', () => {
  const sampleFile: UploadedPdfFile = {
    fieldname: 'file',
    originalname: 'cv.pdf',
    encoding: '7bit',
    mimetype: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4\n'),
    size: 1024,
  };

  it('chặn parse CV nếu chưa có aiDataConsentAt và aiConsentAccepted !== "true"', async () => {
    const prisma = createPrismaMock();
    prisma.taiKhoan.findUnique.mockResolvedValue({
      aiDataConsentAt: null,
      email: 'uv@gmail.com',
    });
    const parserService = {
      parseCvPdf: jest.fn(),
    } as unknown as CvParserService;

    const controller = new CvParserController(
      parserService,
      prisma as unknown as PrismaService,
    );

    await expect(
      controller.parseCv('tk-1', sampleFile, undefined),
    ).rejects.toThrow(BadRequestException);
    expect(parserService.parseCvPdf).not.toHaveBeenCalled();
  });

  it('ghi nhận aiDataConsentAt lần đầu khi aiConsentAccepted === "true" và gọi parseCvPdf', async () => {
    const prisma = createPrismaMock();
    prisma.taiKhoan.findUnique.mockResolvedValue({
      aiDataConsentAt: null,
      email: 'uv@gmail.com',
    });
    const parserService = {
      parseCvPdf: jest.fn().mockResolvedValue({
        parsedData: { fullName: 'Test', skills: [] },
        uploadedFile: { fileName: 'cv.pdf', fileUrl: 'https://cdn/cv.pdf' },
      }),
    } as unknown as CvParserService;

    const controller = new CvParserController(
      parserService,
      prisma as unknown as PrismaService,
    );

    const res = await controller.parseCv('tk-1', sampleFile, 'true');
    expect(parserService.parseCvPdf).toHaveBeenCalledWith(sampleFile);
    expect(prisma.taiKhoan.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { maTaiKhoan: 'tk-1' },
        data: expect.objectContaining({ aiDataConsentAt: expect.any(Date) }),
      }),
    );
    expect(res.uploadedFile.fileName).toBe('cv.pdf');
  });
});
