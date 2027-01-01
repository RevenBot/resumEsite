import { useTranslation } from "react-i18next";
import { Link } from "wouter";

const Hero = () => {
  const { t } = useTranslation("pages");

  return (
    <section
      id="hero"
      className="flex align-items-center justify-content-center min-h-screen surface-ground text-color px-4 py-6"
    >
      <div className="hero-panel text-center">
        <h1 className="text-5xl md:text-7xl font-bold mb-4 line-height-2">
          {t("heroTitle")}
        </h1>
        <p className="text-xl md:text-2xl mb-6 text-color-secondary">
          {t("heroSubtitle")}
        </p>
        <div className="hero-actions flex flex-column md:flex-row gap-3 justify-content-center">
          <a
            href="#about"
            className="p-button p-component p-button-lg p-button-outlined"
          >
            <i className="pi pi-arrow-down mr-2" aria-hidden="true" />
            {t("heroCtaAbout")}
          </a>
          <Link
            href="/?force=3d"
            className="p-button p-component p-button-lg p-button-raised"
          >
            <i className="pi pi-compass mr-2" aria-hidden="true" />
            {t("heroCta3d")}
          </Link>
        </div>
      </div>
    </section>
  );
};

export default Hero;
