import { Suspense } from "react";
import { useRoute } from "wouter";
import Footer from "../Footer/Footer";
import SiteControls from "../SiteControls/SiteControls";
import Terminal from "../Terminal/Terminal";

function Overlay() {
  const [is2d] = useRoute("/2d");

  return (
    <>
      <div className={`site-controls relative z-2 pointer-events-none${is2d ? "" : " max-h-0"}`}>
        <div className="flex flex-column align-items-end md:flex-row-reverse md:align-items-start md:justify-content-between gap-2 p-2 md:p-3">
          <SiteControls />
          <Terminal />
        </div>
      </div>
      <Suspense fallback="loading">
        <Footer />
      </Suspense>
    </>
  );
}

export default Overlay;
