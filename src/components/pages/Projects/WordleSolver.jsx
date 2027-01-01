import Figures from "../../three/ShowRoom/Figures";
import { Physics, RigidBody } from "@react-three/rapier";
import Player from "../../three/ShowRoom/Player";
import SceneCanvas from "../shared/SceneCanvas";
import PlanePhysics from "../../three/ShowRoom/PlanePhysics";
import file from "../../../assets/textures/trantor-compact.exr?url";
import { Environment } from "@react-three/drei";
import Mobile from "../shared/Mobile";
import Helper from "../shared/Helper";
import CosmicObjectPhysics from "../../layout/Navigation/CosmicObjectPhysics/CosmicObjectPhysics.jsx"

const WordleSolver = () => {
  const images = [
    {
      position: [7, 0, -2],
      rotation: [0, (11 * Math.PI) / 6, 0],
      url: "/img/projects/wordle-solver/main.webp",
    },
    {
      position: [-7, 0, -2],
      rotation: [0, -(11 * Math.PI) / 6, 0],
      url: "/img/projects/wordle-solver/solver.webp",
    },
    {
      position: [0, 0, -8],
      rotation: [0, 0, 0],
      url: "/img/projects/wordle-solver/results.webp",
    },
  ];

  return (
    <>
      <Mobile />
      <SceneCanvas>
        <ambientLight color={"#fff"} intensity="1" />
        <Physics>
          <RigidBody type="fixed" colliders="trimesh">
            <PlanePhysics />
          </RigidBody>
          <Figures images={images} />
          <Player />
          <CosmicObjectPhysics
            position={[0, 2, 100]}
            label="Home"
            url="/"
            glowColor="#2527a0"
          />
          <CosmicObjectPhysics
            position={[-100, 2, 0]}
            label="Skills"
            url="/page/skills"
            glowColor="#b63131"
          />
          <CosmicObjectPhysics
            position={[100, 2, 0]}
            label="About Me"
            url="/page/about-me"
            glowColor="#01c3f3"
          />
        </Physics>
        <Environment files={file} background />
        <Helper/>
      </SceneCanvas>
    </>
  );
};

export default WordleSolver;
