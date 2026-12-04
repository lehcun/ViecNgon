import { IsIn, IsOptional } from 'class-validator';
import type { DashboardChartRange, EmployerScope } from '@viecngon/types';

export class GetDashboardOverviewQueryDto {
  @IsOptional()
  @IsIn(['7d', '30d'])
  range?: DashboardChartRange;

  @IsOptional()
  @IsIn(['company', 'mine'])
  scope?: EmployerScope;
}
