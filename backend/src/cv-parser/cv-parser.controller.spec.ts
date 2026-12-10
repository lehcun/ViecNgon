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
  } as UploadedPdfFile;

  it('chặn parse CV nếu chưa có aiDataConsentAt và aiConsentAccepted !== "true"', async () => {
    const prisma = createPrismaMock();
    prisma.taiKhoan.findUnique.mockResolvedValue({
      aiDataConsentAt: null,
      email: 'uv@gmail.com',
    });
    const parserService = {
      extractTextFromPdf: jest.fn(),
      parseCvPdf: jest.fn(),
    } as unknown as CvParserService;

    const controller = new CvParserController(
      parserService,
      prisma as unknown as PrismaService,
    );

    await expect(
      controller.parseCv('tk-1', sampleFile, undefined),
    ).rejects.toThrow(BadRequestException);
    expect(parserService.extractTextFromPdf).not.toHaveBeenCalled();
    expect(parserService.parseCvPdf).not.toHaveBeenCalled();
  });

  it('ghi nhận aiDataConsentAt sau khi trích xuất PDF hợp lệ và trước khi gọi Gemini parseCvPdf', async () => {
    const callOrder: string[] = [];
    const prisma = createPrismaMock();
    prisma.taiKhoan.findUnique.mockResolvedValue({
      aiDataConsentAt: null,
      email: 'uv@gmail.com',
    });
    prisma.taiKhoan.update.mockImplementation(async () => {
      callOrder.push('consent_update');
      return {};
    });

    const parserService = {
      extractTextFromPdf: jest.fn().mockImplementation(async () => {
        callOrder.push('extract_pdf');
        return 'A'.repeat(100);
      }),
      parseCvPdf: jest.fn().mockImplementation(async () => {
        callOrder.push('parse_gemini');
        return {
          parsedData: { fullName: 'Test', skills: [] },
          uploadedFile: { fileName: 'cv.pdf', fileUrl: 'https://cdn/cv.pdf' },
        };
      }),
    } as unknown as CvParserService;

    const controller = new CvParserController(
      parserService,
      prisma as unknown as PrismaService,
    );

    const res = await controller.parseCv('tk-1', sampleFile, 'true');
    expect(callOrder).toEqual(['extract_pdf', 'consent_update', 'parse_gemini']);
    expect(parserService.parseCvPdf).toHaveBeenCalledWith(
      sampleFile,
      'A'.repeat(100),
    );
    expect(res.uploadedFile.fileName).toBe('cv.pdf');
  });

  it('không ghi consent nếu PDF không hợp lệ, nhưng vẫn giữ consent nếu Gemini lỗi sau bước extract', async () => {
    const prisma = createPrismaMock();
    prisma.taiKhoan.findUnique.mockResolvedValue({
      aiDataConsentAt: null,
      email: 'uv@gmail.com',
    });
    const badParser = {
      extractTextFromPdf: jest
        .fn()
        .mockRejectedValue(new BadRequestException('PDF lỗi')),
      parseCvPdf: jest.fn(),
    } as unknown as CvParserService;

    const controller1 = new CvParserController(
      badParser,
      prisma as unknown as PrismaService,
    );
    await expect(
      controller1.parseCv('tk-1', sampleFile, 'true'),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.taiKhoan.update).not.toHaveBeenCalled();

    const failingGeminiParser = {
      extractTextFromPdf: jest.fn().mockResolvedValue('A'.repeat(100)),
      parseCvPdf: jest.fn().mockRejectedValue(new Error('Gemini 503')),
    } as unknown as CvParserService;
    const controller2 = new CvParserController(
      failingGeminiParser,
      prisma as unknown as PrismaService,
    );
    await expect(
      controller2.parseCv('tk-1', sampleFile, 'true'),
    ).rejects.toThrow('Gemini 503');
    expect(prisma.taiKhoan.update).toHaveBeenCalledTimes(1);
  });
});
