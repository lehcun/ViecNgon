"use client";

import React, { useState } from "react";
import toast from "react-hot-toast";
import EmployerRegisterHero from "@/components/auth/EmployerRegisterHero";
import EmployerRegisterStep1, {
  type EmployerStep1Values,
} from "@/components/auth/EmployerRegisterStep1";
import EmployerRegisterStep2, {
  type EmployerStep2Values,
} from "@/components/auth/EmployerRegisterStep2";
import EmployerRegisterSuccess from "@/components/auth/EmployerRegisterSuccess";
import OtpVerificationPanel from "@/components/auth/OtpVerificationPanel";
import EmployerLandingHeader from "@/components/auth/employer-landing/EmployerLandingHeader";
import EmployerWhyChooseSection from "@/components/auth/employer-landing/EmployerWhyChooseSection";
import EmployerPackagesSection from "@/components/auth/employer-landing/EmployerPackagesSection";
import EmployerFeaturesSection from "@/components/auth/employer-landing/EmployerFeaturesSection";
import EmployerPartnersSection from "@/components/auth/employer-landing/EmployerPartnersSection";
import EmployerContactFooter from "@/components/auth/employer-landing/EmployerContactFooter";
import { EmployerSmoothScroll } from "@/components/auth/employer-landing/EmployerMotionPrimitives";
import "@/components/auth/employer-landing/employer-motion.css";
import { useEmployerLandingData } from "@/hooks/company/useEmployerLandingData";
import {
  useRegisterEmployer,
  useUploadBusinessLicense,
} from "@/hooks/auth/useRegisterEmployer";
import {
  useRequestEmployerOtp,
  useResendRegistrationOtp,
  useVerifyEmployerOtp,
} from "@/hooks/auth/useRegistrationOtp";
import { useFormValidation } from "@/hooks/useFormValidation";
import {
  parseApiError,
  validateEmail,
  validatePassword,
  validatePhoneVN,
  validateRequiredText,
  validateUrl,
} from "@/lib/validation";

const STEP1_FIELDS: Array<keyof EmployerStep1Values> = [
  "employerName",
  "email",
  "phone",
  "title",
  "password",
  "confirmPassword",
];

const STEP2_FIELDS: Array<keyof EmployerStep2Values> = [
  "companyName",
  "taxCode",
  "businessLicenseUrl",
  "location",
  "address",
  "website",
  "companyModel",
  "companySize",
  "agreed",
];

export default function EmployerRegistrationPage() {
  const [step, setStep] = useState<1 | "otp" | 2 | 3>(1);
  const [verifiedEmailToken, setVerifiedEmailToken] = useState("");
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [otpCooldown, setOtpCooldown] = useState(60);
  const [otpExpiresMinutes, setOtpExpiresMinutes] = useState(15);
  const [step1, setStep1] = useState<EmployerStep1Values>({
    employerName: "",
    email: "",
    phone: "",
    title: "",
    password: "",
    confirmPassword: "",
  });
  const [step2, setStep2] = useState<EmployerStep2Values>({
    companyName: "",
    taxCode: "",
    businessLicenseUrl: "",
    location: "",
    address: "",
    website: "",
    companyModel: "",
    companySize: "",
    agreed: false,
  });
  const [uploadedLicenseName, setUploadedLicenseName] = useState("");
  const [submittedInfo, setSubmittedInfo] = useState<{
    companyName: string;
    email: string;
  } | null>(null);

  const { mutateAsync: registerEmployer, isPending } = useRegisterEmployer();
  const { mutateAsync: uploadLicense, isPending: isUploadingLicense } =
    useUploadBusinessLicense();
  const { mutateAsync: requestEmployerOtp, isPending: isRequestingOtp } =
    useRequestEmployerOtp();
  const { mutateAsync: verifyEmployerOtp, isPending: isVerifyingOtp } =
    useVerifyEmployerOtp();
  const { mutateAsync: resendRegistrationOtp, isPending: isResendingOtp } =
    useResendRegistrationOtp();
  const {
    data: landingData,
    isLoading: isLoadingLanding,
    isError: isLandingError,
    refetch: refetchLanding,
  } = useEmployerLandingData();

  const step1Validation = useFormValidation<EmployerStep1Values>({
    fieldOrder: STEP1_FIELDS,
    validators: {
      employerName: (val) =>
        validateRequiredText(val, "họ và tên", { maxLength: 100 }),
      email: (val) => validateEmail(val, true),
      phone: (val) => validatePhoneVN(val, true),
      title: (val) => validateRequiredText(val, "chức vụ", { maxLength: 100 }),
      password: (val) => validatePassword(val, { minLength: 8 }),
      confirmPassword: (val, form) => {
        if (!val) return "Vui lòng xác nhận mật khẩu.";
        return val === form.password
          ? ""
          : "Mật khẩu xác nhận không khớp với mật khẩu đã nhập.";
      },
    },
  });

  const step2Validation = useFormValidation<EmployerStep2Values>({
    fieldOrder: STEP2_FIELDS,
    validators: {
      companyName: (val) =>
        validateRequiredText(val, "tên công ty", { maxLength: 150 }),
      taxCode: (val) => {
        const trimmed = val.trim();
        if (!trimmed) return "Vui lòng nhập Mã số thuế doanh nghiệp.";
        if (!/^[0-9]{10}(-[0-9]{3})?$/.test(trimmed)) {
          return "Mã số thuế không hợp lệ (10 số hoặc 13 số dạng 0123456789-001).";
        }
        return "";
      },
      businessLicenseUrl: (val) =>
        val.trim()
          ? ""
          : "Vui lòng tải lên Giấy phép kinh doanh (PDF, JPG, PNG hoặc WEBP).",
      location: (val) =>
        val ? "" : "Vui lòng chọn thành phố / trụ sở chính.",
      address: (val) =>
        val.trim().length > 255 ? "Địa chỉ tối đa 255 ký tự." : "",
      website: (val) =>
        validateUrl(val, { required: false, label: "website công ty" }),
      agreed: (checked) =>
        checked
          ? ""
          : "Bạn cần đồng ý với Điều khoản dịch vụ và Chính sách bảo mật.",
    },
  });

  const handleStep1Change = (
    field: keyof EmployerStep1Values,
    value: string,
  ) => {
    const next = { ...step1, [field]: value };
    setStep1(next);
    if (field === "email" && verifiedEmailToken) {
      setVerifiedEmailToken("");
      setVerifiedEmail("");
    }
    step1Validation.handleFieldChange(field, value, next);
    if (field === "password" && next.confirmPassword) {
      step1Validation.handleFieldChange(
        "confirmPassword",
        next.confirmPassword,
        next,
      );
    }
  };

  const handleStep2Change = (
    field: keyof EmployerStep2Values,
    value: string | boolean,
  ) => {
    const next = { ...step2, [field]: value };
    setStep2(next);
    step2Validation.handleFieldChange(field, value as never, next);
  };

  const handleUploadLicense = async (file: File) => {
    if (!verifiedEmailToken) {
      toast.error("Vui lòng xác thực email bằng OTP trước khi tải lên GPKD.");
      setStep("otp");
      return;
    }
    try {
      const { url } = await uploadLicense({ file, verifiedEmailToken });
      const next = { ...step2, businessLicenseUrl: url };
      setStep2(next);
      setUploadedLicenseName(file.name);
      step2Validation.handleFieldChange("businessLicenseUrl", url, next);
      toast.success("Tải lên Giấy phép kinh doanh thành công!");
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Không thể tải lên Giấy phép kinh doanh.",
      );
    }
  };

  const handleNextStep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!step1Validation.validateAll(step1)) return;

    const normalizedEmail = step1.email.trim().toLowerCase();
    if (verifiedEmailToken && verifiedEmail === normalizedEmail) {
      setStep(2);
      return;
    }

    try {
      const res = await requestEmployerOtp({
        email: step1.email.trim(),
        employerName: step1.employerName.trim(),
      });
      setOtpCooldown(res.cooldownSeconds || 60);
      setOtpExpiresMinutes(
        res.expiresInSeconds
          ? Math.max(1, Math.round(res.expiresInSeconds / 60))
          : 15,
      );
      toast.success(
        res.message || "Mã xác thực OTP đã được gửi tới email của bạn.",
      );
      setStep("otp");
    } catch (err) {
      step1Validation.applyServerError(err, {
        fallbackMessage: "Không thể gửi mã OTP. Vui lòng kiểm tra lại email.",
      });
    }
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!step2Validation.validateAll(step2)) return;

    try {
      const res = await registerEmployer({
        employerName: step1.employerName.trim(),
        email: step1.email.trim(),
        phone: step1.phone.trim(),
        title: step1.title.trim(),
        password: step1.password,
        companyName: step2.companyName.trim(),
        taxCode: step2.taxCode.trim(),
        businessLicenseUrl: step2.businessLicenseUrl.trim(),
        location: step2.location.trim(),
        address: step2.address.trim() || undefined,
        website: step2.website.trim() || undefined,
        companyModel: step2.companyModel || undefined,
        companySize: step2.companySize || undefined,
        verifiedEmailToken,
        acceptedPrivacyPolicy: step2.agreed,
      });

      toast.success(
        res.message ||
          "Đăng ký doanh nghiệp thành công! Hồ sơ đang chờ Quản trị viên duyệt.",
      );
      setSubmittedInfo({
        companyName: res.user.companyName || step2.companyName.trim(),
        email: res.user.email || step1.email.trim(),
      });
      setStep(3);
    } catch (err) {
      const { fieldErrors } = parseApiError(
        err,
        "Đăng ký doanh nghiệp thất bại.",
      );
      const hasStep1Error = STEP1_FIELDS.some((key) => Boolean(fieldErrors[key]));

      if (hasStep1Error) {
        setStep(1);
        step1Validation.applyServerError(err, {
          fallbackMessage: "Vui lòng kiểm tra lại thông tin ở Bước 1.",
        });
        return;
      }

      step2Validation.applyServerError(err, {
        fallbackMessage: "Đăng ký doanh nghiệp thất bại. Vui lòng thử lại.",
      });
    }
  };

  return (
    <div className="min-h-screen bg-surface-page flex flex-col">
      <EmployerSmoothScroll />
      <EmployerLandingHeader />

      {/* Section 1: Hero + Form Đăng ký Doanh nghiệp 2 bước */}
      <section
        id="register-form"
        className="relative py-14 sm:py-20 px-4 sm:px-6 lg:px-8 scroll-mt-16 bg-surface-page emp-hero-backdrop overflow-hidden"
      >
        <main className="relative z-10 w-full max-w-7xl mx-auto flex flex-col lg:flex-row items-center lg:items-start justify-between gap-10 lg:gap-12">
          <EmployerRegisterHero />

          <div
            className="emp-hero-stagger w-full lg:w-6/12 max-w-xl bg-surface-card/95 backdrop-blur-xs rounded-2xl border border-border-default shadow-sm p-6 sm:p-8"
            style={{ "--l": 2 } as React.CSSProperties}
          >
            {step !== 3 && (
              <div className="flex items-start justify-between gap-4 pb-5 mb-6 border-b border-border-default">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-text-primary">
                    Đăng ký tài khoản Nhà tuyển dụng
                  </h2>
                  <p className="text-xs sm:text-sm text-text-muted mt-0.5">
                    {step === 1
                      ? "Bước 1: Thông tin tài khoản & người đại diện doanh nghiệp"
                      : step === "otp"
                        ? "Xác thực email doanh nghiệp bằng mã OTP 6 chữ số"
                        : "Bước 2: Thông tin doanh nghiệp để Quản trị viên xác thực"}
                  </p>
                </div>
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-primary-light text-primary text-xs font-bold tabular-nums shrink-0">
                  {step === "otp" ? "OTP" : `${step}/2`}
                </span>
              </div>
            )}

            <div key={step} className="emp-step-enter">
              {step === 1 && (
                <EmployerRegisterStep1
                  values={step1}
                  errors={step1Validation.errors}
                  formError={step1Validation.formError}
                  isSubmitting={isRequestingOtp}
                  onChange={handleStep1Change}
                  onBlur={(field) =>
                    step1Validation.handleFieldBlur(field, step1[field], step1)
                  }
                  onNext={handleNextStep}
                />
              )}

              {step === "otp" && (
                <OtpVerificationPanel
                  key={step1.email.trim()}
                  email={step1.email.trim()}
                  initialCooldown={otpCooldown}
                  expiresMinutes={otpExpiresMinutes}
                  submitLabel="Xác thực & Sang Bước 2"
                  isVerifying={isVerifyingOtp}
                  isResending={isResendingOtp}
                  onVerify={async (otp) => {
                    const res = await verifyEmployerOtp({
                      email: step1.email.trim(),
                      otp,
                    });
                    setVerifiedEmailToken(res.verifiedEmailToken);
                    setVerifiedEmail(step1.email.trim().toLowerCase());
                    toast.success(
                      res.message ||
                        "Xác thực email thành công! Vui lòng hoàn tất thông tin doanh nghiệp.",
                    );
                    setStep(2);
                  }}
                  onResend={async () => {
                    const res = await resendRegistrationOtp({
                      email: step1.email.trim(),
                      role: "NHATUYENDUNG",
                    });
                    return {
                      cooldownSeconds: res.cooldownSeconds,
                      message: res.message,
                    };
                  }}
                  onChangeEmail={() => setStep(1)}
                />
              )}

              {step === 2 && (
                <EmployerRegisterStep2
                  values={step2}
                  errors={step2Validation.errors}
                  formError={step2Validation.formError}
                  isSubmitting={isPending}
                  isUploadingLicense={isUploadingLicense}
                  uploadedLicenseName={uploadedLicenseName}
                  onChange={handleStep2Change}
                  onBlur={(field) =>
                    step2Validation.handleFieldBlur(field, step2[field], step2)
                  }
                  onUploadLicense={handleUploadLicense}
                  onBack={() => setStep(1)}
                  onSubmit={handleFinalSubmit}
                />
              )}

              {step === 3 && submittedInfo && (
                <EmployerRegisterSuccess
                  companyName={submittedInfo.companyName}
                  email={submittedInfo.email}
                />
              )}
            </div>
          </div>
        </main>
      </section>

      {/* Section 2: Vì sao chọn ViecNgon? */}
      <EmployerWhyChooseSection
        stats={landingData?.stats}
        isLoading={isLoadingLanding}
      />

      {/* Section 3: Giải pháp Đăng tin & Bảng so sánh 4 gói */}
      <EmployerPackagesSection
        packages={landingData?.packages ?? []}
        isLoading={isLoadingLanding}
        isError={isLandingError}
        onRetry={() => refetchLanding()}
      />

      {/* Section 4: Hệ sinh thái tiện ích AI & Tuyển dụng */}
      <EmployerFeaturesSection />

      {/* Section 5: Doanh nghiệp tin dùng & Trích dẫn HR */}
      <EmployerPartnersSection
        partners={landingData?.partners ?? []}
        isLoading={isLoadingLanding}
      />

      {/* Section 6: Liên hệ B2B & Footer */}
      <EmployerContactFooter />
    </div>
  );
}
