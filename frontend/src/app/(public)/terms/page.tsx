import type { Metadata } from "next";
import Link from "next/link";
import {
  LegalDocumentLayout,
  type LegalSection,
} from "@/components/legal/LegalDocumentLayout";
import { BRAND_CONFIG } from "@/constants/brand";

export const metadata: Metadata = {
  title: `Điều khoản sử dụng | ${BRAND_CONFIG.name}`,
  description:
    "Điều khoản sử dụng nền tảng tuyển dụng IT ViecNgon dành cho Ứng viên và Nhà tuyển dụng tại Việt Nam.",
};

const TERMS_SECTIONS: LegalSection[] = [
  {
    id: "scope",
    title: "1. Phạm vi áp dụng & Chấp thuận điều khoản",
    body: (
      <p>
        Khi đăng ký tài khoản hoặc sử dụng các dịch vụ tại{" "}
        <strong>{BRAND_CONFIG.siteUrl}</strong>, bạn (bao gồm Ứng viên và Nhà
        tuyển dụng) xác nhận đã đọc, hiểu và đồng ý tuân thủ các quy định trong
        Điều khoản sử dụng này cũng như{" "}
        <Link href="/privacy" className="text-primary font-semibold underline">
          Chính sách bảo mật &amp; Xử lý dữ liệu cá nhân
        </Link>
        .
      </p>
    ),
  },
  {
    id: "candidate-rules",
    title: "2. Quyền và trách nhiệm của Ứng viên",
    body: (
      <ul className="list-disc pl-5 space-y-1.5">
        <li>
          Cung cấp thông tin cá nhân, hồ sơ năng lực và tệp CV PDF trung thực,
          không giả mạo danh tính hoặc mạo danh cá nhân/tổ chức khác.
        </li>
        <li>
          Không chèn nội dung ẩn (Prompt Injection), mã độc hoặc liên kết lừa
          đảo vào tệp CV hay hồ sơ trực tuyến.
        </li>
        <li>
          Ứng viên có toàn quyền quản lý hồ sơ, bật/tắt trạng thái tìm việc, rút
          đơn ứng tuyển và tự yêu cầu xóa tài khoản tại trang{" "}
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
    id: "employer-rules",
    title: "3. Quyền và trách nhiệm của Nhà tuyển dụng (KYB)",
    body: (
      <ul className="list-disc pl-5 space-y-1.5">
        <li>
          Doanh nghiệp đăng ký tuyển dụng phải cung cấp trung thực Mã số thuế
          (MST) và Giấy chứng nhận đăng ký doanh nghiệp (GPKD) để Quản trị viên
          xác thực (KYB) trước khi đăng tin công khai.
        </li>
        <li>
          Chỉ sử dụng dữ liệu CV ứng viên nhận được qua nền tảng cho mục đích
          tuyển dụng đúng vị trí đã đăng; nghiêm cấm mua bán, phát tán hoặc dùng
          vào mục đích ngoài tuyển dụng.
        </li>
        <li>
          Nghiêm cấm đăng tin tuyển dụng ảo, thu phí ứng viên trái phép hoặc nội
          dung vi phạm pháp luật lao động Việt Nam.
        </li>
      </ul>
    ),
  },
  {
    id: "packages-and-ai",
    title: "4. Gói dịch vụ, tính năng AI & Giới hạn trách nhiệm",
    body: (
      <>
        <p>
          Các tính năng bóc tách CV tự động và chấm điểm độ phù hợp (AI Match)
          trên ViecNgon chỉ đóng vai trò hỗ trợ tham khảo, không thay thế quyết
          định tuyển dụng cuối cùng của con người.
        </p>
        <p>
          ViecNgon bảo lưu quyền tạm khóa hoặc đình chỉ vĩnh viễn tài khoản vi
          phạm điều khoản nhằm bảo vệ cộng đồng ứng viên và doanh nghiệp uy tín.
        </p>
      </>
    ),
  },
  {
    id: "contact",
    title: "5. Liên hệ giải quyết khiếu nại",
    body: (
      <p>
        Mọi thắc mắc hoặc khiếu nại liên quan đến Điều khoản sử dụng, vui lòng
        liên hệ bộ phận hỗ trợ qua email{" "}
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

export default function TermsPage() {
  return (
    <LegalDocumentLayout
      badge="Pháp lý nền tảng"
      title={`Điều khoản sử dụng ${BRAND_CONFIG.name}`}
      subtitle="Quy tắc minh bạch về quyền, nghĩa vụ và tiêu chuẩn an toàn khi sử dụng nền tảng tuyển dụng IT ViecNgon."
      sections={TERMS_SECTIONS}
      siblingLink={{
        href: "/privacy",
        label: "Chính sách bảo mật (NĐ 13/2023/NĐ-CP)",
      }}
    />
  );
}
