import { useLocation, useRoute } from "wouter";
import { useTranslation } from "react-i18next";
import { Dropdown } from "primereact/dropdown";

const ModeToggle = ({ pt }) => {
  const [, setLocation] = useLocation();
  const [is2d] = useRoute("/2d");
  const { t } = useTranslation("pages");
  const currentVersion = is2d ? "2d" : "3d";

  const versionOptions = [
    { value: "3d", label: t("version3d") },
    { value: "2d", label: t("version2d") },
  ];

  return (
    <Dropdown
      value={currentVersion}
      options={versionOptions}
      onChange={(e) => setLocation(e.value === "3d" ? "/?force=3d" : "/2d")}
      ariaLabel={t("selectVersion")}
      className="site-controls-dropdown w-full"
      panelClassName="site-controls-dropdown-panel mode-toggle-dropdown-panel"
      pt={pt}
    />
  );
};

export default ModeToggle;
