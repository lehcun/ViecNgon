import { formatSalaryDisplay } from './format-salary';

describe('formatSalaryDisplay', () => {
  it('hiển thị mức lương dưới 1 triệu bằng VNĐ và giữ 1 chữ số thập phân cho triệu', () => {
    expect(formatSalaryDisplay(400_000, 900_000)).toBe(
      '400.000 - 900.000 VNĐ',
    );
    expect(formatSalaryDisplay(15_500_000, 25_000_000)).toBe('15.5 - 25 triệu');
    expect(formatSalaryDisplay(500_000, null)).toBe('Từ 500.000 VNĐ');
    expect(formatSalaryDisplay(null, 18_500_000)).toBe('Lên đến 18.5 triệu');
    expect(formatSalaryDisplay(0, null)).toBe('Thỏa thuận');
  });
});
