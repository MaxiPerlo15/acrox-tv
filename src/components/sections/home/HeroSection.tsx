import Image from "next/image";
import Link from "next/link";
import styles from "./HeroSection.module.css";

export default function HeroSection() {
  return (
    <section id="inicio" className={`hero ${styles.hero}`}>
      <div className={styles.backdrop} aria-hidden="true">
        <Image
          src="/acrox-ui/home/estudio.webp"
          alt=""
          width={1881}
          height={836}
          priority
          sizes="100vw"
        />
      </div>
      <div className={styles.copy}>
        <p className={styles.eyebrow}>PRODUCTORA AUDIOVISUAL</p>
        <h1>
          <span className={styles.titleLine}>Producción</span>{" "}
          <span className={`${styles.titleLine} hero-title-accent`}>audiovisual</span>{" "}
          <span className={styles.titleDetail}>
            integral para <span className="hero-title-accent">eventos, marcas</span> y proyectos culturales.
          </span>
        </h1>
        <p className={styles.lead}>
          Producción audiovisual para eventos, streaming y contenidos que conectan con tu audiencia. De Las Varillas a toda la región.
        </p>
        <div className={`hero-actions ${styles.actions}`}>
          <a href="#contacto" className={styles.primary}>
            Solicitar Propuesta
          </a>
          <Link href="/proyectos" className={styles.outline}>
            <span>Ver Nuestros Proyectos</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
