import Image from "next/image";
import Footer from "@/components/Footer";
import { ProgramMediaSection } from "@/components/AcroxTvMediaSection";
import ProgramInstagramProfile from "@/components/ProgramInstagramProfile";
import SponsorRibbon from "@/components/SponsorRibbon";
import Navbar from "@/components/Navbar";
import ScrollReveal from "@/components/ScrollReveal";
import type { Program } from "@/domain/programs";
import { InstagramIcon } from "@/components/icons";
import footerStyles from "@/app/home-design.module.css";
import styles from "./ProgramPage.module.css";

type ProgramPageProps = {
  program: Program;
};

export default function ProgramPage({ program }: ProgramPageProps) {
  const theme = program.slug === "alta-data-te-tire" ? styles.alta : styles.nutrition;

  return (
    <div className={`${styles.page} ${theme} program-page`}>
      <Navbar />
      <ScrollReveal />
      <main className={`${styles.main} program-page-main`}>
        <section className={`${styles.hero} program-hero`} aria-labelledby="program-title">
          <div className={`${styles.copy} program-hero-copy`}>
            <p className={`${styles.kicker} program-hero-kicker`}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M4.6 4.8a10.4 10.4 0 0 0 0 14.4m3.3-11.1a5.7 5.7 0 0 0 0 7.8M19.4 4.8a10.4 10.4 0 0 1 0 14.4m-3.3-11.1a5.7 5.7 0 0 1 0 7.8" />
                <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
              </svg>
              ACROX TV
            </p>
            <h1 id="program-title" className={styles.title}>{program.name}</h1>
            <p className={`${styles.summary} program-hero-summary`}>{program.summary}</p>
            <p className={`${styles.schedule} program-schedule`}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <rect x="3" y="5" width="18" height="16" rx="3" />
                <path d="M7 3v4m10-4v4M3 10h18" />
              </svg>
              {program.schedule}
            </p>
            <nav className={styles.actions} aria-label="Acciones del programa">
              <a className={`${styles.latestAction} btn primary`} href="#ultimo-programa">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M6 4.8a1.7 1.7 0 0 1 2.6-1.5l12 7.3a1.6 1.6 0 0 1 0 2.8l-12 7.3A1.7 1.7 0 0 1 6 19.2Z" />
                </svg>
                Ver último programa
              </a>
              <a className={styles.instagramAction} href={program.instagramUrl} target="_blank" rel="noopener noreferrer">
                <InstagramIcon aria-hidden="true" /><span>Instagram</span>
              </a>
            </nav>
          </div>
          <div className={`${styles.artwork} program-hero-identity`} role="img" aria-label={program.hostNameArtworkAlt}>
            <Image className={`${styles.logo} program-hero-logo`} src={program.coverLogoSrc!} alt="" width={1024} height={1024} sizes="(max-width: 600px) 32vw, (max-width: 900px) 28vw, 240px" priority />
            <Image
              className={`${styles.cover} program-hero-cover`}
              src={program.heroArtworkSrc}
              alt=""
              width={program.heroArtworkWidth}
              height={program.heroArtworkHeight}
              sizes="(max-width: 900px) 50vw, 420px"
              priority
            />
            <Image
              className={`${styles.hostName} program-host-name`}
              src={program.hostNameArtworkSrc}
              alt=""
              width={program.hostNameArtworkWidth}
              height={program.hostNameArtworkHeight}
              sizes="(max-width: 900px) 52vw, 350px"
              priority
            />
          </div>
        </section>
        <div className={styles.supporting}>
          <ProgramMediaSection
            programSlug={program.slug}
            instagramProfile={(
              <ProgramInstagramProfile
                instagramUrl={program.instagramUrl}
                artworkSrc={program.heroArtworkSrc}
                artworkWidth={program.heroArtworkWidth}
                artworkHeight={program.heroArtworkHeight}
              />
            )}
          />
          <SponsorRibbon sponsors={program.sponsors} reveal />
        </div>
      </main>
      <div className={footerStyles.home}>
        <div className={`${footerStyles.footer} program-footer-shell`}>
          <Footer anchorPrefix="/" />
        </div>
      </div>
    </div>
  );
}
