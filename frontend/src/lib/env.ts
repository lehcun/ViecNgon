const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL?.trim();

if (!RAW_API_URL && process.env.NODE_ENV === "production") {
  console.warn(
    "[ViecNgon] NEXT_PUBLIC_API_URL chưa được cấu hình cho môi trường production.",
  );
}

function stripTrailingSlashes(url: string): string {
  let result = url;
  while (result.endsWith("/")) {
    result = result.slice(0, -1);
  }
  return result;
}

export const API_BASE_URL = stripTrailingSlashes(
  RAW_API_URL || "http://localhost:3001",
);
