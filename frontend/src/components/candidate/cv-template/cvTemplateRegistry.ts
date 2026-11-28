import type React from "react";
import type { CandidateProfileResponse } from "@viecngon/types";
import CvTemplateFormal from "./CvTemplateFormal";
import CvTemplateClassic from "./CvTemplateClassic";
import CvTemplateModern from "./CvTemplateModern";
import CvTemplateCreative from "./CvTemplateCreative";
import CvTemplateMinimalAts from "./CvTemplateMinimalAts";
import CvHtmlFormal from "./preview/CvHtmlFormal";
import CvHtmlClassic from "./preview/CvHtmlClassic";
import CvHtmlModern from "./preview/CvHtmlModern";
import CvHtmlCreative from "./preview/CvHtmlCreative";
import CvHtmlMinimal from "./preview/CvHtmlMinimal";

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
  previewComponent: React.ComponentType<CvTemplateComponentProps>;
  pdfComponent: React.ComponentType<CvTemplateComponentProps>;
}

export const CV_TEMPLATES: CvTemplateDefinition[] = [
  {
    id: "formal",
    name: "Formal",
    subtitle: "Thanh lịch · Khối giới thiệu xám",
    accentColors: ["#334155", "#2563eb", "#0f766e"],
    previewHeaderStyle: "clean",
    previewComponent: CvHtmlFormal,
    pdfComponent: CvTemplateFormal,
  },
  {
    id: "classic",
    name: "Classic",
    subtitle: "Header đậm · 2 cột rõ ràng",
    accentColors: ["#373e47", "#1e3a8a", "#0f766e"],
    previewHeaderStyle: "banner",
    previewComponent: CvHtmlClassic,
    pdfComponent: CvTemplateClassic,
  },
  {
    id: "modern",
    name: "Modern",
    subtitle: "Cắt chéo bất đối xứng · Hiện đại",
    accentColors: ["#0b2c4a", "#1e40af", "#0f766e"],
    previewHeaderStyle: "left-sidebar",
    previewComponent: CvHtmlModern,
    pdfComponent: CvTemplateModern,
  },
  {
    id: "creative",
    name: "Creative",
    subtitle: "Avatar tròn · Điểm nhấn tiêu đề",
    accentColors: ["#dc2626", "#2563eb", "#0f766e"],
    previewHeaderStyle: "accent-bar",
    previewComponent: CvHtmlCreative,
    pdfComponent: CvTemplateCreative,
  },
  {
    id: "minimal",
    name: "Minimal",
    subtitle: "Căn giữa tối giản · Chuẩn ATS",
    accentColors: ["#0f172a", "#1e40af", "#334155"],
    previewHeaderStyle: "minimal",
    previewComponent: CvHtmlMinimal,
    pdfComponent: CvTemplateMinimalAts,
  },
];
