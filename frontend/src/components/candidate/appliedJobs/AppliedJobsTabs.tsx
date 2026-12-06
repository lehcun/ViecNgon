"use client";

import React from "react";

export type CandidateJobsTabKey = "APPLIED" | "SAVED" | "FOLLOWED";

interface TabsProps {
  activeTab: CandidateJobsTabKey;
  setActiveTab: (tab: CandidateJobsTabKey) => void;
  appliedCount: number;
  savedCount: number;
  followedCount: number;
}

export default function AppliedJobsTabs({
  activeTab,
  setActiveTab,
  appliedCount,
  savedCount,
  followedCount,
}: TabsProps) {
  const tabs = [
    { id: "APPLIED", label: "Đã ứng tuyển", count: appliedCount },
    { id: "SAVED", label: "Việc làm đã lưu", count: savedCount },
    { id: "FOLLOWED", label: "Công ty theo dõi", count: followedCount },
  ] as const;

  return (
    <nav className="flex items-center gap-6 overflow-x-auto no-scrollbar">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 pb-3.5 px-0.5 border-b-2 text-sm transition-colors whitespace-nowrap focus:outline-none cursor-pointer ${
              isActive
                ? "border-primary text-primary font-semibold"
                : "border-transparent text-text-secondary hover:text-text-main font-medium"
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`inline-flex items-center justify-center px-2 py-0.5 text-xs font-semibold rounded-full ${
                isActive
                  ? "text-white bg-primary min-w-5"
                  : "text-text-secondary bg-surface-subtle"
              }`}
            >
              {tab.count}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
