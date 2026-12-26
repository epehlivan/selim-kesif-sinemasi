import { useEffect, useState, type CSSProperties } from 'react';
import { CARTOONS, posterSrc, startYear, type Cartoon } from '../data/catalog';

const COLLAGE = [
  'ejderhani-nasil-egitirsin', 'kratt-kardesler', 'kung-fu-panda', 'hilda',
  'sihirli-okul-otobusu', 'avatar-son-hava-bukucu', 'vahsi-robot', 'moana',
  'carmen-sandiego', 'ters-yuz', 'zootropolis-hayvanlar-sehri', 'coco',
  'bilim-insani-ada-ari', 'yukari-bak', 'kayip-balik-nemo', 'gokteki-kale',
].filter((slug) => CARTOONS.some((c) => c.slug === slug));

export function VitrinCollage() {
  const query = '(min-width: 820px) and (prefers-reduced-motion: no-preference)';
  const [enabled, setEnabled] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setEnabled(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [query]);
  if (!enabled) return null;
  return (
    <div className="vitrin-collage" aria-hidden="true">
      {[0, 1].map((side) => (
        <div className="vitrin-wing" key={side}>
          {COLLAGE.map((slug, i) => i % 2 === side && (
            <img
              key={slug}
              src={posterSrc(slug)}
              alt=""
              width={142}
              height={213}
              decoding="async"
              fetchPriority="low"
              style={{ '--phase': `-${Math.floor(i / 2) * 4 + 1.5 + (i % 2) * 1.7}s` } as CSSProperties}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function VitrinHero({ onBrowse }: { onBrowse: () => void }) {
  return (
    <section className="vitrin-hero" id="top" aria-labelledby="vitrin-title">
      <img className="vitrin-hero-art" src={`${import.meta.env.BASE_URL}vitrin-hero.webp`} alt="" width={1100} height={720} fetchPriority="high" />
      <div className="vitrin-embers" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <b
            key={i}
            style={{
              left: `${38 + ((i * 37) % 60)}%`,
              top: `${15 + ((i * 23) % 70)}%`,
              '--d': `${4 + (i % 5) * 0.8}s`,
              '--t': `-${(i * 0.73) % 5}s`,
            } as CSSProperties}
          />
        ))}
      </div>
      <div className="vitrin-hero-copy">
        <p className="vitrin-tag">Çizgi film &amp; animasyon</p>
        <h1 id="vitrin-title">Bir bölüm<br />daha<span>.</span></h1>
        <button className="btn vitrin-browse" onClick={onBrowse}>
          Keşfet <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );
}

export function VitrinCard({ c, inList, watched, onToggleList, onOpen }: {
  c: Cartoon;
  inList: boolean;
  watched: boolean;
  onToggleList: (slug: string) => void;
  onOpen: (c: Cartoon) => void;
}) {
  return (
    <article className={`vitrin-card ${watched ? 'is-watched' : ''}`} data-slug={c.slug}>
      <button className="vitrin-cover" onClick={() => onOpen(c)} aria-label={`${c.baslik_tr} detaylarını aç`}>
        <img src={posterSrc(c.slug)} alt={`${c.baslik_tr} kapak resmi`} loading="lazy" width={500} height={713} />
        {watched && <span className="vitrin-watched">İzlendi ✓</span>}
      </button>
      <button
        className={`vitrin-save ${inList ? 'yes' : ''}`}
        aria-pressed={inList}
        aria-label={`${c.baslik_tr}: ${inList ? 'İzleme listemden çıkar' : 'İzleme listeme ekle'}`}
        title={inList ? 'İzleme listemden çıkar' : 'İzleme listeme ekle'}
        onClick={() => onToggleList(c.slug)}
      >
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d="M6 3h12v18l-6-4.2L6 21z" fill={inList ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      </button>
      <h3 className="vitrin-card-title">
        <button onClick={() => onOpen(c)}>{c.baslik_tr}</button>
      </h3>
      <p className="vitrin-card-meta">
        {c.tur} · {startYear(c)} · IMDb {c.imdbRating.toFixed(1)} · {c.age === 'Doğrulanamadı' ? 'Yaş ?' : c.age}
      </p>
    </article>
  );
}
