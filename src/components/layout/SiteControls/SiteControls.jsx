import { useContext, useState } from "react";
import { Button } from "primereact/button";
import { Dropdown } from "primereact/dropdown";
import { PrimeReactContext } from "primereact/api";
import { useTranslation } from "react-i18next";
import ModeToggle from "../ModeToggle/ModeToggle";

const dropdownPt = {
  root: { style: { background: "var(--highlight-bg)" } },
  trigger: { className: "w-2rem" },
  panel: { style: { background: "var(--highlight-bg)" } },
};

const SiteControls = () => {
  const [theme, setTheme] = useState("dark");
  const { changeTheme } = useContext(PrimeReactContext);

  const { i18n, t } = useTranslation("pages");

  const changeMyTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    changeTheme(
      `lara-${theme}-purple`,
      `lara-${newTheme}-purple`,
      "theme-link",
      () => setTheme(newTheme),
    );
  };

  return (
    <div className="site-toolbar flex align-items-stretch gap-2 w-full max-w-18rem pointer-events-auto">
      <div className="mode-toggle flex-1 min-w-0">
        <ModeToggle pt={dropdownPt} />
      </div>
      <div className="site-language-selector flex-1 min-w-0">
        <Dropdown
          value={i18n.language}
          onChange={(e) => i18n.changeLanguage(e.value)}
          options={i18n.languages}
          placeholder={t("selectLanguage")}
          ariaLabel={t("selectLanguage")}
          className="site-controls-dropdown w-full"
          panelClassName="site-controls-dropdown-panel"
          pt={dropdownPt}
        />
      </div>
      <Button
        type="button"
        outlined
        icon={theme === "dark" ? "pi pi-moon" : "pi pi-sun"}
        className="site-theme-button flex-none w-3rem surface-border"
        aria-label={t("toggleTheme")}
        aria-pressed={theme === "light"}
        onClick={changeMyTheme}
        pt={{ root: dropdownPt.root }}
      />
    </div>
  );
};

export default SiteControls;
