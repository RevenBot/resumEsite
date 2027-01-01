import { Route, Switch, useLocation } from "wouter";
import Overlay from "./components/layout/Overlay/Overlay";
import HomePage2D from "./components/pages/HomePage2D";
import { get2dVariant } from "./components/pages/HomePage2D/variantUtils";
import pages from "./components/pages/index";
import { lazy, StrictMode, Suspense, useEffect } from "react";
import { useDevicePerformance } from "./hooks/useDevicePerformance";

const Background = lazy(() => import("./components/pages/OldBackground/Background"));
const Test = lazy(() => import("./components/pages/Test/Test"));
const HomePage = lazy(() => import("./components/pages/HomePage"));

const HomePageRoute = () => {
  const { tier } = useDevicePerformance();
  const [, setLocation] = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if ((tier === "minimal" || tier === "low") && params.get("force") !== "3d") {
      const variant = get2dVariant(params);
      setLocation(variant ? `/2d?variant=${variant}` : "/2d");
    }
  }, [tier, setLocation]);

  if (tier === "detecting") {
    return null;
  }

  const params = new URLSearchParams(window.location.search);
  if (params.get("force") !== "3d" && (tier === "minimal" || tier === "low")) {
    return null;
  }

  return <HomePage tier={tier} />;
};

export const App = () => {
  return (
    <>
      <Overlay />
      <Suspense fallback={null}>
        <Switch>
          <Route path="/" component={HomePageRoute} />
          {/* Keep Strict Mode effect replay away from Fiber's WebGL canvas teardown. */}
          <Route path="/2d">
            <StrictMode>
              <HomePage2D />
            </StrictMode>
          </Route>

          {pages.map((item) => (
            <Route
              key={item.id}
              path={`/page/${item.relativeUrl}`}
              component={item.component}
            />
          ))}

          <Route path="/test/" component={Test} />
          <Route path="/test/:id" component={Test} />
          <Route path="/old/" component={Background} />
          <Route>404: No such page!</Route>
        </Switch>
      </Suspense>
    </>
  );
};

export default App;
