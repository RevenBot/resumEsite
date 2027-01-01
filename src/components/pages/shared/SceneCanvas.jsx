import { Canvas } from "@react-three/fiber";

export default function SceneCanvas({ children }) {
  const touch = window.matchMedia("(any-pointer: coarse)").matches;

  return (
    <Canvas
      dpr={touch ? 1 : [1, 2]}
      onPointerDown={(event) => {
        if (event.pointerType === "mouse") event.target.requestPointerLock?.();
      }}
    >
      {children}
    </Canvas>
  );
}
