/* Preview-only study footer. The effect is the compact port of the existing Aceternity UI widget. */
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Hero } from './fieldnote-wispr-effect';

function StudyFlow() {
  const canvas = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [inView, setInView] = useState(false);
  const [tabHidden, setTabHidden] = useState(document.hidden);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(media.matches);
    const visibility = () => setTabHidden(document.hidden);
    media.addEventListener('change', change);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      media.removeEventListener('change', change);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);
  useEffect(() => {
    if (!canvas.current) return;
    const observer = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)));
    observer.observe(canvas.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const svg = canvas.current?.querySelector('svg');
    if (!svg) return;
    if (paused || !inView || tabHidden || reduced) svg.pauseAnimations?.();
    else svg.unpauseAnimations?.();
  }, [paused, inView, tabHidden, reduced]);
  return (
    <>
      <div className="fn-wispr-heading">
        <div>
          <p>STUDY MOTION</p>
          <h2 id="fn-wispr-title">Wispr Flow</h2>
        </div>
        {!reduced && <button type="button" onClick={() => setPaused(p => !p)}>
          {paused ? 'Resume motion' : 'Pause motion'}
        </button>}
      </div>
      <div ref={canvas} className="fn-wispr-canvas">
        <Hero compact speed={29} fontSize={22} textOpacity={1} textColor="#ffc4a9" strokeColor="#98675c" paused={reduced} />
      </div>
      <p className="fn-wispr-cue">Capture a question. Trace the idea. Test yourself. Return tomorrow.</p>
    </>
  );
}

const host = document.getElementById('fn-wispr-footer');
if (host) createRoot(host).render(<StudyFlow />);
