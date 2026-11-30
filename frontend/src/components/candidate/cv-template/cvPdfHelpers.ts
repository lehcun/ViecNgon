import { Font } from "@react-pdf/renderer";
import type { CandidateProfileResponse } from "@viecngon/types";
import type { CvLanguage } from "./cvTemplateRegistry";

let fontRegistered = false;

export function ensureCvFontsRegistered(): void {
  if (fontRegistered) return;
  fontRegistered = true;
  Font.register({
    family: "Roboto",
    fonts: [
      {
        src: "https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-regular-webfont.ttf",
        fontWeight: 400,
      },
      {
        src: "https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-italic-webfont.ttf",
        fontWeight: 400,
        fontStyle: "italic",
      },
      {
        src: "https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-bold-webfont.ttf",
        fontWeight: 700,
      },
    ],
  });
}

export interface CvSectionLabels {
  about: string;
  contact: string;
  skills: string;
  coreSkills: string;
  experience: string;
  education: string;
  projects: string;
  languages: string;
  certificates: string;
  present: string;
  pageLabel: string;
}

export function getCvLabels(lang: CvLanguage = "vi"): CvSectionLabels {
  if (lang === "en") {
    return {
      about: "ABOUT ME",
      contact: "PERSONAL DETAILS",
      skills: "SKILLS",
      coreSkills: "Core Skills",
      experience: "WORK EXPERIENCE",
      education: "EDUCATION",
      projects: "HIGHLIGHT PROJECTS",
      languages: "FOREIGN LANGUAGES",
      certificates: "CERTIFICATES",
      present: "NOW",
      pageLabel: "Page",
    };
  }
  return {
    about: "GIỚI THIỆU",
    contact: "THÔNG TIN CÁ NHÂN",
    skills: "KỸ NĂNG",
    coreSkills: "Kỹ năng chuyên môn",
    experience: "KINH NGHIỆM LÀM VIỆC",
    education: "HỌC VẤN",
    projects: "DỰ ÁN NỔI BẬT",
    languages: "NGOẠI NGỮ",
    certificates: "CHỨNG CHỈ",
    present: "Hiện tại",
    pageLabel: "Trang",
  };
}

export function formatCvMonthYear(
  dateValue: Date | string | null | undefined,
  presentLabel = "Hiện tại",
): string {
  if (!dateValue) return presentLabel;
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return String(dateValue);
  const month = String(d.getMonth() + 1).padStart(2, "0");
  return `${month}/${d.getFullYear()}`;
}

export function formatCvDob(dateValue: Date | string | null | undefined): string {
  if (!dateValue) return "";
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return String(dateValue);
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}/${d.getFullYear()}`;
}

function removeHtmlTagsLinear(input: string): string {
  let result = "";
  let inTag = false;
  for (const ch of input) {
    if (ch === "<") {
      inTag = true;
    } else if (ch === ">") {
      inTag = false;
    } else if (!inTag) {
      result += ch;
    }
  }
  return result;
}

export function stripHtmlToPlain(html?: string | null): string {
  if (!html) return "";
  const withBreaks = html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<\/li>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ");
  return removeHtmlTagsLinear(withBreaks)
    .replaceAll("&nbsp;", " ")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export const cvHtmlStyles = {
  p: {
    fontFamily: "Roboto",
    fontSize: 9.5,
    color: "#334155",
    lineHeight: 1.45,
    marginBottom: 3,
  },
  div: {
    fontFamily: "Roboto",
    fontSize: 9.5,
    color: "#334155",
    lineHeight: 1.45,
  },
  li: {
    fontFamily: "Roboto",
    fontSize: 9.5,
    color: "#334155",
    lineHeight: 1.45,
    marginBottom: 2,
  },
  ul: { marginBottom: 4, paddingLeft: 12 },
  ol: { marginBottom: 4, paddingLeft: 12 },
  strong: { fontWeight: 700, color: "#0f172a" },
  em: { fontStyle: "italic" as const, color: "#475569" },
};

export function resolveCandidateData(
  data: CandidateProfileResponse | null,
): CandidateProfileResponse {
  if (data) return data;
  return {
    candidateId: "MOCK-1",
    accountId: "ACC-1",
    candidateName: "Nguyễn Minh Quân",
    dateOfBirth: "1999-07-29T00:00:00.000Z",
    gender: "Nam",
    yearsOfExperience: 4,
    avatarUrl: null,
    profession: "Backend Developer",
    cvUrl: null,
    address: "Đà Nẵng, Việt Nam",
    aboutMe:
      "Lập trình viên Backend tập trung vào TypeScript, NestJS và Next.js với kinh nghiệm thiết kế hệ thống có hiệu năng cao và tối ưu cơ sở dữ liệu.",
    defaultCvType: "ONLINE",
    defaultCvFileId: null,
    defaultCvFile: null,
    account: {
      email: "quan.dev@viecngon.vn",
      userName: "quandev",
      phoneNumber: "0901234567",
    },
    skills: [
      { skillId: "1", skillName: "TypeScript", level: "4 năm" },
      { skillId: "2", skillName: "NestJS", level: "3 năm" },
      { skillId: "3", skillName: "Next.js", level: "3 năm" },
      { skillId: "4", skillName: "SQL Server", level: "3 năm" },
    ],
    experiences: [
      {
        id: "exp-1",
        companyName: "ViecNgon Tech",
        position: "Full-stack Developer",
        startDate: "2024-06-01T00:00:00.000Z",
        endDate: null,
        description:
          "<ul><li>Phát triển RESTful API với NestJS và Prisma ORM.</li><li>Xây dựng giao diện Next.js 16 tối ưu hiệu năng với React Query.</li></ul>",
      },
    ],
    educations: [
      {
        id: "edu-1",
        schoolName: "Đại học Duy Tân",
        major: "Kỹ thuật Phần mềm",
        startDate: "2021-09-01T00:00:00.000Z",
        endDate: "2025-06-01T00:00:00.000Z",
        gpa: "3.7/4.0",
      },
    ],
    certificates: [],
    languages: [{ id: "lang-1", name: "Tiếng Anh", proficiency: "Trung cấp" }],
    portfolios: [],
    uploadedCvs: [],
  };
}
