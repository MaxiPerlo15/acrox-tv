import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import AboutSection from "@/components/sections/home/AboutSection";
import ContactSection from "@/components/sections/home/ContactSection";
import HeroSection from "@/components/sections/home/HeroSection";
import HomeJsonLd from "@/components/sections/home/HomeJsonLd";
import HomeProjectsTeaser from "@/components/sections/home/HomeProjectsTeaser";
import ServicesSection from "@/components/sections/home/ServicesSection";
import StreamingSection from "@/components/sections/home/StreamingSection";
import { HOME_SERVICES } from "@/domain/home-content";
import { env } from "@/lib/env";
import styles from "./home-design.module.css";

export default function HomePage() {
  return (
    <div className={`home-page ${styles.home}`}>
      <HomeJsonLd
        links={{
          whatsappNumber: env.whatsappNumber,
          contactEmail: env.contactEmail,
          instagramUrl: env.instagramUrl,
          tiktokUrl: env.tiktokUrl,
          youtubeUrl: env.youtubeUrl
        }}
      />
      <Navbar />

      <main className={styles.main}>
        <HeroSection />
        <StreamingSection />
        <HomeProjectsTeaser />
        <ServicesSection services={HOME_SERVICES} />
        <AboutSection />
        <ContactSection
          whatsappNumber={env.whatsappNumber}
          contactEmail={env.contactEmail}
          instagramUrl={env.instagramUrl}
          tiktokUrl={env.tiktokUrl}
          youtubeUrl={env.youtubeUrl}
        />
      </main>

      <div className={styles.footer}>
        <Footer />
      </div>
    </div>
  );
}
