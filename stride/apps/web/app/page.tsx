import { Navbar } from "@/components/landing/Navbar";
import { Hero } from "@/components/landing/Hero";
import { FeaturesScroll } from "@/components/landing/FeaturesScroll";
import { StatsBar } from "@/components/landing/StatsBar";
import { CrossPlatform } from "@/components/landing/CrossPlatform";
import { Downloads } from "@/components/landing/Downloads";
import { Highlights } from "@/components/landing/Testimonials";
import { Contact } from "@/components/landing/Contact";
import { FinalCTA } from "@/components/landing/FinalCTA";
import { Footer } from "@/components/landing/Footer";
import { LenisRoot } from "@/components/landing/lenis-root";

export default function HomePage() {
  return (
    <LenisRoot>
      <main className="stride-landing min-h-screen bg-[#08080f] text-slate-100">
        <Navbar />
        <Hero />
        <FeaturesScroll />
        <StatsBar />
        <CrossPlatform />
        <Downloads />
        <Highlights />
        <Contact />
        <FinalCTA />
        <Footer />
      </main>
    </LenisRoot>
  );
}

