import { useEffect, useState } from 'react';

export function useRootScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const root = document.getElementById('root');
    if (!root) return;

    let rafId = null;
    const handleScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        const max = root.scrollHeight - root.clientHeight;
        setProgress(max > 0 ? root.scrollTop / max : 0);
        rafId = null;
      });
    };

    root.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => {
      root.removeEventListener('scroll', handleScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return { progress };
}
