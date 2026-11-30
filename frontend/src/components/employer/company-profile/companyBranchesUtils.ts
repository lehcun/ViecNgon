export interface BranchFormItem {
  localKey: string;
  maChiNhanh?: string;
  thanhPho: string;
  diaChi: string;
  mapUrl: string;
  viDo: string;
  kinhDo: string;
}

export const CITY_OPTIONS = [
  "Hà Nội",
  "TP.HCM",
  "Đà Nẵng",
  "Hải Phòng",
  "Cần Thơ",
  "Bình Dương",
];

export const CITY_DEFAULT_COORDS: Record<string, { lat: number; lng: number }> = {
  "Hà Nội": { lat: 21.0285, lng: 105.8542 },
  "TP.HCM": { lat: 10.7769, lng: 106.7009 },
  "Đà Nẵng": { lat: 16.0544, lng: 108.2022 },
  "Hải Phòng": { lat: 20.8449, lng: 106.6881 },
  "Cần Thơ": { lat: 10.0452, lng: 105.7469 },
  "Bình Dương": { lat: 10.9804, lng: 106.6519 },
};

export function buildCityOptions(currentCity: string): string[] {
  const trimmed = currentCity.trim();
  if (!trimmed || CITY_OPTIONS.includes(trimmed)) return CITY_OPTIONS;
  return [trimmed, ...CITY_OPTIONS];
}

export function resolvePreviewCoords(branch: BranchFormItem): {
  lat: number;
  lng: number;
  isExact: boolean;
} {
  const parsedLat = Number(branch.viDo);
  const parsedLng = Number(branch.kinhDo);
  if (
    branch.viDo.trim() !== "" &&
    branch.kinhDo.trim() !== "" &&
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng)
  ) {
    return { lat: parsedLat, lng: parsedLng, isExact: true };
  }

  const cityDefaults = CITY_DEFAULT_COORDS[branch.thanhPho.trim()];
  if (cityDefaults) {
    return { lat: cityDefaults.lat, lng: cityDefaults.lng, isExact: false };
  }

  return { lat: 10.7769, lng: 106.7009, isExact: false };
}

export function buildCitiesBannerPreview(
  branches: BranchFormItem[],
  fallbackCity?: string | null,
): string {
  const seen = new Set<string>();
  const labels: string[] = [];

  for (const branch of branches) {
    const label = branch.thanhPho.trim();
    if (!label) continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    labels.push(label);
  }

  if (labels.length > 0) return labels.join(" - ");
  return fallbackCity?.trim() || "Việt Nam";
}
