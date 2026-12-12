"use client";

import React, { useState } from "react";
import { Loader2, X } from "lucide-react";
import toast from "react-hot-toast";
import { useUpdateCandidateProfile } from "@/hooks/candidate/useUpdateCandidateProfile";
import { useUploadCandidateAvatar } from "@/hooks/candidate/useUploadCandidateAvatar";
import {
  ImageCropperModal,
  validateAvatarImageFile,
} from "@/components/ui/ImageCropperModal";
import { CandidateProfileResponse } from "@viecngon/types";
import { FormBannerError } from "@/components/ui/FormField";
import { useFormValidation } from "@/hooks/useFormValidation";
import {
  validatePhoneVN,
  validateRequiredText,
  validateUrl,
} from "@/lib/validation";
import PersonalInfoAvatarColumn from "./PersonalInfoAvatarColumn";
import PersonalInfoFormFields, {
  type PersonalInfoFormValues,
} from "./PersonalInfoFormFields";

interface PersonalInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: CandidateProfileResponse | null;
}

const getInitialFormData = (
  data?: CandidateProfileResponse | null,
): PersonalInfoFormValues => {
  const addressParts = data?.address
    ? data.address.split(", ")
    : ["", "Đà Nẵng"];
  const formattedDate = data?.dateOfBirth
    ? new Date(data.dateOfBirth).toISOString().split("T")[0]
    : "";

  const fallbackLegacyLink =
    !data?.personalLink &&
    data?.cvUrl &&
    !data.cvUrl.toLowerCase().includes(".pdf")
      ? data.cvUrl
      : "";

  return {
    userName: data?.candidateName || data?.account?.userName || "",
    profession: data?.profession || "",
    yearsOfExperience:
      data?.yearsOfExperience !== null && data?.yearsOfExperience !== undefined
        ? String(data.yearsOfExperience)
        : "",
    phoneNumber: data?.account?.phoneNumber || "",
    dateOfBirth: formattedDate,
    gender: data?.gender || "Nam",
    street: addressParts[0] || "",
    city: addressParts[1] || "Đà Nẵng",
    personalLink: data?.personalLink || fallbackLegacyLink,
    avatarUrl: data?.avatarUrl || "",
  };
};

export default function PersonalInfoModal({
  isOpen,
  onClose,
  initialData,
}: PersonalInfoModalProps) {
  const { updateCandidateProfile, isPending } = useUpdateCandidateProfile();
  const { mutateAsync: uploadAvatarAsync, isPending: isUploadingAvatar } =
    useUploadCandidateAvatar();

  const [formData, setFormData] = useState<PersonalInfoFormValues>(() =>
    getInitialFormData(initialData),
  );
  const [showAvatarInput, setShowAvatarInput] = useState(false);
  const [cropAvatarFile, setCropAvatarFile] = useState<File | null>(null);

  const {
    errors,
    formError,
    handleFieldBlur,
    handleFieldChange,
    validateAll,
    applyServerError,
  } = useFormValidation<PersonalInfoFormValues>({
    fieldOrder: [
      "userName",
      "profession",
      "yearsOfExperience",
      "phoneNumber",
      "dateOfBirth",
      "city",
      "personalLink",
      "avatarUrl",
    ],
    validators: {
      userName: (val) =>
        validateRequiredText(val, "họ và tên", { minLength: 2, maxLength: 100 }),
      profession: (val) =>
        validateRequiredText(val, "chức danh", { maxLength: 100 }),
      yearsOfExperience: (val) => {
        if (val === "") return "";
        const num = Number(val);
        if (Number.isNaN(num) || num < 0 || num > 50) {
          return "Số năm kinh nghiệm phải từ 0 đến 50.";
        }
        return "";
      },
      phoneNumber: (val) => validatePhoneVN(val, true),
      dateOfBirth: (val) => {
        if (!val) return "Vui lòng chọn ngày sinh.";
        const dob = new Date(val);
        if (Number.isNaN(dob.getTime())) return "Ngày sinh không hợp lệ.";
        if (dob > new Date()) return "Ngày sinh không được ở tương lai.";
        return "";
      },
      city: (val) => (val ? "" : "Vui lòng chọn tỉnh/thành phố."),
      personalLink: (val) =>
        validateUrl(val, {
          required: false,
          label: "liên kết cá nhân",
          maxLength: 255,
        }),
      avatarUrl: (val) =>
        validateUrl(val, {
          required: false,
          label: "đường dẫn ảnh đại diện",
          maxLength: 255,
        }),
    },
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    const field = name as keyof PersonalInfoFormValues;
    const next = { ...formData, [field]: value };
    setFormData(next);
    handleFieldChange(field, value, next);
  };

  const handleSave = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!validateAll(formData)) {
      if (
        validateUrl(formData.avatarUrl, {
          required: false,
          label: "đường dẫn ảnh đại diện",
          maxLength: 255,
        }) !== ""
      ) {
        setShowAvatarInput(true);
      }
      return;
    }

    const fullAddress = formData.street.trim()
      ? `${formData.street.trim()}, ${formData.city}`
      : formData.city;

    updateCandidateProfile(
      {
        userName: formData.userName.trim(),
        profession: formData.profession.trim(),
        ...(formData.yearsOfExperience !== ""
          ? { yearsOfExperience: Number(formData.yearsOfExperience) }
          : {}),
        phoneNumber: formData.phoneNumber.trim(),
        dateOfBirth: formData.dateOfBirth,
        gender: formData.gender,
        address: fullAddress,
        personalLink: formData.personalLink.trim(),
        avatarUrl: formData.avatarUrl.trim(),
      },
      {
        onSuccess: () => {
          toast.success("Cập nhật thông tin thành công!");
          onClose();
        },
        onError: (error) => {
          const applied = applyServerError(error, {
            fallbackMessage: "Có lỗi xảy ra, vui lòng thử lại!",
          });
          toast.error(applied.message);
        },
      },
    );
  };

  if (!isOpen) return null;

  const isAvatarUrlValid =
    Boolean(formData.avatarUrl.trim()) &&
    validateUrl(formData.avatarUrl, { required: false }) === "";

  const handleSelectAvatarFile = (file: File | undefined) => {
    if (!file) return;
    const validationError = validateAvatarImageFile(file);
    if (validationError) {
      toast.error(validationError);
      return;
    }
    setCropAvatarFile(file);
  };

  const handleConfirmCroppedAvatar = async (croppedFile: File) => {
    try {
      const { url } = await uploadAvatarAsync({
        file: croppedFile,
        persist: false,
      });
      const next = { ...formData, avatarUrl: url };
      setFormData(next);
      handleFieldChange("avatarUrl", url, next);
      setCropAvatarFile(null);
      toast.success("Đã cắt ảnh đại diện! Bấm 'Lưu' để hoàn tất cập nhật.");
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Không thể tải ảnh đại diện lên.";
      toast.error(msg);
    }
  };

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm transition-opacity">
      <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[90vh] animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <h2 className="text-xl font-bold text-slate-800">
            Thông tin cá nhân
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending || isUploadingAvatar}
            className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 p-2 rounded-full transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <X size={24} />
          </button>
        </div>

        <form
          id="personal-info-form"
          onSubmit={handleSave}
          noValidate
          className="flex-1 overflow-y-auto p-6 md:p-8"
        >
          <FormBannerError message={formError} className="mb-5" />

          <div className="flex flex-col md:flex-row gap-10">
            <PersonalInfoAvatarColumn
              avatarUrl={formData.avatarUrl}
              userName={formData.userName}
              isAvatarUrlValid={isAvatarUrlValid}
              showAvatarInput={showAvatarInput}
              avatarUrlError={errors.avatarUrl}
              onToggleAvatarInput={() => setShowAvatarInput((prev) => !prev)}
              onSelectFile={handleSelectAvatarFile}
              onClearAvatar={() => {
                const next = { ...formData, avatarUrl: "" };
                setFormData(next);
                handleFieldChange("avatarUrl", "", next);
              }}
              onChangeAvatarUrl={handleChange}
              onBlurAvatarUrl={() =>
                handleFieldBlur("avatarUrl", formData.avatarUrl, formData)
              }
            />

            <PersonalInfoFormFields
              formData={formData}
              email={initialData?.account?.email || ""}
              errors={errors}
              onChange={handleChange}
              onBlur={(field) =>
                handleFieldBlur(field, formData[field], formData)
              }
            />
          </div>
        </form>

        <div className="p-6 border-t border-slate-100 flex justify-end gap-4 bg-slate-50 rounded-b-2xl">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending || isUploadingAvatar}
            className="px-6 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Huỷ
          </button>
          <button
            type="submit"
            form="personal-info-form"
            disabled={isPending || isUploadingAvatar}
            className="inline-flex items-center gap-2 px-8 py-2.5 text-sm font-bold text-white bg-primary hover:bg-primary-hover shadow-md shadow-primary/20 rounded-lg transition-all active:scale-95 disabled:bg-slate-400 disabled:cursor-not-allowed"
          >
            {isPending && <Loader2 size={15} className="animate-spin" />}
            <span>{isPending ? "Đang lưu..." : "Lưu"}</span>
          </button>
        </div>
      </div>
      <ImageCropperModal
        key={
          cropAvatarFile
            ? `${cropAvatarFile.name}-${cropAvatarFile.size}-${cropAvatarFile.lastModified}`
            : "candidate-modal-crop-closed"
        }
        isOpen={Boolean(cropAvatarFile)}
        file={cropAvatarFile}
        title="Cập nhật ảnh đại diện"
        cropShape="circle"
        isSubmitting={isUploadingAvatar}
        onClose={() => setCropAvatarFile(null)}
        onConfirm={handleConfirmCroppedAvatar}
      />
    </div>
  );
}
