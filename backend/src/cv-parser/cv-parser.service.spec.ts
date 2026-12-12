import {
  BadRequestException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { GeminiService } from 'src/ai/gemini.service';
import type { CloudinaryService } from 'src/cloudinary/cloudinary.service';
import { CvParserService, type UploadedPdfFile } from './cv-parser.service';

const mockGetText = jest.fn();
const mockDestroy = jest.fn();

jest.mock('pdf-parse', () => ({
  PDFParse: jest.fn().mockImplementation(() => ({
    getText: mockGetText,
    destroy: mockDestroy,
  })),
}));

describe('CvParserService', () => {
  let service: CvParserService;
  let geminiService: { generateStructuredJson: jest.Mock };
  let cloudinaryService: { uploadCvPdf: jest.Mock };

  beforeEach(() => {
    jest.clearAllMocks();
    mockDestroy.mockResolvedValue(undefined);
    geminiService = { generateStructuredJson: jest.fn() };
    cloudinaryService = { uploadCvPdf: jest.fn() };
    service = new CvParserService(
      geminiService as unknown as GeminiService,
      cloudinaryService as unknown as CloudinaryService,
    );
  });

  it('chặn buffer rỗng hoặc sai magic bytes %PDF', async () => {
    await expect(
      service.extractTextFromPdf(Buffer.from('')),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.extractTextFromPdf(Buffer.from('<html>not pdf</html>')),
    ).rejects.toThrow(BadRequestException);
  });

  it('chặn PDF scan (< 50 ký tự) và luôn gọi parser.destroy() trong finally kể cả khi lỗi', async () => {
    mockGetText.mockResolvedValueOnce({ text: 'ngắn' });
    await expect(
      service.extractTextFromPdf(Buffer.from('%PDF-1.4\nbody')),
    ).rejects.toThrow(UnprocessableEntityException);
    expect(mockDestroy).toHaveBeenCalledTimes(1);

    mockGetText.mockRejectedValueOnce(new Error('Corrupted stream'));
    await expect(
      service.extractTextFromPdf(Buffer.from('%PDF-1.4\nbody')),
    ).rejects.toThrow(UnprocessableEntityException);
    expect(mockDestroy).toHaveBeenCalledTimes(2);
  });

  it('cắt text tối đa 30000 ký tự và giải phóng parser', async () => {
    mockGetText.mockResolvedValueOnce({ text: 'X'.repeat(35000) });
    const text = await service.extractTextFromPdf(
      Buffer.from('%PDF-1.4\nvalid'),
    );
    expect(text).toHaveLength(30000);
    expect(mockDestroy).toHaveBeenCalledTimes(1);
  });

  it('dùng preExtractedText không đọc lại PDF và sửa tên file tiếng Việt mojibake khi trả về', async () => {
    geminiService.generateStructuredJson.mockResolvedValue({
      fullName: 'Nguyễn Văn A',
      skills: [],
      experiences: [],
      educations: [],
      certificates: [],
    });
    cloudinaryService.uploadCvPdf.mockResolvedValue('https://cdn/cv.pdf');

    const mojibakeName = Buffer.from('Nguyễn_Văn_A.pdf', 'utf8').toString(
      'latin1',
    );
    const file: UploadedPdfFile = {
      originalname: mojibakeName,
      mimetype: 'application/pdf',
      size: 100,
      buffer: Buffer.from('%PDF-1.4\n'),
    };

    const res = await service.parseCvPdf(file, 'Pre extracted CV text');

    expect(mockGetText).not.toHaveBeenCalled();
    expect(res.uploadedFile.fileName).toBe('Nguyen_Van_A.pdf');
    expect(res.uploadedFile.fileUrl).toBe('https://cdn/cv.pdf');
  });
});
