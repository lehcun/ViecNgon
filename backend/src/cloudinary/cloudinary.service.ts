import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';

export interface UploadedBinaryFile {
  buffer: Buffer;
  mimetype: string;
  size?: number;
  originalname?: string;
}

/**
 * Chuẩn hóa tên file sang ASCII sạch đẹp (không dấu, chỉ gồm chữ, số, _, -)
 * và sửa lỗi mojibake Latin-1 từ Multer nếu có.
 */
export function sanitizeCvFileName(rawName?: string): string {
  const fallback = 'CV_ViecNgon.pdf';
  if (!rawName || !rawName.trim()) return fallback;

  let decoded = rawName.trim();
  if (/[ÃÄÅÆÂ][\x80-\xBF]|áº|á»/.test(decoded)) {
    try {
      const utf8Candidate = Buffer.from(decoded, 'latin1').toString('utf8');
      if (!utf8Candidate.includes('\uFFFD')) {
        decoded = utf8Candidate;
      }
    } catch {
      // Giữ nguyên chuỗi gốc nếu không decode được
    }
  }

  const withoutExt = decoded.replace(/\.pdf$/i, '');
  let ascii = withoutExt
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/_+/g, '_');
  while (ascii.startsWith('_')) ascii = ascii.slice(1);
  while (ascii.endsWith('_')) ascii = ascii.slice(0, -1);

  const safeBase = (ascii || 'CV_ViecNgon').slice(0, 120);
  return `${safeBase}.pdf`;
}

@Injectable()
export class CloudinaryService {
  constructor() {
    // Cấu hình Cloudinary ngay khi Service được khởi tạo
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
  }

  /**
   * Hàm upload file (nhận vào buffer từ Multer và trả về URL)
   */
  async uploadCvPdf(file: UploadedBinaryFile): Promise<string> {
    if (!file || !file.buffer) {
      throw new BadRequestException('Không tìm thấy tệp CV hợp lệ.');
    }

    if (file.mimetype !== 'application/pdf') {
      throw new BadRequestException('Chỉ hỗ trợ định dạng PDF cho CV.');
    }

    if (file.buffer.subarray(0, 4).toString('ascii') !== '%PDF') {
      throw new BadRequestException(
        'Nội dung file không đúng định dạng PDF hợp lệ.',
      );
    }

    if ((file.size ?? file.buffer.length) > 5 * 1024 * 1024) {
      throw new BadRequestException('Dung lượng tệp CV tối đa là 5MB.');
    }

    const cleanBaseName = sanitizeCvFileName(file.originalname).replace(
      /\.pdf$/i,
      '',
    );
    const shortSuffix = randomUUID().slice(0, 8);
    const publicId = `${cleanBaseName}_${shortSuffix}`;

    return this.uploadBuffer(
      file,
      {
        folder: 'viecngon_cvs',
        public_id: publicId,
        resource_type: 'auto',
        overwrite: false,
      },
      'Lỗi khi upload lên Cloudinary:',
      'Upload file lên Cloud thất bại!',
    );
  }

  /**
   * Upload ảnh lên thư mục tùy chọn trên Cloudinary (Banner Spotlight, Logo...)
   */
  async uploadImage(
    file: UploadedBinaryFile,
    folder = 'viecngon_banners',
  ): Promise<string> {
    const allowedMimeTypes = new Set([
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
    ]);

    if (!file || !file.buffer) {
      throw new BadRequestException('Không tìm thấy tệp hình ảnh hợp lệ');
    }

    if (!allowedMimeTypes.has(file.mimetype)) {
      throw new BadRequestException(
        'Chỉ hỗ trợ ảnh định dạng JPG, PNG, WEBP hoặc GIF',
      );
    }

    if ((file.size ?? file.buffer.length) > 5 * 1024 * 1024) {
      throw new BadRequestException('Dung lượng ảnh tối đa là 5MB');
    }

    return this.uploadBuffer(
      file,
      {
        folder,
        resource_type: 'image',
      },
      'Lỗi khi upload ảnh lên Cloudinary:',
      'Upload ảnh lên Cloud thất bại!',
    );
  }

  /**
   * Upload Giấy phép kinh doanh (PDF, JPG, PNG, WEBP <= 5MB) cho quy trình KYB
   */
  async uploadBusinessLicense(file: UploadedBinaryFile): Promise<string> {
    const allowedMimeTypes = new Set([
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
    ]);

    if (!file || !file.buffer) {
      throw new BadRequestException(
        'Vui lòng tải lên tệp Giấy phép kinh doanh hợp lệ.',
      );
    }

    if (!allowedMimeTypes.has(file.mimetype)) {
      throw new BadRequestException(
        'Giấy phép kinh doanh chỉ hỗ trợ định dạng PDF, JPG, PNG hoặc WEBP.',
      );
    }

    if (
      file.mimetype === 'application/pdf' &&
      file.buffer.subarray(0, 4).toString('ascii') !== '%PDF'
    ) {
      throw new BadRequestException('Tệp PDF Giấy phép kinh doanh không hợp lệ.');
    }

    if ((file.size ?? file.buffer.length) > 5 * 1024 * 1024) {
      throw new BadRequestException(
        'Dung lượng tệp Giấy phép kinh doanh tối đa là 5MB.',
      );
    }

    return this.uploadBuffer(
      file,
      {
        folder: 'viecngon_business_licenses',
        resource_type: 'auto',
      },
      'Lỗi khi upload GPKD lên Cloudinary:',
      'Upload Giấy phép kinh doanh lên Cloud thất bại!',
    );
  }

  private async uploadBuffer(
    file: UploadedBinaryFile,
    options: {
      folder: string;
      resource_type: 'auto' | 'image';
      public_id?: string;
      overwrite?: boolean;
    },
    logPrefix: string,
    errorMessage: string,
  ): Promise<string> {
    try {
      const b64 = file.buffer.toString('base64');
      const dataURI = `data:${file.mimetype};base64,${b64}`;
      const result = await cloudinary.uploader.upload(dataURI, options);
      return result.secure_url;
    } catch (error) {
      console.error(logPrefix, error);
      throw new Error(errorMessage);
    }
  }
}
