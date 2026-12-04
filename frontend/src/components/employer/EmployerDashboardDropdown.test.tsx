import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import EmployerDashboardDropdown from "./EmployerDashboardDropdown";

const logoutMock = vi.fn();

vi.mock("@/store/authStore", () => ({
  useAuthStore: () => ({
    user: { name: "HR Lead", email: "hr@viecngon.vn" },
  }),
}));

vi.mock("@/hooks/auth/useLogout", () => ({
  useLogout: () => ({ mutate: logoutMock }),
}));

vi.mock("@/hooks/recruiter/useCampaigns", () => ({
  useCampaigns: () => ({
    remainingCredits: 7,
    highestActiveCampaign: { tenGoi: "Gói Diamond" },
    isLoading: false,
  }),
}));

vi.mock("@/hooks/recruiter/useRecruiterProfile", () => ({
  useRecruiterProfile: () => ({
    recruiterProfile: {
      companyRole: "OWNER",
      company: { name: "ViecNgon Corp", slug: "viecngon-corp" },
    },
  }),
}));

describe("EmployerDashboardDropdown", () => {
  it("mở dropdown menu bằng nút button native, hiện đúng lượt đăng tin và gọi đăng xuất", () => {
    render(<EmployerDashboardDropdown />);
    const trigger = screen.getByRole("button", { name: /HR Lead/i });
    fireEvent.click(trigger);

    expect(screen.getByText("Gói Diamond")).toBeInTheDocument();
    expect(screen.getByText("Còn 7 lượt đăng tin")).toBeInTheDocument();

    const logoutBtn = screen.getByRole("button", { name: /Đăng xuất/i });
    fireEvent.click(logoutBtn);
    expect(logoutMock).toHaveBeenCalledTimes(1);
  });
});
