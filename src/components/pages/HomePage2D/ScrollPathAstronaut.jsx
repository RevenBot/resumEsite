import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRootScrollProgress } from '../../../hooks/useRootScrollProgress';
import { useDevicePerformance } from '../../../hooks/useDevicePerformance';
import { SCROLL_PATH_D } from './scrollPath';

const ASTRONAUT_SIZE = 48;

function getReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function ScrollPathAstronaut() {
  const { progress } = useRootScrollProgress();
  const { tier } = useDevicePerformance();
  const pathRef = useRef(null);
  const imageRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(() => getReducedMotion());

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = () => setReducedMotion(mql.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);

  useLayoutEffect(() => {
    const path = pathRef.current;
    const image = imageRef.current;
    if (!path || !image) return;

    let x;
    let y;
    let angle = 0;

    if (reducedMotion || tier === 'minimal') {
      const total = path.getTotalLength();
      const p = path.getPointAtLength(total / 2);
      x = p.x - ASTRONAUT_SIZE / 2;
      y = p.y - ASTRONAUT_SIZE / 2;
    } else {
      const total = path.getTotalLength();
      const len = total * progress;
      const p1 = path.getPointAtLength(len);
      const p2 = path.getPointAtLength(Math.min(len + 1, total));
      angle = (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI;
      x = p1.x - ASTRONAUT_SIZE / 2;
      y = p1.y - ASTRONAUT_SIZE / 2;
    }

    image.style.transform = `translate(${x}px, ${y}px) rotate(${angle}deg)`;
  }, [progress, reducedMotion, tier]);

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
          ref={imageRef}
          href="/img/homepage/astronaut.svg"
          width={ASTRONAUT_SIZE}
          height={ASTRONAUT_SIZE}
          style={{
            transformOrigin: 'center',
            willChange: reducedMotion || tier === 'minimal' ? 'auto' : 'transform',
          }}
        />
      </svg>
    </div>
  );
}

export default ScrollPathAstronaut;
