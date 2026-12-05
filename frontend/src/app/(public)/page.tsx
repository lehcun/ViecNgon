import HeroSection from "@/components/HeroSection";
import QuickLinks from "@/components/QuickLinks";
import FeaturedJobsSection from "@/components/home/FeaturedJobsSection";
import RecommendedJobsSection from "@/components/home/RecommendedJobsSection";
import TopEmployers from "@/components/TopCompany";
import "@/components/auth/employer-landing/employer-motion.css";

export default function Home() {
  return (
    <div className="w-full min-w-0 flex-1 flex flex-col">
      <HeroSection />
      <QuickLinks />
      <RecommendedJobsSection />
      <FeaturedJobsSection />
      <TopEmployers />
    </div>
  );
}
