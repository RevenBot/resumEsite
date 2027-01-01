import { Joystick, VirtualButton } from "ecctrl/input";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

const touchQuery = "(any-pointer: coarse)";
// Leave space for the site footer, even on short landscape viewports.
const bottom = "calc(4.5rem + env(safe-area-inset-bottom))";
const joystickWrapperStyle = {
  bottom,
  left: "calc(0.75rem + env(safe-area-inset-left))",
  width: 140,
  height: 140,
};
const buttonWrapperStyle = {
  bottom,
  right: "calc(0.75rem + env(safe-area-inset-right))",
};
const buttonCapStyle = { color: "#151515" };

const Mobile = () => {
  const { t } = useTranslation("pages");
  const [hasTouch, setHasTouch] = useState(() => window.matchMedia(touchQuery).matches);

  useEffect(() => {
    const query = window.matchMedia(touchQuery);
    const update = () => setHasTouch(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  if (!hasTouch) return null;

  return (
    <>
      <Joystick joystickWrapperStyle={joystickWrapperStyle} joystickMaxRadius={35} />
      <VirtualButton id="jump" label={t("sceneJump")} buttonWrapperStyle={buttonWrapperStyle} buttonCapStyle={buttonCapStyle} />
    </>
  );
};

export default Mobile;
