import { useEffect, useState } from 'react';

export function useRootScrollProgress(contentRef) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const root = document.getElementById('root');
    if (!root) return;

    let rafId = null;
    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        const max = root.scrollHeight - root.clientHeight;
        setProgress(max > 0 ? Math.min(1, Math.max(0, root.scrollTop / max)) : 0);
        rafId = null;
      });
    };

    const observer = new ResizeObserver(scheduleUpdate);
    observer.observe(root);
    if (contentRef?.current) observer.observe(contentRef.current);
    root.addEventListener('scroll', scheduleUpdate, { passive: true });
    scheduleUpdate();
    return () => {
      observer.disconnect();
      root.removeEventListener('scroll', scheduleUpdate);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [contentRef]);

  return { progress };
}
