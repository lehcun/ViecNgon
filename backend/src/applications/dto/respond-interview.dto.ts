import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class RespondInterviewDto {
  @IsIn(['CONFIRM', 'RESCHEDULE_REQUEST', 'DECLINE'], {
    message: 'Hành động phản hồi lịch phỏng vấn không hợp lệ',
  })
  action: 'CONFIRM' | 'RESCHEDULE_REQUEST' | 'DECLINE';

  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Nội dung phản hồi tối đa 500 ký tự' })
  message?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255, { message: 'Thời gian đề xuất tối đa 255 ký tự' })
  proposedTime?: string;
}
