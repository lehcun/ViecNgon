"use client";

import React from "react";

export function EmployerNotificationsSkeleton() {
  return (
    <div className="max-w-7xl mx-auto p-6 md:p-8 space-y-5 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary tracking-tight">Thông báo</h1>
          <p className="text-sm text-text-muted mt-1">
            Theo dõi cập nhật hồ sơ ứng viên, tiến độ tin tuyển dụng và thông báo hệ thống.
          </p>
        </div>
        <div className="h-9 w-44 bg-surface-muted rounded-lg animate-pulse" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 bg-surface-card border border-border-default rounded-xl overflow-hidden animate-pulse">
          <div className="p-4 border-b border-border-default flex items-center gap-3">
            <div className="h-8 w-16 bg-surface-muted rounded-lg" />
            <div className="h-8 w-20 bg-surface-muted rounded-lg" />
            <div className="h-8 w-20 bg-surface-muted rounded-lg" />
            <div className="h-8 flex-1 bg-surface-muted rounded-lg" />
            <div className="h-8 w-28 bg-surface-muted rounded-lg" />
          </div>
          <div className="px-4 py-3 bg-surface-page/70 border-b border-border-default flex items-center gap-2">
            <div className="h-7 w-16 bg-surface-muted rounded-full" />
            <div className="h-7 w-20 bg-surface-muted rounded-full" />
            <div className="h-7 w-24 bg-surface-muted rounded-full" />
            <div className="h-7 w-20 bg-surface-muted rounded-full" />
            <div className="h-7 w-24 bg-surface-muted rounded-full" />
          </div>
          <div className="divide-y divide-border-default">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="p-5 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3.5 flex-1">
                  <div className="w-10 h-10 rounded-full bg-surface-muted shrink-0" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-3/5 bg-surface-muted rounded" />
                    <div className="h-3.5 w-4/5 bg-surface-muted rounded" />
                    <div className="h-3 w-2/5 bg-surface-muted rounded" />
                  </div>
                </div>
                <div className="h-3.5 w-16 bg-surface-muted rounded shrink-0" />
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-4 space-y-5">
          <div className="bg-surface-card border border-border-default rounded-xl p-5 animate-pulse">
            <h2 className="text-base font-bold text-text-primary mb-4">
              Tóm tắt chưa đọc
            </h2>
            <div className="space-y-3.5">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-surface-muted" />
                    <div className="h-3.5 w-28 bg-surface-muted rounded" />
                  </div>
                  <div className="h-5 w-8 bg-surface-muted rounded-full" />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface-card border border-border-default rounded-xl p-5 animate-pulse">
            <h2 className="text-base font-bold text-text-primary mb-4">
              Tùy chọn nhận thông báo
            </h2>
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-7 h-7 rounded-lg bg-surface-muted shrink-0" />
                    <div className="space-y-1.5 flex-1">
                      <div className="h-3.5 w-36 bg-surface-muted rounded" />
                      <div className="h-3 w-44 bg-surface-muted rounded" />
                    </div>
                  </div>
                  <div className="w-10 h-6 rounded-full bg-surface-muted shrink-0" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
