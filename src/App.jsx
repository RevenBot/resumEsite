import { Route, Switch, useLocation } from "wouter";
import Overlay from "./components/layout/Overlay/Overlay";
import Background from "./components/pages/OldBackground/Background";
import Test from "./components/pages/Test/Test";
import HomePage from "./components/pages/HomePage";
import HomePage2D from "./components/pages/HomePage2D";
import ModeToggle from "./components/layout/ModeToggle/ModeToggle";
import pages from "./components/pages/index";
import { useMemo, useEffect } from "react";
import { useDevicePerformance } from "./hooks/useDevicePerformance";

const HomePageRoute = () => {
  const { tier } = useDevicePerformance();
  const [, setLocation] = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if ((tier === "minimal" || tier === "low") && params.get("force") !== "3d") {
      const variant = params.get("variant");
      const target = variant === "actual" || variant === "library"
        ? `/2d?variant=${variant}`
        : "/2d";
      setLocation(target);
    }
  }, [tier, setLocation]);

  if (tier === "detecting") {
    return null;
  }

  const params = new URLSearchParams(window.location.search);
  if (params.get("force") === "3d") {
    return <HomePage />;
  }

  if (tier === "minimal" || tier === "low") {
    return null;
  }

  return <HomePage />;
};

export const App = () => {
  const pagesroutes = useMemo(() => pages, []);

  return (
    <>
      <Overlay />
      <ModeToggle />
      <Switch>
        <Route path="/">
          <HomePageRoute />
        </Route>
        <Route path="/2d" component={HomePage2D} />

        {pagesroutes.map((item) => (
          <Route
            key={item.id}
            path={`/page/${item.relativeUrl}`}
            component={item.component}
          />
        ))}

        <Route path="/test/">
          <Test />
        </Route>
        <Route path="/test/:id">
          <Test />
        </Route>
        <Route path="/old/">
          <Background />
        </Route>

        <Route>404: No such page!</Route>
      </Switch>
    </>
  );
};

export default App;
