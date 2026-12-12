import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class SendEmailDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  subject: string;

  @IsString()
  @IsNotEmpty()
  content: string; // Đây sẽ là chuỗi HTML từ React Quill
}
