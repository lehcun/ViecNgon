"use client";

import React from "react";
import { Check } from "lucide-react";
import type { CvTemplateDefinition } from "./cvTemplateRegistry";

interface CvTemplateSidebarProps {
  templates: CvTemplateDefinition[];
  activeTemplateId: string;
  onSelectTemplate: (template: CvTemplateDefinition) => void;
}

function MiniTemplateThumbnail({
  style,
  accent,
}: {
  style: CvTemplateDefinition["previewHeaderStyle"];
  accent: string;
}) {
  if (style === "left-sidebar") {
    return (
      <div className="w-full h-full bg-white flex overflow-hidden">
        <div
          className="w-[34%] h-full p-2.5 flex flex-col gap-2"
          style={{ backgroundColor: accent }}
        >
          <div className="w-8 h-8 rounded-full bg-white/30 mx-auto" />
          <div className="h-1.5 w-4/5 bg-white/50 rounded mx-auto" />
          <div className="space-y-1 pt-2">
            <div className="h-1 w-full bg-white/30 rounded" />
            <div className="h-1 w-3/4 bg-white/30 rounded" />
            <div className="h-1 w-5/6 bg-white/30 rounded" />
          </div>
          <div className="space-y-1 pt-2">
            <div className="h-1.5 w-2/3 bg-white/60 rounded" />
            <div className="h-1 w-full bg-white/25 rounded" />
            <div className="h-1 w-4/5 bg-white/25 rounded" />
          </div>
        </div>
        <div className="flex-1 p-2.5 space-y-2.5">
          <div className="space-y-1">
            <div className="h-2.5 w-3/4 bg-slate-800 rounded" />
            <div className="h-1.5 w-1/2 bg-slate-400 rounded" />
          </div>
          <div className="space-y-1 pt-1">
            <div className="h-1.5 w-1/3 rounded" style={{ backgroundColor: accent }} />
            <div className="h-1 w-full bg-slate-200 rounded" />
            <div className="h-1 w-5/6 bg-slate-200 rounded" />
            <div className="h-1 w-4/5 bg-slate-200 rounded" />
          </div>
          <div className="space-y-1 pt-1">
            <div className="h-1.5 w-2/5 rounded" style={{ backgroundColor: accent }} />
            <div className="h-1 w-full bg-slate-200 rounded" />
            <div className="h-1 w-3/4 bg-slate-200 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (style === "banner") {
    return (
      <div className="w-full h-full bg-white flex flex-col overflow-hidden">
        <div className="p-2.5 space-y-1" style={{ backgroundColor: accent }}>
          <div className="h-2.5 w-2/3 bg-white rounded" />
          <div className="h-1.5 w-1/2 bg-white/70 rounded" />
          <div className="h-1 w-4/5 bg-white/40 rounded pt-1" />
        </div>
        <div className="p-2.5 space-y-2.5 flex-1">
          <div className="space-y-1">
            <div className="h-1.5 w-1/3 bg-slate-700 rounded" />
            <div className="h-1 w-full bg-slate-200 rounded" />
            <div className="h-1 w-5/6 bg-slate-200 rounded" />
          </div>
          <div className="space-y-1">
            <div className="h-1.5 w-2/5 bg-slate-700 rounded" />
            <div className="h-1 w-full bg-slate-200 rounded" />
            <div className="h-1 w-4/5 bg-slate-200 rounded" />
            <div className="h-1 w-2/3 bg-slate-200 rounded" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-white p-3 flex flex-col gap-2.5 overflow-hidden">
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-200">
        <div className="space-y-1 flex-1">
          <div className="flex items-center gap-1.5">
            {style === "accent-bar" && (
              <span
                className="w-2.5 h-3.5 rounded-xs shrink-0"
                style={{ backgroundColor: accent }}
              />
            )}
            <div className="h-2.5 w-3/4 bg-slate-800 rounded" />
          </div>
          <div
            className="h-1.5 w-1/2 rounded"
            style={{ backgroundColor: accent }}
          />
        </div>
        <div className="space-y-1 w-10">
          <div className="h-1 w-full bg-slate-300 rounded" />
          <div className="h-1 w-4/5 bg-slate-300 rounded" />
        </div>
      </div>

      <div className="space-y-1.5">
        <div
          className="h-1.5 w-1/3 rounded"
          style={{ backgroundColor: accent }}
        />
        <div className="flex flex-wrap gap-1">
          <span className="h-2 w-8 bg-slate-100 border border-slate-200 rounded-xs" />
          <span className="h-2 w-10 bg-slate-100 border border-slate-200 rounded-xs" />
          <span className="h-2 w-7 bg-slate-100 border border-slate-200 rounded-xs" />
        </div>
      </div>

      <div className="space-y-1.5 pt-1">
        <div
          className="h-1.5 w-2/5 rounded"
          style={{ backgroundColor: accent }}
        />
        <div className="h-1 w-full bg-slate-200 rounded" />
        <div className="h-1 w-11/12 bg-slate-200 rounded" />
        <div className="h-1 w-4/5 bg-slate-200 rounded" />
      </div>

      <div className="space-y-1.5 pt-1">
        <div className="h-1.5 w-1/3 bg-slate-700 rounded" />
        <div className="h-1 w-full bg-slate-200 rounded" />
        <div className="h-1 w-3/4 bg-slate-200 rounded" />
      </div>
    </div>
  );
}

export default function CvTemplateSidebar({
  templates,
  activeTemplateId,
  onSelectTemplate,
}: CvTemplateSidebarProps) {
  return (
    <aside className="w-full lg:w-[400px] xl:w-[440px] shrink-0 bg-primary-dark border-b lg:border-b-0 lg:border-r border-white/10 overflow-y-auto">
      <div className="p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-4">
        {templates.map((tpl) => {
          const isActive = tpl.id === activeTemplateId;
          const primaryAccent = tpl.accentColors[0] || "#2563eb";
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onSelectTemplate(tpl)}
              className="group flex flex-col items-center gap-2 text-left focus:outline-none cursor-pointer"
            >
              <div
                className={`relative w-full aspect-[1/1.414] rounded-lg overflow-hidden transition-all duration-200 ${
                  isActive
                    ? "ring-3 ring-success shadow-lg shadow-black/40"
                    : "ring-1 ring-white/15 group-hover:ring-white/40 group-hover:-translate-y-0.5"
                }`}
              >
                <MiniTemplateThumbnail
                  style={tpl.previewHeaderStyle}
                  accent={primaryAccent}
                />

                {isActive && (
                  <div className="absolute inset-0 bg-primary-dark/10 flex items-center justify-center">
                    <span className="w-11 h-11 rounded-full bg-success text-white flex items-center justify-center shadow-lg ring-4 ring-white/80">
                      <Check size={22} strokeWidth={3} />
                    </span>
                  </div>
                )}
              </div>

              <span
                className={`text-xs font-bold tracking-wide transition-colors ${
                  isActive
                    ? "text-white"
                    : "text-white/70 group-hover:text-white"
                }`}
              >
                {tpl.name}
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
