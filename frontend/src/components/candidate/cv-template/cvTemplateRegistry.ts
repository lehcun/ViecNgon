import type React from "react";
import type { CandidateProfileResponse } from "@viecngon/types";
import CvTemplateFormal from "./CvTemplateFormal";
import CvTemplateClassic from "./CvTemplateClassic";
import CvTemplateModern from "./CvTemplateModern";
import CvTemplateCreative from "./CvTemplateCreative";
import CvTemplateMinimalAts from "./CvTemplateMinimalAts";

export type CvLanguage = "vi" | "en";

export interface CvCustomizationOptions {
  accentColor: string;
  language: CvLanguage;
  showSkillYears: boolean;
}

export interface CvTemplateComponentProps {
  data: CandidateProfileResponse | null;
  customization?: CvCustomizationOptions;
}

export interface CvTemplateDefinition {
  id: string;
  name: string;
  subtitle: string;
  accentColors: string[];
  previewHeaderStyle:
    | "clean"
    | "banner"
    | "left-sidebar"
    | "accent-bar"
    | "minimal";
  component: React.ComponentType<CvTemplateComponentProps>;
}

export const CV_TEMPLATES: CvTemplateDefinition[] = [
  {
    id: "formal",
    name: "Formal",
    subtitle: "Thanh lịch · Khối giới thiệu xám",
    accentColors: ["#334155", "#2563eb", "#0f766e"],
    previewHeaderStyle: "clean",
    component: CvTemplateFormal,
  },
  {
    id: "classic",
    name: "Classic",
    subtitle: "Header đậm · 2 cột rõ ràng",
    accentColors: ["#373e47", "#1e3a8a", "#0f766e"],
    previewHeaderStyle: "banner",
    component: CvTemplateClassic,
  },
  {
    id: "modern",
    name: "Modern",
    subtitle: "Chia cột bất đối xứng · Hiện đại",
    accentColors: ["#0b2c4a", "#1e40af", "#0f766e"],
    previewHeaderStyle: "left-sidebar",
    component: CvTemplateModern,
  },
  {
    id: "creative",
    name: "Creative",
    subtitle: "Avatar tròn · Điểm nhấn tiêu đề",
    accentColors: ["#dc2626", "#2563eb", "#0f766e"],
    previewHeaderStyle: "accent-bar",
    component: CvTemplateCreative,
  },
  {
    id: "minimal",
    name: "Minimal",
    subtitle: "Căn giữa tối giản · Chuẩn ATS",
    accentColors: ["#0f172a", "#1e40af", "#334155"],
    previewHeaderStyle: "minimal",
    component: CvTemplateMinimalAts,
  },
];
