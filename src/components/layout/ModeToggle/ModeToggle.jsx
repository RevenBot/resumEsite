import { useLocation, useSearch } from "wouter";
import { useTranslation } from "react-i18next";
import { Dropdown } from "primereact/dropdown";
import { get2dVariant } from "../../pages/HomePage2D/variantUtils";
import "./ModeToggle.css";

const ModeToggle = () => {
  const [location, setLocation] = useLocation();
  const search = useSearch();
  const { t } = useTranslation("pages");

  const is2d = location === "/2d";
  const currentVersion = is2d ? "2d" : "3d";

  const versionOptions = [
    { value: "3d", label: t("version3d") },
    { value: "2d", label: t("version2d") },
  ];

  const versionDropdown = (
    <Dropdown
      value={currentVersion}
      options={versionOptions}
      onChange={(e) => {
        if (e.value === "3d") {
          setLocation("/?force=3d");
        } else {
          setLocation("/2d");
        }
      }}
      ariaLabel={t("selectVersion")}
      panelClassName="mode-toggle-dropdown-panel"
    />
  );

  const variantDropdown =
    import.meta.env.DEV && is2d ? (
      <Dropdown
        value={get2dVariant(search)}
        options={[
          { value: "actual", label: t("2dVariantActual") },
          { value: "library", label: t("2dVariantLibrary") },
        ]}
        onChange={(e) => {
          setLocation("/2d?variant=" + e.value);
        }}
        ariaLabel={t("select2dVariant")}
        panelClassName="mode-toggle-dropdown-panel"
      />
    ) : null;

  return (
    <div className="mode-toggle">
      {versionDropdown}
      {variantDropdown}
    </div>
  );
};

export default ModeToggle;
