import { IsNotEmpty, IsString } from 'class-validator';

export class ReassignJobDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng chọn nhân sự HR tiếp nhận.' })
  targetMaNTD: string;
}
