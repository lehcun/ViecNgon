import * as ExcelJS from 'exceljs';
import type { AdminAuditLogItem, AdminAuditLogSummary } from '@viecngon/types';

export const AUDIT_EXPORT_MAX_ROWS = 10_000;

const HEADER_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF1E3A8A' },
};

const ALT_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFF8FAFC' },
};

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
};

function sanitizeFormulaPrefix(value: string | null | undefined): string {
  const text = (value ?? '').trim();
  if (/^[=+\-@]/.test(text)) {
    return `'${text}`;
  }
  return text;
}

function formatDateTimeVi(dateInput: string | Date): string {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function escapeCsvCell(value: string | null | undefined): string {
  const safe = sanitizeFormulaPrefix(value);
  const needsQuotes = /[",\r\n]/.test(safe);
  const escaped = safe.replace(/"/g, '""');
  return needsQuotes ? `"${escaped}"` : escaped;
}

export function buildAuditLogsCsvBuffer(items: AdminAuditLogItem[]): Buffer {
  const headers = [
    'Thoi gian',
    'Muc do',
    'Trang thai',
    'Vai tro',
    'Email nguoi thuc hien',
    'Module',
    'Hanh dong',
    'Doi tuong',
    'Ma doi tuong',
    'Mo ta',
    'Dia chi IP',
    'Request ID',
    'Chi tiet (JSON)',
  ];

  const rows = items.map((item) =>
    [
      formatDateTimeVi(item.createdAt),
      item.severity,
      item.status,
      item.actorRole,
      item.actorEmail || '',
      item.module,
      item.action,
      item.entityType || '',
      item.entityId || '',
      item.summary,
      item.ipAddress || '',
      item.requestId || '',
      item.metadata ? JSON.stringify(item.metadata) : '',
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  const csvContent = `\uFEFF${[headers.join(','), ...rows].join('\r\n')}`;
  return Buffer.from(csvContent, 'utf8');
}

export async function buildAuditLogsExcelBuffer(params: {
  items: AdminAuditLogItem[];
  summary: AdminAuditLogSummary;
  filterSummary: string;
  exportedBy: string;
}): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'ViecNgon Audit System';
  wb.created = new Date();

  const overviewSheet = wb.addWorksheet('Tổng quan');
  overviewSheet.columns = [{ width: 32 }, { width: 60 }];
  overviewSheet.addRow(['BÁO CÁO NHẬT KÝ HOẠT ĐỘNG HỆ THỐNG VIECNGON']);
  overviewSheet.mergeCells('A1:B1');
  overviewSheet.getCell('A1').font = { bold: true, size: 14 };
  overviewSheet.getRow(1).height = 28;

  const metaRows: [string, string | number][] = [
    ['Thời gian xuất báo cáo', formatDateTimeVi(new Date())],
    ['Quản trị viên thực hiện', sanitizeFormulaPrefix(params.exportedBy)],
    ['Bộ lọc đang áp dụng', sanitizeFormulaPrefix(params.filterSummary)],
    ['Số bản ghi trong file xuất', params.items.length],
    ['Tổng sự kiện khớp điều kiện', params.summary.total],
    ['Cảnh báo bảo mật (WARN / CRITICAL)', params.summary.securityAlerts],
    ['Thao tác quản trị (ADMIN)', params.summary.adminActions],
    ['Thao tác thất bại (FAILED)', params.summary.failedActions],
  ];

  metaRows.forEach(([label, val]) => {
    const row = overviewSheet.addRow([label, val]);
    row.height = 22;
    row.getCell(1).font = { bold: true };
    row.eachCell((cell) => {
      cell.border = THIN_BORDER;
      cell.alignment = { vertical: 'middle' };
    });
  });

  const detailSheet = wb.addWorksheet('Nhật ký chi tiết');
  detailSheet.columns = [
    { header: 'Thời gian', key: 'createdAt', width: 21 },
    { header: 'Mức độ', key: 'severity', width: 12 },
    { header: 'Trạng thái', key: 'status', width: 12 },
    { header: 'Vai trò', key: 'actorRole', width: 16 },
    { header: 'Email thực hiện', key: 'actorEmail', width: 28 },
    { header: 'Module', key: 'module', width: 14 },
    { header: 'Hành động', key: 'action', width: 30 },
    { header: 'Đối tượng', key: 'entity', width: 26 },
    { header: 'Mô tả chi tiết', key: 'summary', width: 48 },
    { header: 'Địa chỉ IP', key: 'ipAddress', width: 18 },
    { header: 'Metadata JSON', key: 'metadata', width: 42 },
  ];

  const headerRow = detailSheet.getRow(1);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = HEADER_FILL;
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = THIN_BORDER;
  });

  params.items.forEach((item, idx) => {
    const entityLabel = item.entityType
      ? `${item.entityType}${item.entityId ? `:${item.entityId}` : ''}`
      : item.entityId || '—';
    const row = detailSheet.addRow({
      createdAt: formatDateTimeVi(item.createdAt),
      severity: item.severity,
      status: item.status,
      actorRole: item.actorRole,
      actorEmail: sanitizeFormulaPrefix(item.actorEmail || '—'),
      module: item.module,
      action: sanitizeFormulaPrefix(item.action),
      entity: sanitizeFormulaPrefix(entityLabel),
      summary: sanitizeFormulaPrefix(item.summary),
      ipAddress: sanitizeFormulaPrefix(item.ipAddress || '—'),
      metadata: item.metadata
        ? sanitizeFormulaPrefix(JSON.stringify(item.metadata))
        : '',
    });

    row.height = 22;
    row.eachCell((cell) => {
      if (idx % 2 === 1) {
        cell.fill = ALT_FILL;
      }
      cell.border = THIN_BORDER;
      cell.alignment = { vertical: 'middle', wrapText: false };
    });
  });

  const arrayBuffer = await wb.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
