import { useEffect, useRef, useState } from 'react';
import { useRootScrollProgress } from '../../../hooks/useRootScrollProgress';
import { SCROLL_PATH_D } from './scrollPath';

const ASTRONAUT_SIZE = 48;

export function ScrollPathAstronaut() {
  const { progress } = useRootScrollProgress();
  const pathRef = useRef(null);
  const [transform, setTransform] = useState('translate(0px, 0px) rotate(0deg)');

  useEffect(() => {
    const path = pathRef.current;
    if (!path) return;

    const total = path.getTotalLength();
    const len = total * progress;
    const p1 = path.getPointAtLength(len);
    const p2 = path.getPointAtLength(Math.min(len + 1, total));
    const angle = (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI;

    setTransform(
      `translate(${p1.x - ASTRONAUT_SIZE / 2}px, ${p1.y - ASTRONAUT_SIZE / 2}px) rotate(${angle}deg)`
    );
  }, [progress]);

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    >
      <svg width="100%" height="100%" viewBox="0 0 400 3300" preserveAspectRatio="xMidYMid slice">
        <path
          ref={pathRef}
          d={SCROLL_PATH_D}
          fill="none"
          stroke="#94a3b8"
          strokeWidth="2"
          strokeOpacity="0.35"
        />
        <image
          href="/img/homepage/astronaut-proto.svg"
          width={ASTRONAUT_SIZE}
          height={ASTRONAUT_SIZE}
          style={{
            transform,
            transformOrigin: 'center',
            willChange: 'transform',
          }}
        />
      </svg>
    </div>
  );
}

export default ScrollPathAstronaut;
