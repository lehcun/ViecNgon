import type { Metadata } from "next";
import Link from "next/link";
import {
  LegalDocumentLayout,
  type LegalSection,
} from "@/components/legal/LegalDocumentLayout";
import { BRAND_CONFIG } from "@/constants/brand";

export const metadata: Metadata = {
  title: `Chính sách bảo mật & Xử lý dữ liệu cá nhân | ${BRAND_CONFIG.name}`,
  description:
    "Chính sách bảo mật và xử lý dữ liệu cá nhân tuân thủ Nghị định 13/2023/NĐ-CP tại ViecNgon.",
};

const PRIVACY_SECTIONS: LegalSection[] = [
  {
    id: "decree-13",
    title: "1. Tuân thủ Nghị định 13/2023/NĐ-CP",
    body: (
      <p>
        <strong>{BRAND_CONFIG.name}</strong> (vận hành tại{" "}
        <strong>{BRAND_CONFIG.siteUrl}</strong>) thực hiện thu thập, lưu trữ và
        xử lý dữ liệu cá nhân của Ứng viên và Nhà tuyển dụng tuân thủ{" "}
        <strong>Nghị định 13/2023/NĐ-CP</strong> của Chính phủ Việt Nam về Bảo
        vệ dữ liệu cá nhân (PDPD).
      </p>
    ),
  },
  {
    id: "data-collected",
    title: "2. Danh mục dữ liệu cá nhân được thu thập",
    body: (
      <ul className="list-disc pl-5 space-y-1.5">
        <li>
          <strong>Dữ liệu định danh &amp; liên hệ:</strong> Họ tên, địa chỉ
          email, số điện thoại, địa chỉ cư trú, ngày sinh, giới tính.
        </li>
        <li>
          <strong>Dữ liệu nghề nghiệp (CV):</strong> Quá trình làm việc, học
          vấn, chứng chỉ, kỹ năng chuyên môn, tệp CV PDF tải lên và thư giới
          thiệu khi ứng tuyển.
        </li>
        <li>
          <strong>Dữ liệu doanh nghiệp (KYB):</strong> Mã số thuế (MST), Giấy
          chứng nhận ĐKKD, email công ty và thông tin người đại diện tuyển dụng.
        </li>
      </ul>
    ),
  },
  {
    id: "cross-border",
    title:
      "3. Xử lý dữ liệu qua bên thứ ba & Chuyển dữ liệu ra nước ngoài (AI & Cloud)",
    body: (
      <>
        <p>
          Để cung cấp dịch vụ tuyển dụng thông minh, một phần dữ liệu CV hoặc
          tài liệu bạn chủ động tải lên được xử lý qua các đối tác hạ tầng đặt
          máy chủ ngoài lãnh thổ Việt Nam:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Google Gemini API (Google LLC):</strong> Bóc tách nội dung
            CV PDF và gợi ý độ phù hợp kỹ năng khi bạn chủ động bấm sử dụng tính
            năng phân tích CV bằng AI hoặc nộp hồ sơ.
          </li>
          <li>
            <strong>Cloudinary:</strong> Lưu trữ bảo mật tệp CV PDF, ảnh đại
            diện, logo công ty và giấy phép kinh doanh qua giao thức mã hóa
            HTTPS.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "subject-rights",
    title: "4. Quyền truy cập, chỉnh sửa & xóa dữ liệu cá nhân",
    body: (
      <ul className="list-disc pl-5 space-y-1.5">
        <li>
          Bạn có quyền xem, tải xuống CV, chỉnh sửa thông tin hồ sơ bất kỳ lúc
          nào tại trang{" "}
          <Link
            href="/cv-profile"
            className="text-primary font-semibold underline"
          >
            Hồ sơ trực tuyến
          </Link>
          .
        </li>
        <li>
          <strong>Quyền yêu cầu xóa dữ liệu cá nhân:</strong> Ứng viên có thể tự
          xóa tài khoản và ẩn danh hóa toàn bộ dữ liệu cá nhân ngay lập tức tại
          mục <em>Xóa tài khoản &amp; Dữ liệu cá nhân</em> trong{" "}
          <Link
            href="/settings"
            className="text-primary font-semibold underline"
          >
            Cài đặt tài khoản
          </Link>
          .
        </li>
      </ul>
    ),
  },
  {
    id: "retention-contact",
    title: "5. Thời gian lưu trữ & Đầu mối bảo vệ dữ liệu",
    body: (
      <p>
        Dữ liệu được lưu trữ trong suốt thời gian tài khoản còn hoạt động. Sau
        khi bạn thực hiện tự xóa tài khoản, toàn bộ thông tin định danh cá nhân
        và tệp CV được xóa/ẩn danh hóa ngay lập tức. Liên hệ đầu mối bảo vệ dữ
        liệu qua{" "}
        <a
          href={`mailto:${BRAND_CONFIG.supportEmail}`}
          className="text-primary font-semibold underline"
        >
          {BRAND_CONFIG.supportEmail}
        </a>{" "}
        hoặc hotline <strong>{BRAND_CONFIG.hotline}</strong>.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalDocumentLayout
      badge="Nghị định 13/2023/NĐ-CP"
      title={`Chính sách bảo mật & Dữ liệu cá nhân ${BRAND_CONFIG.name}`}
      subtitle="Cam kết minh bạch về cách ViecNgon thu thập, bảo vệ và trao quyền kiểm soát dữ liệu cá nhân cho người dùng."
      sections={PRIVACY_SECTIONS}
      siblingLink={{
        href: "/terms",
        label: "Điều khoản sử dụng",
      }}
    />
  );
}
