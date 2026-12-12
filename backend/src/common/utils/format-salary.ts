import { Decimal } from '@prisma/client/runtime/library'; // Hoặc định nghĩa type linh hoạt bên dưới

// Kiểu dữ liệu chấp nhận cả primitive (number, string) lẫn Prisma Decimal
type SalaryInput =
  | number
  | string
  | Decimal
  | { toNumber(): number }
  | null
  | undefined;

interface FormatSalaryOptions {
  /**
   * Style hiển thị:
   * - 'compact': "10 - 20 triệu" hoặc "Từ 15 triệu"
   * - 'full': "10.000.000 - 20.000.000 VNĐ"
   * @default 'compact'
   */
  style?: 'compact' | 'full';
  fallbackText?: string;
}

/**
 * Hàm ép kiểu an toàn từ Decimal/String/Number sang number
 */
function parseSalaryToNumber(val: SalaryInput): number {
  if (!val) return 0;
  // Nếu là Decimal của Prisma
  if (
    typeof val === 'object' &&
    'toNumber' in val &&
    typeof val.toNumber === 'function'
  ) {
    return val.toNumber();
  }
  return Number(val) || 0;
}

function formatMillions(val: number): string {
  if (val >= 1_000_000) {
    const m = val / 1_000_000;
    return Number.isInteger(m) ? `${m}` : m.toFixed(1).replace(/\.0$/, '');
  }
  return val.toLocaleString('vi-VN');
}

/**
 * Chuyển đổi mức lương thành chuỗi hiển thị thân thiện
 */
export function formatSalaryDisplay(
  minSalary?: SalaryInput,
  maxSalary?: SalaryInput,
  options: FormatSalaryOptions = {},
): string {
  const { style = 'compact', fallbackText = 'Thỏa thuận' } = options;

  // Chuyển đổi Prisma Decimal sang number an toàn
  const min = parseSalaryToNumber(minSalary);
  const max = parseSalaryToNumber(maxSalary);

  // Trường hợp không nhập lương hoặc <= 0
  if ((!min || min <= 0) && (!max || max <= 0)) {
    return fallbackText;
  }

  // 1. Hiển thị ngắn gọn theo "triệu" hoặc "VNĐ" nếu dưới 1 triệu
  if (style === 'compact') {
    if (min > 0 && max > 0) {
      if (min >= 1_000_000 || max >= 1_000_000) {
        return `${formatMillions(min)} - ${formatMillions(max)} triệu`;
      }
      return `${min.toLocaleString('vi-VN')} - ${max.toLocaleString('vi-VN')} VNĐ`;
    }
    if (min > 0) {
      return min >= 1_000_000
        ? `Từ ${formatMillions(min)} triệu`
        : `Từ ${min.toLocaleString('vi-VN')} VNĐ`;
    }
    if (max > 0) {
      return max >= 1_000_000
        ? `Lên đến ${formatMillions(max)} triệu`
        : `Lên đến ${max.toLocaleString('vi-VN')} VNĐ`;
    }
  }

  // 2. Hiển thị đầy đủ định dạng VNĐ
  const minFormatted = min > 0 ? min.toLocaleString('vi-VN') : null;
  const maxFormatted = max > 0 ? max.toLocaleString('vi-VN') : null;

  if (minFormatted && maxFormatted) {
    return `${minFormatted} - ${maxFormatted} VNĐ`;
  }
  if (minFormatted) {
    return `Từ ${minFormatted} VNĐ`;
  }
  if (maxFormatted) {
    return `Lên đến ${maxFormatted} VNĐ`;
  }

  return fallbackText;
}
