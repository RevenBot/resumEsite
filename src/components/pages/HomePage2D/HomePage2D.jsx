import { useState } from "react";
import { useSearch } from "wouter";
import Hero from "./Hero";
import AboutSection from "./AboutSection";
import ExperienceSection from "./ExperienceSection";
import SkillsSection from "./SkillsSection";
import ProjectsSection from "./ProjectsSection";
import ContactSection from "./ContactSection";
import ScrollPathAstronaut from "./ScrollPathAstronaut";
import LibraryBackground from "./LibraryBackground";
import { get2dVariant } from "./variantUtils";
import "./HomePage2D.css";

const HomePage2D = () => {
  const search = useSearch();
  const [randomVariant] = useState(() => Math.random() < 0.5 ? "actual" : "library");
  const variant = get2dVariant(search) ?? randomVariant;
  return (
    <div className={`homepage-2d${variant === 'library' ? ' homepage-2d--library' : ''} flex flex-column min-h-screen surface-ground text-color`} style={{ position: 'relative' }}>
      {variant === 'library' ? <LibraryBackground /> : <ScrollPathAstronaut />}
      <Hero />
      <AboutSection />
      <ExperienceSection />
      <SkillsSection />
      <ProjectsSection />
      <ContactSection />
    </div>
  );
};

export default HomePage2D;
