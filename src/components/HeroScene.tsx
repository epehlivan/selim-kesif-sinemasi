import { useEffect, useRef } from 'react';

/** Katmanlı SVG manzara: yıldızlar, ateş böcekleri, dağ siluetleri. Fare ve kaydırmaya hafif paralaks ile tepki verir. */
export function HeroScene() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    let raf = 0;
    let mx = 0;
    let my = 0;
    const apply = () => {
      raf = 0;
      const sy = Math.min(window.scrollY, window.innerHeight);
      el.style.setProperty('--mx', mx.toFixed(3));
      el.style.setProperty('--my', my.toFixed(3));
      el.style.setProperty('--sy', (sy / window.innerHeight).toFixed(3));
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const onMove = (e: PointerEvent) => {
      mx = (e.clientX / window.innerWidth - 0.5) * 2;
      my = (e.clientY / window.innerHeight - 0.5) * 2;
      schedule();
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', schedule, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const stars = Array.from({ length: 70 }, (_, i) => {
    const x = (i * 137.5) % 100;
    const y = ((i * 61.8) % 62) + 2;
    const r = 0.6 + ((i * 7) % 10) / 9;
    return <circle key={i} cx={x * 14.4} cy={y * 9} r={r} className="star" style={{ animationDelay: `${(i % 9) * 0.45}s` }} />;
  });

  const flies = Array.from({ length: 22 }, (_, i) => ({
    left: `${(i * 43.7) % 100}%`,
    top: `${38 + ((i * 29.3) % 55)}%`,
    delay: `${-((i * 1.7) % 12)}s`,
    dur: `${7 + (i % 6)}s`,
    size: 3 + (i % 4),
  }));

  return (
    <div className="hero-scene" ref={ref} aria-hidden="true">
      <div className="hero-sky" />
      <svg className="hero-layer layer-stars" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        {stars}
        <g className="moon">
          <circle cx="1130" cy="190" r="78" fill="#ffe9b0" opacity="0.16" />
          <circle cx="1130" cy="190" r="52" fill="#ffe3a1" />
          <circle cx="1110" cy="176" r="10" fill="#f3cf83" opacity="0.6" />
          <circle cx="1148" cy="206" r="7" fill="#f3cf83" opacity="0.6" />
        </g>
      </svg>
      <svg className="hero-layer layer-far" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice">
        <path d="M0 560 L120 470 L210 520 L330 400 L450 500 L560 430 L700 520 L820 380 L960 500 L1080 440 L1210 520 L1330 450 L1440 520 L1440 900 L0 900Z" fill="#123f4f" />
      </svg>
      <svg className="hero-layer layer-mid" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice">
        <path d="M0 640 L150 560 L260 610 L400 500 L520 600 L650 540 L790 630 L930 520 L1060 610 L1200 540 L1320 620 L1440 560 L1440 900 L0 900Z" fill="#0d4a40" />
        {/* uzaktaki küçük ejderha silueti */}
        <g className="dragon" transform="translate(0 0)">
          <path d="M690 300 q18 -14 34 -4 q10 -20 26 -10 q-8 10 -4 18 q16 -2 22 8 q-18 4 -28 0 q-6 12 -20 12 q-14 2 -22 -8 q-10 4 -18 -2 q8 -6 10 -14z" fill="#06231f" opacity="0.85" />
        </g>
      </svg>
      <svg className="hero-layer layer-near" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice">
        <path d="M0 760 C 220 690, 380 770, 600 720 S 1000 680, 1440 740 L1440 900 L0 900Z" fill="#07302a" />
        {/* çam ağaçları */}
        {[40, 110, 170, 1260, 1320, 1390].map((x, i) => {
          const h = 110 + (i % 3) * 40;
          const base = 790;
          return (
            <path
              key={x}
              d={`M${x} ${base - h} L${x - 34} ${base - h * 0.45} L${x - 18} ${base - h * 0.5} L${x - 46} ${base} L${x + 46} ${base} L${x + 18} ${base - h * 0.5} L${x + 34} ${base - h * 0.45} Z`}
              fill="#041f1b"
            />
          );
        })}
        <path d="M0 840 C 300 800, 520 860, 760 830 S 1180 800, 1440 840 L1440 900 L0 900Z" fill="#041d19" />
      </svg>
      <div className="fireflies">
        {flies.map((f, i) => (
          <span
            key={i}
            className="firefly"
            style={{ left: f.left, top: f.top, width: f.size, height: f.size, animationDelay: f.delay, animationDuration: f.dur }}
          />
        ))}
      </div>
      <div className="hero-vignette" />
    </div>
  );
}
