import { Image, useTexture } from "@react-three/drei";
import { CuboidCollider, RigidBody } from "@react-three/rapier";

const maxFrameWidth = 15;
const maxFrameHeight = 6;
const border = 0.15;
const depth = 1;
const frameY = 3;
const frameColor = "#151515";

function Figure({ url, boxGeometry, ...props }) {
  const texture = useTexture(url);
  const { width, height } = texture.image;
  const fit = Math.min((maxFrameWidth - 2 * border) / width, (maxFrameHeight - 2 * border) / height);
  const imageWidth = width * fit;
  const imageHeight = height * fit;
  const frameWidth = imageWidth + 2 * border;
  const frameHeight = imageHeight + 2 * border;

  return (
    <group {...props}>
      <RigidBody {...props} type="fixed" colliders={false}>
        <CuboidCollider args={[frameWidth / 2, frameHeight / 2, depth / 2]} position={[0, frameY, 0]} />
        <mesh
          scale={[frameWidth, frameHeight, depth]}
          position={[0, frameY, 0]}
          geometry={boxGeometry}
        >
          <meshStandardMaterial color={frameColor} metalness={0.5} roughness={0.5} envMapIntensity={2} />
        </mesh>
        {/* Keep the preview outside the frame mesh's non-uniform scale. */}
        <Image
          raycast={() => null}
          position={[0, frameY, depth / 2 + 0.01]}
          scale={[imageWidth, imageHeight]}
          texture={texture}
        />
      </RigidBody>
    </group>
  );
}

export default Figure;
