/**
 * Các hàm định dạng dữ liệu chuẩn hóa theo Design System ViecNgon (Mục 6.1).
 */

export function formatSalaryRange(
  min?: number | string | null,
  max?: number | string | null,
): string {
  const minNum = min !== null && min !== undefined ? Number(min) : null;
  const maxNum = max !== null && max !== undefined ? Number(max) : null;

  const formatMillions = (val: number): string => {
    if (val >= 1_000_000) {
      const m = val / 1_000_000;
      return Number.isInteger(m) ? `${m}` : m.toFixed(1).replace(/\.0$/, "");
    }
    return val.toLocaleString("vi-VN");
  };

  if (minNum && maxNum && minNum > 0 && maxNum > 0) {
    if (minNum >= 1_000_000 || maxNum >= 1_000_000) {
      return `${formatMillions(minNum)} - ${formatMillions(maxNum)} triệu`;
    }
    return `${minNum.toLocaleString("vi-VN")} - ${maxNum.toLocaleString("vi-VN")} VNĐ`;
  }

  if (minNum && minNum > 0) {
    return minNum >= 1_000_000
      ? `Từ ${formatMillions(minNum)} triệu`
      : `Từ ${minNum.toLocaleString("vi-VN")} VNĐ`;
  }

  if (maxNum && maxNum > 0) {
    return maxNum >= 1_000_000
      ? `Lên đến ${formatMillions(maxNum)} triệu`
      : `Lên đến ${maxNum.toLocaleString("vi-VN")} VNĐ`;
  }

  return "Thỏa thuận";
}

export function formatVnd(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return "0 VNĐ";
  return `${num.toLocaleString("en-US")} VNĐ`;
}

export function getTodayLocalDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDateVN(
  dateInput: string | Date | null | undefined,
  fallback = "—",
): string {
  if (!dateInput) return fallback;
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return fallback;
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatDateTimeVN(
  dateInput: string | Date | null | undefined,
  fallback = "—",
): string {
  if (!dateInput) return fallback;
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return fallback;
  const hours = String(d.getHours()).padStart(2, "0");
  const mins = String(d.getMinutes()).padStart(2, "0");
  return `${hours}:${mins} · ${formatDateVN(d, fallback)}`;
}

export function formatRelativeTimeVN(
  dateInput: string | Date | null | undefined,
): string {
  if (!dateInput) return "";
  const past = new Date(dateInput);
  if (Number.isNaN(past.getTime())) return "";

  const diffMs = Date.now() - past.getTime();
  const diffMins = Math.floor(diffMs / 60_000);
  const diffHours = Math.floor(diffMs / 3_600_000);
  const diffDays = Math.floor(diffMs / 86_400_000);

  if (diffMins < 1) return "Vừa xong";
  if (diffMins < 60) return `${diffMins} phút trước`;
  if (diffHours < 24) return `${diffHours} giờ trước`;
  if (diffDays === 1) return "Hôm qua";
  if (diffDays < 7) return `${diffDays} ngày trước`;
  return formatDateVN(past);
}

export function stripHtmlTags(
  html: string | null | undefined,
  replacement = " ",
): string {
  if (!html) return "";
  let result = "";
  let insideTag = false;

  for (let i = 0; i < html.length; i += 1) {
    const ch = html[i];
    if (ch === "<") {
      insideTag = true;
      continue;
    }
    if (ch === ">" && insideTag) {
      insideTag = false;
      result += replacement;
      continue;
    }
    if (!insideTag) {
      result += ch;
    }
  }

  return result.replace(/\s+/g, " ").trim();
}

const ALLOWED_RICH_TAGS = new Set([
  "p",
  "br",
  "b",
  "strong",
  "i",
  "em",
  "u",
  "s",
  "ul",
  "ol",
  "li",
  "a",
  "code",
  "pre",
  "blockquote",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "span",
  "div",
]);

const DROP_SUBTREE_TAGS = new Set([
  "script",
  "style",
  "iframe",
  "object",
  "embed",
  "svg",
  "math",
  "template",
]);

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function isSafeLinkHref(rawHref: string): boolean {
  const trimmed = rawHref.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === "http:" ||
      parsed.protocol === "https:" ||
      parsed.protocol === "mailto:"
    );
  } catch {
    return false;
  }
}

export function toSafeHttpUrl(
  rawUrl: string | null | undefined,
  prependHttpsIfBare = false,
): string | null {
  const trimmed = (rawUrl ?? "").trim();
  if (!trimmed) return null;
  const candidate =
    prependHttpsIfBare && !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
      ? `https://${trimmed}`
      : trimmed;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

function serializeSafeNode(node: Node): string {
  if (node.nodeType === 3) {
    return escapeHtmlText(node.textContent ?? "");
  }
  if (node.nodeType !== 1) {
    return "";
  }
  const el = node as Element;
  const tag = el.tagName.toLowerCase();
  if (DROP_SUBTREE_TAGS.has(tag)) {
    return "";
  }

  let children = "";
  for (const child of Array.from(el.childNodes)) {
    children += serializeSafeNode(child);
  }

  if (!ALLOWED_RICH_TAGS.has(tag)) {
    return children;
  }
  if (tag === "br") {
    return "<br>";
  }
  if (tag === "a") {
    const href = el.getAttribute("href");
    if (href && isSafeLinkHref(href)) {
      return `<a href="${escapeHtmlText(href.trim())}" rel="noopener noreferrer nofollow">${children}</a>`;
    }
    return `<a rel="noopener noreferrer nofollow">${children}</a>`;
  }
  return `<${tag}>${children}</${tag}>`;
}

export function sanitizeRichHtml(html: string | null | undefined): string {
  if (!html) return "";
  if (typeof DOMParser === "undefined") {
    return escapeHtmlText(stripHtmlTags(html));
  }
  const doc = new DOMParser().parseFromString(html, "text/html");
  let output = "";
  for (const child of Array.from(doc.body.childNodes)) {
    output += serializeSafeNode(child);
  }
  return output;
}

/**
 * Tạo tên file CV chuẩn ASCII đẹp, không dấu, tránh lỗi mã hóa Multer/Cloudinary.
 * Ví dụ: ("Đặng Tuấn Kiệt", "Formal") -> "Dang_Tuan_Kiet_CV_Formal.pdf"
 */
export function formatCleanCvFileName(
  candidateName?: string | null,
  templateName?: string | null,
): string {
  const toAsciiSlug = (input: string): string => {
    let normalized = input
      .trim()
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/_+/g, "_");
    while (normalized.startsWith("_")) normalized = normalized.slice(1);
    while (normalized.endsWith("_")) normalized = normalized.slice(0, -1);
    return normalized;
  };

  const nameSlug = candidateName ? toAsciiSlug(candidateName) : "Ung_Vien";
  const tplSlug = templateName ? toAsciiSlug(templateName) : "";

  return tplSlug ? `${nameSlug}_CV_${tplSlug}.pdf` : `${nameSlug}_CV.pdf`;
}

/**
 * Xác định ứng viên có đang là sinh viên chưa tốt nghiệp dựa trên danh sách học vấn.
 * Trả về true nếu có học vấn chưa có ngày tốt nghiệp (đang học) hoặc ngày tốt nghiệp > tháng hiện tại.
 */
export function isCandidateUndergraduate(
  educations?: Array<{ endDate?: string | null }> | null,
): boolean {
  if (!educations || educations.length === 0) return false;

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  return educations.some((edu) => {
    const raw = (edu.endDate || "").trim();
    if (!raw) return true;

    const match = raw.match(/^(\d{1,2})\/(\d{4})$/);
    if (match) {
      const month = Number(match[1]);
      const year = Number(match[2]);
      return year > currentYear || (year === currentYear && month > currentMonth);
    }

    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.getTime() > now.getTime();
    }

    return false;
  });
}
