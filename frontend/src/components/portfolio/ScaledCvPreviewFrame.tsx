"use client";

import React from "react";
import {
  CV_TEMPLATES,
  type CvCustomizationOptions,
} from "@/components/candidate/cv-template/cvTemplateRegistry";

interface ScaledCvPreviewFrameProps {
  templateId: string;
  customization?: CvCustomizationOptions;
  variant?: "hero" | "card";
}

export default function ScaledCvPreviewFrame({
  templateId,
  customization,
  variant = "card",
}: ScaledCvPreviewFrameProps) {
  const tpl =
    CV_TEMPLATES.find((t) => t.id === templateId) || CV_TEMPLATES[0];
  const PreviewComponent = tpl.previewComponent;
  const resolvedOptions: CvCustomizationOptions = customization ?? {
    accentColor: tpl.accentColors[0],
    language: "vi",
    showSkillYears: true,
  };

  if (variant === "hero") {
    return (
      <div className="relative w-full h-[500px] sm:h-[560px] overflow-hidden rounded-xl bg-white shadow-inner">
        <div
          className="origin-top-left pointer-events-none select-none w-[820px] scale-[0.42] sm:scale-[0.72] md:scale-[0.86] lg:scale-[0.94]"
          aria-hidden="true"
        >
          <PreviewComponent data={null} customization={resolvedOptions} />
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-white via-white/75 to-transparent" />
      </div>
    );
  }

  return (
    <div className="relative w-full aspect-[1/1.22] overflow-hidden rounded-xl bg-white border border-white/15 shadow-lg">
      <div
        className="origin-top-left pointer-events-none select-none w-[820px] scale-[0.38] sm:scale-[0.41] lg:scale-[0.43]"
        aria-hidden="true"
      >
        <PreviewComponent data={null} customization={resolvedOptions} />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-linear-to-t from-white via-white/70 to-transparent" />
    </div>
  );
}
