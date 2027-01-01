import { createRef, useState } from "react";
import { Environment } from "@react-three/drei";
import file from "../../../assets/textures/nebula.hdr";
import { Canvas } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import PlanePhysics from "../../three/ShowRoom/PlanePhysics";
import Player from "../../three/ShowRoom/Player";
import NodePhysical from "./NodePhysics";
import { NodesPhysics } from "./NodesPhysics";
import Mobile from "../shared/Mobile";
import Helper from "../shared/Helper";
import CosmicObjectPhysics from "../../layout/Navigation/CosmicObjectPhysics/CosmicObjectPhysics.jsx"

function Skills() {
  const [
    [
      frontend,
      html,
      css,
      javascript,
      react,
      blazor,
      backend,
      csharp,
      python,
      dotnet,
      django,
      graphql,
      restApi,
      mysql,
      postgresql,
      typescript,
      vue,
      java,
      spring,
      docker,
      gitlab,
      git,
      bash,
    ],
  ] = useState(() => Array.from({ length: 23 }, createRef));

  return (
    <>
      <Mobile />
      <Canvas onPointerDown={(e) => {
        if (e.pointerType === "mouse") e.target.requestPointerLock?.();
      }}>
        <ambientLight color={"#fff"} intensity="1" />
        <Physics>
          <PlanePhysics />
          <Player />
          <NodesPhysics>
            <NodePhysical
              ref={frontend}
              name="frontend"
              color="#204090"
              position={[-2, 1, -20]}
              scale={1.6}
              connectedTo={[backend]}
            />
            <NodePhysical
              ref={html}
              name="    html"
              color="#fcba03"
              position={[-12, 1, -12]}
              scale={1.6}
              connectedTo={[frontend, react, blazor]}
            />
            <NodePhysical
              ref={css}
              name="    css"
              color="#001aff"
              position={[-12, 1, -6]}
              scale={1.6}
              connectedTo={[frontend, react, blazor]}
            />
            <NodePhysical
              ref={javascript}
              name="javascript"
              color="#204090"
              position={[-12, 1, -2]}
              scale={1.6}
              connectedTo={[frontend, react, blazor]}
            />
            <NodePhysical
              ref={react}
              name="   react"
              color="#00bbff"
              position={[-6, 1, -12]}
              scale={1.6}
              connectedTo={[frontend, graphql]}
            />
            <NodePhysical
              ref={blazor}
              name="blazor"
              color="#000dff"
              position={[-6, 1, -6]}
              scale={1.6}
              connectedTo={[frontend, restApi]}
            />
            <NodePhysical
              ref={typescript}
              name="TypeScript"
              color="#3178c6"
              position={[-12, 1, -17]}
              scale={1.6}
              connectedTo={[react, vue]}
            />
            <NodePhysical
              ref={vue}
              name="Vue.js"
              color="#42b883"
              position={[-8, 1, -21]}
              scale={1.6}
              connectedTo={[frontend, restApi]}
            />

            <NodePhysical
              ref={backend}
              name="backend"
              color="#ff0000"
              position={[2, 1, -20]}
              scale={1.6}
              connectedTo={[csharp, python, dotnet]}
            />
            <NodePhysical
              ref={java}
              name="Java"
              color="#f89820"
              position={[12, 1, -18]}
              scale={1.6}
              connectedTo={[spring]}
            />
            <NodePhysical
              ref={spring}
              name="Spring Boot"
              color="#6db33f"
              position={[7, 1, -21]}
              scale={1.6}
              connectedTo={[backend, restApi]}
            />
            <NodePhysical
              ref={csharp}
              name="      c#"
              color="#00ff1a"
              position={[12, 1, -12]}
              scale={1.6}
              connectedTo={[]}
            />
            <NodePhysical
              ref={python}
              name="python"
              color="#eeff00"
              position={[12, 1, -6]}
              scale={1.6}
              connectedTo={[]}
            />
            <NodePhysical
              ref={dotnet}
              name="dotnet"
              color="#204090"
              position={[6, 1, -12]}
              scale={1.6}
              connectedTo={[csharp, mysql, postgresql]}
            />
            <NodePhysical
              ref={django}
              name="django"
              color="#204090"
              position={[6, 1, -6]}
              scale={1.6}
              connectedTo={[python, mysql, postgresql]}
            />
            <NodePhysical
              ref={graphql}
              name="graphql"
              color="#ff00ee"
              position={[0, 1, -10]}
              scale={1.6}
              connectedTo={[dotnet, django]}
            />
            <NodePhysical
              ref={restApi}
              name="restApi"
              color="#204090"
              position={[0, 1, -7]}
              scale={1.6}
              connectedTo={[dotnet, django]}
            />
            <NodePhysical
              ref={postgresql}
              name="PostgreSQL"
              color="#00b3ff"
              position={[7, 1, -2]}
              scale={1.6}
              connectedTo={[]}
            />
            <NodePhysical
              ref={mysql}
              name="MySQL"
              color="#ffa200"
              position={[10, 1, -2]}
              scale={1.6}
              connectedTo={[]}
            />
            <NodePhysical
              ref={docker}
              name="Docker"
              color="#2496ed"
              position={[-6, 1, -26]}
              scale={1.6}
              connectedTo={[backend]}
            />
            <NodePhysical
              ref={gitlab}
              name="GitLab CI/CD"
              color="#fc6d26"
              position={[0, 1, -30]}
              scale={1.6}
              connectedTo={[docker, git, bash]}
            />
            <NodePhysical
              ref={git}
              name="Git"
              color="#f05032"
              position={[6, 1, -26]}
              scale={1.6}
            />
            <NodePhysical
              ref={bash}
              name="Bash"
              color="#4eaa25"
              position={[0, 1, -36]}
              scale={1.6}
            />
          </NodesPhysics>
          <CosmicObjectPhysics
            position={[0, 2, 100]}
            label="Home"
            url="/"
            glowColor="#2527a0"
          />
          <CosmicObjectPhysics
            position={[-100, 2, 0]}
            label="Contacts"
            url="/page/contacts"
            glowColor="#29b347"
          />
          <CosmicObjectPhysics
            position={[100, 2, 0]}
            label="About Me"
            url="/page/about-me"
            glowColor="#01c3f3"
          />
        </Physics>
        <Environment files={file} background />
        <Helper />
      </Canvas>
    </>
  );
}

export default Skills;
