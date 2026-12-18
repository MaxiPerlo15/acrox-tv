import Image from "next/image";
import { InstagramIcon } from "@/components/icons";
import styles from "./ProgramInstagramProfile.module.css";

type ProgramInstagramProfileProps = {
  instagramUrl: string;
  artworkSrc: string;
  artworkWidth: number;
  artworkHeight: number;
};

export default function ProgramInstagramProfile({
  instagramUrl,
  artworkSrc,
  artworkWidth,
  artworkHeight
}: ProgramInstagramProfileProps) {
  const [, profileName] = new URL(instagramUrl).pathname.split("/");

  return (
    <section className={styles.section} aria-label="Instagram" data-program-instagram-profile>
      <h2 className={styles.heading}>Instagram</h2>
      <a className={styles.card} href={instagramUrl} target="_blank" rel="noopener noreferrer">
        <Image
          className={styles.artwork}
          src={artworkSrc}
          alt=""
          width={artworkWidth}
          height={artworkHeight}
          sizes="(max-width: 500px) 56vw, 260px"
          loading="lazy"
        />
        <span className={styles.badge}><InstagramIcon /></span>
        <strong className={styles.handle}>@{profileName}</strong>
        <span className={styles.action}>Ver perfil</span>
      </a>
    </section>
  );
}
