import ProgramDirectoryCard from "@/components/ProgramDirectoryCard";
import { PROGRAMS } from "@/domain/programs";
import styles from "@/app/home-design.module.css";

const posterThemes = {
  "alta-data-te-tire": styles.altaDataPoster,
  "mas-que-nutricion": styles.nutritionPoster
};

const StreamingSection = () => {
  return (
    <section id="acroxtv" className="section program-directory" aria-labelledby="acroxtv-directory-title">
      <div className="program-directory-heading">
        <p className="content-kicker-line">
          <span aria-hidden="true" />
          <span>ACROX TV</span>
        </p>
        <h2 id="acroxtv-directory-title">Dos programas. <span>Una señal.</span></h2>
        <p>Conversaciones, datos y bienestar con identidad propia. Elegí una señal para conocer su universo.</p>
      </div>
      <div className="program-directory-grid" role="region" aria-label="Programas de Acrox TV">
        {PROGRAMS.map((program) => (
          <div key={program.slug} className={posterThemes[program.slug]}>
            <ProgramDirectoryCard program={program} />
          </div>
        ))}
      </div>
    </section>
  );
};

export default StreamingSection;
