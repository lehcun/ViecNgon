import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class CleanupAdminAuditLogsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Số ngày lưu trữ phải là số nguyên hợp lệ.' })
  @Min(30, { message: 'Thời gian lưu trữ tối thiểu là 30 ngày.' })
  @Max(3650, { message: 'Thời gian lưu trữ tối đa là 3650 ngày.' })
  retentionDays?: number = 180;
}
