"use client";

import React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  DashboardChartRange,
  DashboardDailyTrendPoint,
  DashboardFunnelSummary,
} from "@viecngon/types";

interface EmployerRecruitmentChartProps {
  trend: DashboardDailyTrendPoint[];
  funnel: DashboardFunnelSummary;
  range: DashboardChartRange;
  onRangeChange: (range: DashboardChartRange) => void;
}

export function EmployerRecruitmentChart({
  trend,
  funnel,
  range,
  onRangeChange,
}: EmployerRecruitmentChartProps) {
  const funnelItems = [
    { label: "Hồ sơ mới", value: funnel.newApplications, highlight: false },
    { label: "Đã xem", value: funnel.reviewed, highlight: false },
    { label: "Phỏng vấn", value: funnel.interview, highlight: false },
    { label: "Trúng tuyển", value: funnel.hired, highlight: true },
  ];

  return (
    <div className="xl:col-span-2 bg-surface-card rounded-xl border border-border-default p-5 md:p-6 flex flex-col justify-between min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-bold text-text-primary">
            Hiệu suất tuyển dụng
          </h2>
          <p className="text-xs text-text-muted mt-0.5">
            Lượt hồ sơ ứng tuyển nhận được theo ngày
          </p>
        </div>

        <div
          role="group"
          aria-label="Khoảng thời gian biểu đồ"
          className="inline-flex items-center bg-surface-muted p-1 rounded-lg border border-border-default"
        >
          {(["7d", "30d"] as const).map((option) => {
            const active = range === option;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => onRangeChange(option)}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                  active
                    ? "bg-surface-card text-text-primary shadow-xs"
                    : "text-text-muted hover:text-text-primary"
                }`}
              >
                {option === "7d" ? "7 ngày" : "30 ngày"}
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-56 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={trend}
            margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
          >
            <defs>
              <linearGradient id="employerAppsArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2563EB" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              stroke="#E2E8F0"
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#64748B", fontSize: 12 }}
              interval={range === "30d" ? 4 : 0}
            />
            <YAxis
              allowDecimals={false}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#94A3B8", fontSize: 11 }}
            />
            <Tooltip
              formatter={(value) => [`${value ?? 0} hồ sơ`, "Ứng tuyển"]}
              labelFormatter={(label) => `Ngày ${String(label ?? "")}`}
              contentStyle={{
                backgroundColor: "#FFFFFF",
                borderColor: "#E2E8F0",
                borderRadius: "10px",
                fontSize: "12px",
                color: "#0F172A",
              }}
            />
            <Area
              type="monotone"
              dataKey="applications"
              stroke="#2563EB"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#employerAppsArea)"
              activeDot={{ r: 5, fill: "#2563EB", stroke: "#FFFFFF", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-border-default">
        {funnelItems.map((item) => (
          <div
            key={item.label}
            className={`rounded-xl px-4 py-3 border ${
              item.highlight
                ? "bg-primary-light border-primary-subtle"
                : "bg-surface-page border-border-default"
            }`}
          >
            <p
              className={`text-xs font-medium ${
                item.highlight ? "text-primary font-semibold" : "text-text-muted"
              }`}
            >
              {item.label}
            </p>
            <p
              className={`text-xl font-bold mt-1 tabular-nums ${
                item.highlight ? "text-primary" : "text-text-primary"
              }`}
            >
              {item.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
