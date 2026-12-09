import type {
  AdminApplicationStatsResponse,
  AdminChartPeriod,
  ApplicationStatusBreakdown,
  UserGrowthChartResponse,
  UserGrowthDataPoint,
} from '@viecngon/types';

export function calcDashboardGrowth(curr: number, prev: number): number {
  if (prev > 0) return Math.round(((curr - prev) / prev) * 100);
  return curr > 0 ? 100 : 0;
}

export function buildUserGrowthChartResponse(
  accounts: Array<{ vaiTro: string; ngayTao: Date }>,
  period: AdminChartPeriod,
): UserGrowthChartResponse {
  const candidatesCount = accounts.filter((a) => a.vaiTro === 'UNGVIEN').length;
  const employersCount = accounts.filter(
    (a) => a.vaiTro === 'NHATUYENDUNG',
  ).length;
  const now = new Date();
  const currentYear = now.getFullYear();

  if (period === 'quarterly') {
    const quarterLabels = ['Q1', 'Q2', 'Q3', 'Q4'];
    const candQ = [0, 0, 0, 0];
    const empQ = [0, 0, 0, 0];
    for (const acc of accounts) {
      const d = new Date(acc.ngayTao);
      if (d.getFullYear() !== currentYear) continue;
      const qIdx = Math.floor(d.getMonth() / 3);
      if (acc.vaiTro === 'UNGVIEN') candQ[qIdx]++;
      else empQ[qIdx]++;
    }
    const data: UserGrowthDataPoint[] = quarterLabels.map((label, idx) => ({
      label,
      candidates: candQ[idx],
      employers: empQ[idx],
      total: candQ[idx] + empQ[idx],
    }));
    const currQ = Math.floor(now.getMonth() / 3);
    const currPoint = data[currQ];
    const prevPoint = data[currQ > 0 ? currQ - 1 : 0];
    return {
      period: 'quarterly',
      subtitle: `Đăng ký Ứng viên & Nhà tuyển dụng · Q1 – Q4 ${currentYear}`,
      currentPeriodTotal: currPoint.total,
      growthPercent: calcDashboardGrowth(currPoint.total, prevPoint.total),
      comparisonLabel: currQ > 0 ? `so với ${prevPoint.label}` : 'cùng kỳ',
      summary: { candidates: candidatesCount, employers: employersCount },
      data,
    };
  }

  if (period === 'yearly') {
    const years = [
      currentYear - 3,
      currentYear - 2,
      currentYear - 1,
      currentYear,
    ];
    const candY = new Map<number, number>(years.map((y) => [y, 0]));
    const empY = new Map<number, number>(years.map((y) => [y, 0]));
    for (const acc of accounts) {
      const yr = new Date(acc.ngayTao).getFullYear();
      if (!candY.has(yr)) continue;
      if (acc.vaiTro === 'UNGVIEN') candY.set(yr, (candY.get(yr) ?? 0) + 1);
      else empY.set(yr, (empY.get(yr) ?? 0) + 1);
    }
    const data: UserGrowthDataPoint[] = years.map((yr) => {
      const candidates = candY.get(yr) ?? 0;
      const employers = empY.get(yr) ?? 0;
      return {
        label: String(yr),
        candidates,
        employers,
        total: candidates + employers,
      };
    });
    const currPoint = data[data.length - 1];
    const prevPoint = data[data.length - 2] ?? currPoint;
    return {
      period: 'yearly',
      subtitle: `Đăng ký Ứng viên & Nhà tuyển dụng · ${years[0]} – ${currentYear}`,
      currentPeriodTotal: currPoint.total,
      growthPercent: calcDashboardGrowth(currPoint.total, prevPoint.total),
      comparisonLabel: `so với năm ${prevPoint.label}`,
      summary: { candidates: candidatesCount, employers: employersCount },
      data,
    };
  }

  const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const candM = new Array<number>(12).fill(0);
  const empM = new Array<number>(12).fill(0);
  for (const acc of accounts) {
    const d = new Date(acc.ngayTao);
    if (d.getFullYear() !== currentYear) continue;
    const mIdx = d.getMonth();
    if (acc.vaiTro === 'UNGVIEN') candM[mIdx]++;
    else empM[mIdx]++;
  }
  const data: UserGrowthDataPoint[] = monthNames.map((label, idx) => ({
    label,
    candidates: candM[idx],
    employers: empM[idx],
    total: candM[idx] + empM[idx],
  }));
  const currentMonthIdx = now.getMonth();
  const currentPoint = data[currentMonthIdx] ?? data[data.length - 1];
  const prevPoint =
    data[currentMonthIdx > 0 ? currentMonthIdx - 1 : 0] ?? currentPoint;

  return {
    period: 'monthly',
    subtitle: `Đăng ký Ứng viên & Nhà tuyển dụng · Tháng 1 – Tháng 12/${currentYear}`,
    currentPeriodTotal: currentPoint.total,
    growthPercent: calcDashboardGrowth(currentPoint.total, prevPoint.total),
    comparisonLabel: `so với ${prevPoint.label}`,
    summary: { candidates: candidatesCount, employers: employersCount },
    data,
  };
}

export function buildApplicationStatsResponse(
  applications: Array<{ trangThai: string; ngayNop: Date }>,
  period: AdminChartPeriod,
): AdminApplicationStatsResponse {
  const totalApplications = applications.length;
  const statusBuckets = {
    CHO_DUYET: 0,
    DA_XEM: 0,
    PHONG_VAN: 0,
    TRUNG_TUYEN: 0,
    KHONG_PHU_HOP: 0,
  };

  for (const app of applications) {
    const st = (app.trangThai || '').toUpperCase().trim();
    if (st === 'DA_XEM' || st === 'VIEWED') {
      statusBuckets.DA_XEM++;
    } else if (st === 'PHONG_VAN' || st === 'PHU_HOP' || st === 'INTERVIEW') {
      statusBuckets.PHONG_VAN++;
    } else if (
      st === 'TRUNG_TUYEN' ||
      st === 'DA_TUYEN' ||
      st === 'HIRED' ||
      st === 'ACCEPTED'
    ) {
      statusBuckets.TRUNG_TUYEN++;
    } else if (
      st === 'KHONG_PHU_HOP' ||
      st === 'TU_CHUOI' ||
      st === 'REJECTED'
    ) {
      statusBuckets.KHONG_PHU_HOP++;
    } else {
      statusBuckets.CHO_DUYET++;
    }
  }

  const calcPct = (count: number) =>
    totalApplications > 0
      ? Number(((count / totalApplications) * 100).toFixed(1))
      : 0;

  const breakdown: ApplicationStatusBreakdown[] = [
    {
      status: 'CHO_DUYET',
      label: 'Chờ duyệt',
      count: statusBuckets.CHO_DUYET,
      percentage: calcPct(statusBuckets.CHO_DUYET),
      color: '#3B82F6',
    },
    {
      status: 'DA_XEM',
      label: 'Đã xem hồ sơ',
      count: statusBuckets.DA_XEM,
      percentage: calcPct(statusBuckets.DA_XEM),
      color: '#6366F1',
    },
    {
      status: 'PHONG_VAN',
      label: 'Mời phỏng vấn',
      count: statusBuckets.PHONG_VAN,
      percentage: calcPct(statusBuckets.PHONG_VAN),
      color: '#F59E0B',
    },
    {
      status: 'TRUNG_TUYEN',
      label: 'Trúng tuyển',
      count: statusBuckets.TRUNG_TUYEN,
      percentage: calcPct(statusBuckets.TRUNG_TUYEN),
      color: '#10B981',
    },
    {
      status: 'KHONG_PHU_HOP',
      label: 'Chưa phù hợp',
      count: statusBuckets.KHONG_PHU_HOP,
      percentage: calcPct(statusBuckets.KHONG_PHU_HOP),
      color: '#F43F5E',
    },
  ];

  const now = new Date();
  let currPeriodCount = 0;
  let prevPeriodCount = 0;

  for (const app of applications) {
    const d = new Date(app.ngayNop);
    if (Number.isNaN(d.getTime())) continue;

    if (period === 'yearly') {
      if (d.getFullYear() === now.getFullYear()) currPeriodCount++;
      else if (d.getFullYear() === now.getFullYear() - 1) prevPeriodCount++;
    } else if (period === 'quarterly') {
      const currQ = Math.floor(now.getMonth() / 3);
      const appQ = Math.floor(d.getMonth() / 3);
      if (d.getFullYear() === now.getFullYear() && appQ === currQ) {
        currPeriodCount++;
      } else if (
        (currQ > 0 &&
          d.getFullYear() === now.getFullYear() &&
          appQ === currQ - 1) ||
        (currQ === 0 && d.getFullYear() === now.getFullYear() - 1 && appQ === 3)
      ) {
        prevPeriodCount++;
      }
    } else {
      const currMonth = now.getMonth();
      const prevDate = new Date(now.getFullYear(), currMonth - 1, 1);
      if (d.getFullYear() === now.getFullYear() && d.getMonth() === currMonth) {
        currPeriodCount++;
      } else if (
        d.getFullYear() === prevDate.getFullYear() &&
        d.getMonth() === prevDate.getMonth()
      ) {
        prevPeriodCount++;
      }
    }
  }

  const reviewedCount = totalApplications - statusBuckets.CHO_DUYET;
  const interviewOrHigherCount =
    statusBuckets.PHONG_VAN + statusBuckets.TRUNG_TUYEN;

  return {
    period,
    totalApplications,
    changePercentage: calcDashboardGrowth(currPeriodCount, prevPeriodCount),
    averageResponseRate: calcPct(reviewedCount),
    interviewRate: calcPct(interviewOrHigherCount),
    hiredRate: calcPct(statusBuckets.TRUNG_TUYEN),
    breakdown,
  };
}
