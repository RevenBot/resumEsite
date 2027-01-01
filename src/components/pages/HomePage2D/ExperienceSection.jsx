import { useTranslation } from "react-i18next";

const roles = [
  { key: "labitech", company: "Labitech" },
  { key: "dm", company: "DM S.r.l." },
  { key: "aicod", company: "AICOD S.r.l." },
];

const ExperienceSection = () => {
  const { t } = useTranslation("pages");

  return (
    <section
      id="experience"
      aria-labelledby="experience-title"
      className="flex flex-column align-items-center m-3 p-5 border-round surface-card border-1 border-300"
    >
      <div className="flex flex-column gap-4 section-content w-full">
        <h2 id="experience-title" className="text-4xl font-bold m-0 text-center">
          {t("experience.title")}
        </h2>
        {roles.map(({ key, company }) => (
          <article key={key} className="flex flex-column gap-2 surface-100 border-round border-1 border-300 p-3 md:p-4">
            <header className="flex flex-wrap align-items-baseline justify-content-between gap-2">
              <h3 className="text-xl font-semibold m-0">{company}</h3>
              <p className="m-0 text-color-secondary">{t(`experience.${key}.period`)}</p>
            </header>
            <p className="font-medium m-0">{t(key === "labitech" ? "heroTitle" : "experience.internTitle")}</p>
            <p className="text-color-secondary line-height-3 m-0">{t(`experience.${key}.description`)}</p>
          </article>
        ))}
      </div>
    </section>
  );
};

export default ExperienceSection;
