"use client";

import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  useUpdateEmployerProfile,
  useUploadCompanyImage,
} from "@/hooks/recruiter/useEmployerProfile";
import type {
  CompanyInfo,
  CompanyProfileResponse,
  CompanySectionImages,
  UpdateCompanyProfilePayload,
  UpsertCompanyBranchPayload,
} from "@viecngon/types";
import {
  CITY_DEFAULT_COORDS,
  type BranchFormItem,
} from "@/components/employer/company-profile/CompanyBranchesManager";
import { validateAvatarImageFile } from "@/components/ui/ImageCropperModal";
import {
  createInitialFormState,
  serializeProfileSnapshot,
  type ProfileTab,
} from "./companyProfileFormUtils";

export function useCompanyProfileForm(
  profileData: CompanyProfileResponse,
  setActiveTab: React.Dispatch<React.SetStateAction<ProfileTab>>,
) {
  const { mutate: updateProfile, isPending: isUpdating } =
    useUpdateEmployerProfile();
  const { mutateAsync: uploadCompanyImage } = useUploadCompanyImage();

  const initialData = useMemo(
    () => createInitialFormState(profileData),
    [profileData],
  );
  const initialSnapshot = useMemo(
    () => serializeProfileSnapshot(initialData),
    [initialData],
  );

  const [uploadingTarget, setUploadingTarget] = useState<
    "logo" | "intro" | "culture" | null
  >(null);
  const [cropLogoFile, setCropLogoFile] = useState<File | null>(null);
  const [geocodingKey, setGeocodingKey] = useState<string | null>(null);
  const [companyForm, setCompanyForm] = useState<Partial<CompanyInfo>>(
    () => initialData.companyForm,
  );
  const [sectors, setSectors] = useState<string[]>(() => initialData.sectors);
  const [newSectorInput, setNewSectorInput] = useState("");
  const [awardsList, setAwardsList] = useState<string[]>(
    () => initialData.awardsList,
  );
  const [newAwardInput, setNewAwardInput] = useState("");
  const [sectionImages, setSectionImages] = useState<CompanySectionImages>(
    () => initialData.sectionImages,
  );
  const [branchesList, setBranchesList] = useState<BranchFormItem[]>(
    () => initialData.branchesList,
  );
  const [selectedBranchKey, setSelectedBranchKey] = useState<string>(
    () => initialData.branchesList[0]?.localKey ?? "",
  );
  const [savedSnapshotOverride, setSavedSnapshotOverride] = useState<
    string | null
  >(null);

  const currentSnapshot = serializeProfileSnapshot({
    companyForm,
    sectors,
    awardsList,
    sectionImages,
    branchesList,
  });
  const hasUnsavedChanges =
    currentSnapshot !== (savedSnapshotOverride ?? initialSnapshot);

  const handleSelectLogoFile = (file: File | undefined) => {
    if (!file) return;
    const err = validateAvatarImageFile(file);
    if (err) return void toast.error(err);
    setCropLogoFile(file);
  };

  const handleConfirmCroppedLogo = async (croppedFile: File) => {
    try {
      setUploadingTarget("logo");
      const { url } = await uploadCompanyImage(croppedFile);
      setCompanyForm((prev) => ({ ...prev, logoUrl: url }));
      setCropLogoFile(null);
      toast.success("Đã cắt và tải logo lên! Bấm 'Lưu thay đổi' để cập nhật.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Tải logo thất bại, thử lại sau.",
      );
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleUploadSectionFiles = async (
    files: FileList | null,
    target: "intro" | "culture",
  ) => {
    if (!files || files.length === 0) return;
    const field = target === "intro" ? "introImages" : "cultureImages";
    const sectionLabel =
      target === "intro" ? "Giới thiệu công ty" : "Phúc lợi & Văn hóa";
    const remainingSlots = 8 - sectionImages[field].length;
    if (remainingSlots <= 0) {
      return void toast.error(`Tối đa 8 ảnh cho section ${sectionLabel}.`);
    }
    const allowedTypes = new Set([
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ]);
    const validFiles = Array.from(files)
      .slice(0, remainingSlots)
      .filter((file) => {
        if (!allowedTypes.has(file.type)) {
          toast.error(`Bỏ qua "${file.name}": chỉ hỗ trợ JPG, PNG, WEBP, GIF.`);
          return false;
        }
        if (file.size > 5 * 1024 * 1024) {
          toast.error(`Bỏ qua "${file.name}": dung lượng tối đa 5MB.`);
          return false;
        }
        return true;
      });
    if (validFiles.length === 0) return;
    try {
      setUploadingTarget(target);
      const uploadedUrls: string[] = [];
      for (const file of validFiles) {
        const { url } = await uploadCompanyImage(file);
        uploadedUrls.push(url);
      }
      setSectionImages((prev) => ({
        ...prev,
        [field]: [...prev[field], ...uploadedUrls].slice(0, 8),
      }));
      toast.success(
        `Đã thêm ${uploadedUrls.length} ảnh vào mục ${sectionLabel}. Nhớ bấm 'Lưu thay đổi'!`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Tải ảnh thất bại, thử lại sau.",
      );
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleAddSector = () => {
    const trimmed = newSectorInput.trim();
    if (!trimmed) return;
    if (/[,;|]/.test(trimmed)) return void toast.error("Tag lĩnh vực không được chứa ký tự , ; hoặc |");
    if (trimmed.length > 50) return void toast.error("Mỗi tag lĩnh vực tối đa 50 ký tự");
    if (sectors.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      return void toast.error("Lĩnh vực này đã tồn tại trong danh sách");
    }
    if (sectors.length >= 10) return void toast.error("Tối đa 10 lĩnh vực hoạt động");
    const nextSectors = [...sectors, trimmed];
    if (nextSectors.join(", ").length > 150) {
      return void toast.error("Tổng độ dài các lĩnh vực tối đa 150 ký tự");
    }
    setSectors(nextSectors);
    setNewSectorInput("");
  };

  const handleAddAward = () => {
    const trimmed = newAwardInput.trim().replaceAll(";", ",");
    if (!trimmed) return;
    if (awardsList.some((a) => a.toLowerCase() === trimmed.toLowerCase())) {
      return void toast.error("Giải thưởng này đã tồn tại trong danh sách.");
    }
    const nextAwards = [...awardsList, trimmed];
    if (nextAwards.join("; ").length > 255) {
      return void toast.error("Tổng độ dài danh sách giải thưởng tối đa 255 ký tự.");
    }
    setAwardsList(nextAwards);
    setNewAwardInput("");
  };

  const handleAddBranch = () => {
    if (branchesList.length >= 20) return void toast.error("Tối đa 20 chi nhánh cho mỗi doanh nghiệp.");
    const fallbackCity = companyForm.thanhPho?.trim() || "Hà Nội";
    const coords = CITY_DEFAULT_COORDS[fallbackCity];
    const newKey = `new-${Date.now()}-${branchesList.length}`;
    setBranchesList((prev) => [
      ...prev,
      { localKey: newKey, thanhPho: fallbackCity, diaChi: "", mapUrl: "", viDo: coords ? String(coords.lat) : "", kinhDo: coords ? String(coords.lng) : "" },
    ]);
    setSelectedBranchKey(newKey);
  };

  const handleUpdateBranch = (localKey: string, patch: Partial<BranchFormItem>) => {
    setBranchesList((prev) => prev.map((item) => (item.localKey === localKey ? { ...item, ...patch } : item)));
  };

  const handleRemoveBranch = (localKey: string) => {
    setBranchesList((prev) => {
      const next = prev.filter((item) => item.localKey !== localKey);
      if (selectedBranchKey === localKey) setSelectedBranchKey(next[0]?.localKey ?? "");
      return next;
    });
  };

  const handleSetHeadquarters = (branch: BranchFormItem) => {
    setCompanyForm((prev) => ({ ...prev, thanhPho: branch.thanhPho || prev.thanhPho, diaChi: branch.diaChi || prev.diaChi }));
    toast.success(`Đã chọn chi nhánh tại ${branch.thanhPho || "địa điểm này"} làm Trụ sở chính. Bấm 'Lưu thay đổi' để xác nhận.`);
  };

  const applyCityFallback = (branch: BranchFormItem, msg: string, errMsg: string) => {
    const cityCoords = CITY_DEFAULT_COORDS[branch.thanhPho.trim()];
    if (cityCoords) {
      handleUpdateBranch(branch.localKey, { viDo: String(cityCoords.lat), kinhDo: String(cityCoords.lng) });
      toast(msg, { icon: "📍" });
    } else {
      toast.error(errMsg);
    }
  };

  const handleLookupCoords = async (branch: BranchFormItem) => {
    const query = [branch.diaChi, branch.thanhPho, "Việt Nam"].map((s) => s.trim()).filter(Boolean).join(", ");
    if (!branch.thanhPho.trim() && !branch.diaChi.trim()) return void toast.error("Vui lòng nhập địa chỉ hoặc thành phố trước.");
    setGeocodingKey(branch.localKey);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`);
      if (res.ok) {
        const results = (await res.json()) as Array<{ lat?: string; lon?: string }>;
        if (results[0]?.lat && results[0]?.lon) {
          handleUpdateBranch(branch.localKey, { viDo: Number(results[0].lat).toFixed(6), kinhDo: Number(results[0].lon).toFixed(6) });
          return void toast.success("Đã lấy tọa độ chính xác từ OpenStreetMap!");
        }
      }
      applyCityFallback(branch, "Không định vị được số nhà cụ thể, đã điền tọa độ trung tâm TP.", "Không tìm thấy tọa độ, vui lòng chọn trực tiếp trên bản đồ.");
    } catch {
      applyCityFallback(branch, "Đã điền tọa độ trung tâm thành phố.", "Không thể kết nối dịch vụ định vị, vui lòng chọn trực tiếp trên bản đồ.");
    } finally {
      setGeocodingKey(null);
    }
  };

  const handleSaveProfile = () => {
    if (!companyForm.tenCongTy?.trim()) {
      toast.error("Tên công ty không được để trống");
      return void setActiveTab("general");
    }
    for (const branch of branchesList) {
      if (!branch.thanhPho.trim() || !branch.diaChi.trim()) {
        toast.error("Mỗi chi nhánh phải điền đầy đủ Thành phố và Địa chỉ chi tiết.");
        setSelectedBranchKey(branch.localKey);
        return void setActiveTab("branches");
      }
      if (branch.viDo.trim() !== "") {
        const lat = Number(branch.viDo);
        if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
          toast.error("Vĩ độ (Latitude) phải nằm trong khoảng -90 đến 90.");
          setSelectedBranchKey(branch.localKey);
          return void setActiveTab("branches");
        }
      }
      if (branch.kinhDo.trim() !== "") {
        const lng = Number(branch.kinhDo);
        if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
          toast.error("Kinh độ (Longitude) phải nằm trong khoảng -180 đến 180.");
          setSelectedBranchKey(branch.localKey);
          return void setActiveTab("branches");
        }
      }
    }
    const serializedAwards = awardsList.map((i) => i.trim()).filter(Boolean).join("; ");
    if (serializedAwards.length > 255) {
      toast.error("Tổng độ dài giải thưởng không được vượt quá 255 ký tự.");
      return void setActiveTab("culture");
    }
    const branchPayloads: UpsertCompanyBranchPayload[] = branchesList.map((b) => ({
      ...(b.maChiNhanh ? { maChiNhanh: b.maChiNhanh } : {}),
      thanhPho: b.thanhPho.trim(),
      diaChi: b.diaChi.trim(),
      mapUrl: b.mapUrl.trim() || null,
      viDo: b.viDo.trim() !== "" ? Number(b.viDo) : null,
      kinhDo: b.kinhDo.trim() !== "" ? Number(b.kinhDo) : null,
    }));
    const payload: UpdateCompanyProfilePayload = {
      company: {
        tenCongTy: companyForm.tenCongTy.trim(),
        tenPhapLy: companyForm.tenPhapLy?.trim() || null,
        aboutMe: companyForm.aboutMe?.trim() || null,
        logoUrl: companyForm.logoUrl?.trim() || null,
        moTa: companyForm.moTa || null,
        phucLoi: companyForm.phucLoi || null,
        chuyenMon: companyForm.chuyenMon || null,
        website: companyForm.website?.trim() || null,
        thanhPho: companyForm.thanhPho?.trim() || null,
        diaChi: companyForm.diaChi?.trim() || null,
        moHinhCongTy: companyForm.moHinhCongTy?.trim() || null,
        quyMo: companyForm.quyMo?.trim() || null,
        quocGia: companyForm.quocGia?.trim() || null,
        thoiGianLamViec: companyForm.thoiGianLamViec?.trim() || null,
        chinhSachOT: companyForm.chinhSachOT?.trim() || null,
        giaiThuong: serializedAwards || null,
        linhVuc: sectors,
        sectionImages,
      },
      branches: branchPayloads,
    };
    const snapshotAtSubmit = currentSnapshot;
    updateProfile(payload, {
      onSuccess: () => {
        setSavedSnapshotOverride(snapshotAtSubmit);
        toast.success("Cập nhật hồ sơ doanh nghiệp thành công!");
      },
      onError: (err) => {
        toast.error(err.message || "Lưu thay đổi thất bại, vui lòng thử lại.");
      },
    });
  };

  return {
    uploadingTarget, cropLogoFile, setCropLogoFile,
    geocodingKey, companyForm, setCompanyForm, sectors, setSectors,
    newSectorInput, setNewSectorInput, awardsList, setAwardsList,
    newAwardInput, setNewAwardInput, sectionImages, setSectionImages,
    branchesList, selectedBranchKey, setSelectedBranchKey,
    hasUnsavedChanges, isUpdating,
    handleSelectLogoFile, handleConfirmCroppedLogo, handleUploadSectionFiles,
    handleAddSector, handleAddAward, handleAddBranch, handleUpdateBranch,
    handleRemoveBranch, handleSetHeadquarters, handleLookupCoords, handleSaveProfile,
  };
}
