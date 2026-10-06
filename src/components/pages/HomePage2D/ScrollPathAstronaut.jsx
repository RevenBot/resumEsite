import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRootScrollProgress } from '../../../hooks/useRootScrollProgress';
import { useDevicePerformance } from '../../../hooks/useDevicePerformance';
import { SCROLL_PATH_D } from './scrollPath';

const ASTRONAUT_SIZE = 48;
const PATH_WIDTH = 400;
const PATH_HEIGHT = 3300;

function getReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function ScrollPathAstronaut() {
  const { progress } = useRootScrollProgress();
  const { tier } = useDevicePerformance();
  const pathRef = useRef(null);
  const imgRef = useRef(null);
  const wrapperRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(() => getReducedMotion());
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = () => setReducedMotion(mql.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);

  // Measure the outer wrapper and update on resize
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setContainerSize({ width, height });
      }
    });

    // Read initial size
    const { width, height } = el.getBoundingClientRect();
    setContainerSize({ width, height });

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const path = pathRef.current;
    const img = imgRef.current;
    if (!path || !img) return;
    if (containerSize.width === 0 || containerSize.height === 0) return;

    const { width, height } = containerSize;

    // Scale factors to convert path coordinates to screen pixels
    const scaleX = width / PATH_WIDTH;
    const scaleY = height / PATH_HEIGHT;

    let angle = 0;

    if (reducedMotion || tier === 'minimal') {
      const total = path.getTotalLength();
      const p = path.getPointAtLength(total / 2);
      // Pin to path midpoint, centered at 48x48
      const left = p.x * scaleX - ASTRONAUT_SIZE / 2;
      const top = p.y * scaleY - ASTRONAUT_SIZE / 2;
      img.style.left = `${left}px`;
      img.style.top = `${top}px`;
      img.style.transform = 'none';
    } else {
      const total = path.getTotalLength();
      const len = total * progress;
      const p1 = path.getPointAtLength(len);
      const p2 = path.getPointAtLength(Math.min(len + 1, total));
      angle = (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI;
      const left = p1.x * scaleX - ASTRONAUT_SIZE / 2;
      const top = p1.y * scaleY - ASTRONAUT_SIZE / 2;
      img.style.left = `${left}px`;
      img.style.top = `${top}px`;
      img.style.transform = `rotate(${angle}deg)`;
    }
  }, [progress, reducedMotion, tier, containerSize]);

  const { width, height } = containerSize;
  const ready = width > 0 && height > 0;

  return (
    <div
      ref={wrapperRef}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 1,
      }}
    >
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
      >
        {ready && (
          <g transform={`scale(${width / PATH_WIDTH}, ${height / PATH_HEIGHT})`}>
            <path
              ref={pathRef}
              d={SCROLL_PATH_D}
              fill="none"
              stroke="#94a3b8"
              strokeWidth="2"
              strokeOpacity="0.35"
            />
          </g>
        )}
      </svg>
      {ready && (
        <img
          ref={imgRef}
          src="/img/homepage/astronaut.svg"
          alt=""
          style={{
            position: 'absolute',
            width: ASTRONAUT_SIZE,
            height: ASTRONAUT_SIZE,
            pointerEvents: 'none',
            transformOrigin: 'center',
            willChange: reducedMotion || tier === 'minimal' ? 'auto' : 'transform',
          }}
        />
      )}
    </div>
  );
}

export default ScrollPathAstronaut;
