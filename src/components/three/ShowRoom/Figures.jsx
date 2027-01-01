import { useMemo } from "react";
import Figure from "./Figure";
import { BoxGeometry } from "three";

const Figures = ({ images }) => {
  const boxGeometry = useMemo(() => new BoxGeometry(), []);

  return (
    <group>
      {images.map((props) => (
        <Figure key={props.url} boxGeometry={boxGeometry} {...props} />
      ))}
    </group>
  );
};

export default Figures;
