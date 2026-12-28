import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_PLATFORMS,
  CARTOONS,
  CATEGORIES,
  ageNumber,
  categoryInfo,
  categoryKeyOf,
  hasTurkishAudio,
  isYoutubeUrl,
  isPlatformUnverified,
  platformName,
  posterSrc,
  seriesOthers,
  startYear,
  verifiedUrl,
  type Cartoon,
  type DubStatus,
  type CategoryKey,
} from './data/catalog';
import { watchlistStorage, type Theme } from './services/watchlistStorage';
import { HeroScene } from './components/HeroScene';
import { VitrinCard, VitrinCollage, VitrinHero } from './components/Vitrin';

type TypeFilter = 'Tümü' | 'Dizi' | 'Film';
type ListFilter = 'hepsi' | 'liste' | 'izlendi';
type SortKey = 'onerilen' | 'imdb' | 'yil' | 'yas';
type LangFilter = 'hepsi' | 'tr-ses' | 'tr-altyazi';
type AgeFilter = 'hepsi' | '6-8' | '9-12' | '13';

const AGE_OPTIONS: { key: AgeFilter; label: string; hint: string }[] = [
  { key: 'hepsi', label: 'Tümü', hint: 'Tüm yaşlar' },
  { key: '6-8', label: '6–8', hint: '6–8 yaş için uygun yapımlar (önerilen yaş 8 ve altı)' },
  { key: '9-12', label: '9–12', hint: '9–12 yaş için uygun yapımlar (önerilen yaş 12 ve altı)' },
  { key: '13', label: '13', hint: '13 yaş için uygun yapımlar (önerilen yaş 13 ve altı)' },
];

/** Seçilen yaş grubundaki bir çocuğun izleyebileceği yapımlar: önerilen yaş, grubun üst sınırını aşmaz. */
function fitsAge(c: Cartoon, age: AgeFilter): boolean {
  if (age === 'hepsi') return true;
  const max = age === '6-8' ? 8 : age === '9-12' ? 12 : 13;
  return ageNumber(c) <= max;
}

const RESET_FILTERS: Filters = { q: '', cat: 'hepsi', type: 'Tümü', platform: '', lang: 'hepsi', age: 'hepsi', list: 'hepsi', sort: 'onerilen' };

const trLower = (s: string) => s.toLocaleLowerCase('tr-TR');

function normalize(s: string) {
  return trLower(s)
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}

/* ---------------- İkonlar ---------------- */
/* ---------------- Türkçe dil rozetleri ---------------- */
function dubBadge(s: DubStatus): { text: string; cls: string } {
  if (s === 'Var') return { text: 'TR Dublaj', cls: 'dub-yes' };
  if (s === 'Orijinal Türkçe') return { text: 'Orijinal Türkçe', cls: 'dub-yes' };
  if (s === 'Diyalogsuz') return { text: 'Diyalogsuz', cls: 'dub-na' };
  if (s === 'Yok') return { text: 'TR Dublaj Yok', cls: 'dub-no' };
  return { text: 'TR Dublaj ?', cls: 'dub-unknown' };
}

function LangBadges({ c }: { c: Cartoon }) {
  const d = dubBadge(c.turkceDublaj);
  return (
    <ul className="lang-badges" aria-label="Türkçe dil seçenekleri">
      <li className={`lang-badge ${d.cls}`} title={`Türkçe dublaj: ${c.turkceDublaj}`}>
        {d.cls === 'dub-yes' && <span aria-hidden="true">◉ </span>}
        {d.text}
      </li>
      {c.turkceAltyazi === 'Var' && (
        <li className="lang-badge sub-yes" title="Türkçe altyazı: Var">TR Altyazı</li>
      )}
    </ul>
  );
}

const Icon = {
  bookmark: (filled: boolean) => (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M6 3h12v18l-6-4.2L6 21z" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  ),
  check: (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M4 12.5l5 5L20 6.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  dice: (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="8" cy="8" r="1.6" fill="currentColor" />
      <circle cx="16" cy="8" r="1.6" fill="currentColor" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" />
      <circle cx="8" cy="16" r="1.6" fill="currentColor" />
      <circle cx="16" cy="16" r="1.6" fill="currentColor" />
    </svg>
  ),
  search: (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d="M16.5 16.5L21 21" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  ),
  close: (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  ),
  external: (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
};

/* ---------------- Navbar ---------------- */
function Navbar(props: {
  theme: Theme;
  onTheme: (t: Theme) => void;
  listCount: number;
  onOpenList: () => void;
  onRandom: () => void;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    const onScrollMenu = () => {
      onScroll();
      setMenu(false);
    };
    window.addEventListener('scroll', onScrollMenu, { passive: true });
    return () => window.removeEventListener('scroll', onScrollMenu);
  }, []);
  const sinematik = props.theme === 'sinematik';
  const go = (id: string) => {
    setMenu(false);
    scrollToId(id);
  };
  return (
    <header className={`nav ${scrolled || !sinematik ? 'nav-solid' : ''}`}>
      <div className="nav-inner">
        <a
          className="brand"
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 40 40" width="34" height="34">
              <circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" strokeWidth="2.5" />
              <path d="M20 6l4 11 11 3-11 4-4 11-4-11-11-4 11-3z" fill="currentColor" />
            </svg>
          </span>
          <span className="brand-text">
            Keşif <em>Sineması</em>
          </span>
        </a>
        <nav className={`nav-links ${menu ? 'open' : ''}`} aria-label="Ana menü">
          {sinematik && (
            <button onClick={() => go('yolculuk')}>Keşif Yolculuğu</button>
          )}
          <button onClick={() => go('katalog')}>Katalog</button>
          <button onClick={() => { setMenu(false); props.onOpenList(); }}>
            İzleme Listem <span className="count-badge">{props.listCount}</span>
          </button>
          <button onClick={() => go('ebeveyn')}>Ebeveyn Notu</button>
        </nav>
        <div className="nav-actions">
          <button className="btn btn-accent nav-random" onClick={props.onRandom}>
            {Icon.dice} <span>Bu Akşam Ne İzleyelim?</span>
          </button>
          <div className="theme-switch" role="group" aria-label="Tema seçimi">
            {([
              ['vitrin', 'Vitrin'],
              ['sinematik', 'Sinematik'],
              ['klasik', 'Klasik'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                className={props.theme === key ? 'active' : ''}
                aria-pressed={props.theme === key}
                aria-label={`${label} Tema`}
                title={`${label} Tema`}
                onClick={() => { setMenu(false); props.onTheme(key); }}
                data-testid={`theme-${key}`}
              >
                {label}
              </button>
            ))}
          </div>
          <button className="menu-btn" aria-label="Menü" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
            <span /><span /><span />
          </button>
        </div>
      </div>
    </header>
  );
}

/* ---------------- Hero ---------------- */
function Hero(props: { onRandom: () => void; counts: Record<CategoryKey, number> }) {
  const featured = ['kratt-kardesler', 'ejderhani-nasil-egitirsin', 'hilda'];
  return (
    <section className="hero" id="top">
      <HeroScene />
      <div className="hero-content">
        <p className="eyebrow hero-eyebrow">
          <span className="dot" /> Çocuklar ve aileler için özenle seçilmiş yapımlar
        </p>
        <h1 className="hero-title">
          <span className="hero-title-big">Keşif Sineması</span>
        </h1>
        <p className="hero-sub">
          Doğayı, bilimi, macerayı ve duyguları anlatan çizgi diziler ve filmler. Her biri bir kapak, bir hikâye ve öğrendiği bir şeyle.
        </p>
        <ul className="hero-stats">
          <li><strong>{CARTOONS.length}</strong> Seçkin Yapım</li>
          <li><strong>13</strong> Yaşa Kadar</li>
          <li><strong>Resmî</strong> İzleme Kaynakları</li>
        </ul>
        <div className="hero-cta">
          <button className="btn btn-accent btn-lg" onClick={() => scrollToId('yolculuk')}>
            Keşfe Başla <span aria-hidden="true">↓</span>
          </button>
          <button className="btn btn-ghost btn-lg" onClick={props.onRandom}>
            {Icon.dice} Bu Akşam Ne İzleyelim?
          </button>
        </div>
      </div>
      <div className="hero-posters" aria-hidden="true">
        {featured.map((slug, i) => (
          <img key={slug} src={posterSrc(slug)} alt="" className={`hero-poster hp-${i}`} width={500} height={713} />
        ))}
      </div>
      <div className="hero-worlds" aria-hidden="true">
        {CATEGORIES.map((c) => (
          <span key={c.key} className={`world-chip cat-${c.key}`}>
            {c.name} <b>{props.counts[c.key]}</b>
          </span>
        ))}
      </div>
      <div className="scroll-hint" aria-hidden="true">
        <span />
      </div>
    </section>
  );
}

/* ---------------- Keşif Yolculuğu ---------------- */
function Journey(props: { onPickCategory: (k: CategoryKey) => void; onOpen: (c: Cartoon) => void }) {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const calc = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
      setProgress(p);
      setActive(Math.min(CATEGORIES.length - 1, Math.floor(p * CATEGORIES.length)));
      setInView(rect.top <= 0 && rect.bottom >= window.innerHeight * 0.6);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(calc);
    };
    calc();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const jump = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.offsetTop + ((i + 0.5) / CATEGORIES.length) * (el.offsetHeight - window.innerHeight);
    window.scrollTo({ top, behavior: 'smooth' });
  };

  return (
    <section className="journey" id="yolculuk" ref={ref} aria-label="Keşif Yolculuğu">
      <div className={`journey-sticky cat-${CATEGORIES[active].key}`}>
        {CATEGORIES.map((c, i) => {
          const items = CARTOONS.filter((x) => categoryKeyOf(x.kategori) === c.key);
          return (
            <div key={c.key} className={`chapter ${i === active ? 'is-active' : ''} ${i < active ? 'is-past' : ''}`} aria-hidden={i !== active}>
              <div className={`chapter-bg bg-${c.key}`} />
              <div className="chapter-inner">
                <div className="chapter-copy">
                  <p className="chapter-kicker">
                    <span>Bölüm {c.chapter}</span> / 04 · {c.name}
                  </p>
                  <h2 className="chapter-title">{c.headline}</h2>
                  <p className="chapter-text">{c.text}</p>
                  <div className="chapter-list">
                    {items.map((it) => (
                      <button key={it.slug} onClick={() => props.onOpen(it)} tabIndex={i === active ? 0 : -1}>
                        {it.baslik_tr}
                      </button>
                    ))}
                  </div>
                  <button className="btn btn-light" onClick={() => props.onPickCategory(c.key)} tabIndex={i === active ? 0 : -1}>
                    Bu dünyayı katalogda gör →
                  </button>
                </div>
                <div className="chapter-posters">
                  {items.slice(0, 3).map((it, j) => (
                    <button
                      key={it.slug}
                      className={`tilt t-${j} n-${Math.min(items.length, 3)}`}
                      onClick={() => props.onOpen(it)}
                      tabIndex={i === active ? 0 : -1}
                      aria-label={`${it.baslik_tr} detayları`}
                    >
                      <img src={posterSrc(it.slug)} alt={`${it.baslik_tr} kapak resmi`} loading="lazy" width={500} height={713} />
                      <span className="tilt-badge">★ {it.imdbRating.toFixed(1)}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
        <div className="chapter-markers" aria-label="Bölümler">
          {CATEGORIES.map((c, i) => (
            <button key={c.key} className={i === active ? 'active' : ''} onClick={() => jump(i)}>
              <span className="marker-label">{c.short}</span>
              <span className="marker-line" />
            </button>
          ))}
        </div>
        <div className="journey-progress" aria-hidden="true">
          <span style={{ transform: `scaleX(${progress})` }} />
        </div>
        <div className={`journey-progress-float ${inView ? 'show' : ''}`} aria-hidden="true" />
      </div>
    </section>
  );
}

/* ---------------- Kart ---------------- */
interface CardProps {
  c: Cartoon;
  index: number;
  inList: boolean;
  watched: boolean;
  onToggleList: (slug: string) => void;
  onToggleWatched: (slug: string) => void;
  onOpen: (c: Cartoon) => void;
  classic?: boolean;
}

function Card({ c, index, inList, watched, onToggleList, onToggleWatched, onOpen, classic }: CardProps) {
  const key = categoryKeyOf(c.kategori);
  const ref = useRef<HTMLElement>(null);
  const onMove = (e: React.PointerEvent) => {
    if (classic || e.pointerType !== 'mouse') return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--rx', `${(-py * 8).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${(px * 10).toFixed(2)}deg`);
  };
  const onLeave = () => {
    ref.current?.style.setProperty('--rx', '0deg');
    ref.current?.style.setProperty('--ry', '0deg');
  };
  return (
    <article
      ref={ref}
      className={`card cat-${key} ${watched ? 'is-watched' : ''}`}
      style={{ '--i': index } as React.CSSProperties}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      data-slug={c.slug}
    >
      <button className="card-poster" onClick={() => onOpen(c)} aria-label={`${c.baslik_tr} detaylarını aç`}>
        <img src={posterSrc(c.slug)} alt={`${c.baslik_tr} kapak resmi`} loading="lazy" width={500} height={713} className="poster-img" />
        <span className="card-imdb">★ {c.imdbRating.toFixed(1)}</span>
        <span className="card-type">{c.tur}</span>
        {watched && <span className="watched-stamp">İzlendi ✓</span>}
      </button>
      <div className="card-body">
        <p className="card-cat">{c.kategori}</p>
        <h3 className="card-title">
          <button onClick={() => onOpen(c)}>{c.baslik_tr}</button>
        </h3>
        {c.baslik_orijinal !== c.baslik_tr && <p className="card-original">{c.baslik_orijinal}</p>}
        <ul className="card-meta">
          <li><span>IMDb</span> ★ {c.imdbRating.toFixed(1)}</li>
          <li><span>Yıl</span> {c.releaseYear}</li>
          <li><span>Yaş</span> {c.age}</li>
          <li><span>Tür</span> {c.tur}</li>
        </ul>
        <p className="card-plot"><b>Konusu:</b> {c.plot}</p>
        <p className="card-teaches"><b>Ne Öğretir?</b> {c.teaches}</p>
        <LangBadges c={c} />
        <ul className="platforms">
          {c.platformlar.map((p) => (
            <li key={p} className={isPlatformUnverified(p) ? 'unverified' : ''} title={isPlatformUnverified(p) ? p : undefined}>
              {platformName(p)}
              {isPlatformUnverified(p) && <small> · TV</small>}
            </li>
          ))}
        </ul>
        <div className="card-actions">
          <button
            className={`icon-btn ${inList ? 'on' : ''}`}
            aria-pressed={inList}
            onClick={() => onToggleList(c.slug)}
            title={inList ? 'İzleme listemden çıkar' : 'İzleme listeme ekle'}
          >
            {Icon.bookmark(inList)} <span>{inList ? 'Listemde' : 'Listeme Ekle'}</span>
          </button>
          <button
            className={`icon-btn ${watched ? 'on done' : ''}`}
            aria-pressed={watched}
            onClick={() => onToggleWatched(c.slug)}
            title="İzlendi olarak işaretle"
          >
            {Icon.check} <span>{watched ? 'İzlendi' : 'İzledim'}</span>
          </button>
          <button className="icon-btn detail" onClick={() => onOpen(c)}>
            Detay
          </button>
        </div>
      </div>
    </article>
  );
}

/* ---------------- Katalog ---------------- */
interface Filters {
  q: string;
  cat: CategoryKey | 'hepsi';
  type: TypeFilter;
  platform: string;
  lang: LangFilter;
  age: AgeFilter;
  list: ListFilter;
  sort: SortKey;
}

function Catalog(props: {
  classic: boolean;
  vitrin?: boolean;
  filters: Filters;
  setFilters: (f: Filters) => void;
  results: Cartoon[];
  watchlist: string[];
  watched: string[];
  onToggleList: (s: string) => void;
  onToggleWatched: (s: string) => void;
  onOpen: (c: Cartoon) => void;
  onRandom: () => void;
}) {
  const { filters: f, setFilters } = props;
  const set = (patch: Partial<Filters>) => setFilters({ ...f, ...patch });
  const searchBox = (
    <label className="search">
      {Icon.search}
      <input
        type="search"
        placeholder="Çizgi film ara… (ör. ejderha, robot)"
        value={f.q}
        onChange={(e) => set({ q: e.target.value })}
        aria-label="Çizgi film ara"
      />
    </label>
  );
  const dirty = f.q || f.cat !== 'hepsi' || f.type !== 'Tümü' || f.platform || f.lang !== 'hepsi' || f.age !== 'hepsi' || f.list !== 'hepsi' || f.sort !== 'onerilen';
  return (
    <section className="catalog" id="katalog">
      <div className="catalog-head">
        <div>
          {!props.vitrin && <p className="eyebrow">Katalog</p>}
          <h2 className="section-title">{props.classic ? 'Keşif Sineması' : props.vitrin ? 'Koleksiyon' : 'Tüm keşifler bir arada'}</h2>
          {props.classic && (
            <p className="classic-lead">13 yaşa kadar çocuklar ve aileler için seçilmiş {CARTOONS.length} çizgi dizi ve film. Yalnızca resmî ve lisanslı izleme kaynakları listelenir.</p>
          )}
        </div>
        {!props.vitrin && (
          <p className="result-count" aria-live="polite">
            <strong>{props.results.length}</strong> / {CARTOONS.length} yapım
          </p>
        )}
        {props.vitrin && searchBox}
      </div>

      <div className="filters">
        {!props.vitrin && searchBox}

        <div className="filter-row" role="group" aria-label="Kategori">
          <span className="filter-label">Dünya</span>
          <button className={`pill ${f.cat === 'hepsi' ? 'active' : ''}`} onClick={() => set({ cat: 'hepsi' })}>Tümü</button>
          {CATEGORIES.map((c) => (
            <button key={c.key} className={`pill cat-${c.key} ${f.cat === c.key ? 'active' : ''}`} onClick={() => set({ cat: c.key })}>
              <i className="pill-dot" /> {c.name}
            </button>
          ))}
        </div>

        <div className="filter-row filter-row-multi">
          <div className="filter-group" role="group" aria-label="Tür">
            <span className="filter-label">Tür</span>
            {(['Tümü', 'Dizi', 'Film'] as TypeFilter[]).map((t) => (
              <button key={t} className={`pill ${f.type === t ? 'active' : ''}`} onClick={() => set({ type: t })}>{t}</button>
            ))}
          </div>
          <div className="filter-group" role="group" aria-label="Yaş">
            <span className="filter-label">Yaş</span>
            {AGE_OPTIONS.map((o) => (
              <button
                key={o.key}
                className={`pill ${f.age === o.key ? 'active' : ''}`}
                aria-pressed={f.age === o.key}
                title={o.hint}
                data-testid={`age-${o.key}`}
                onClick={() => set({ age: o.key })}
              >
                {o.label}
              </button>
            ))}
          </div>
          <div className="filter-group" role="group" aria-label="Liste">
            <span className="filter-label">Liste</span>
            <button className={`pill ${f.list === 'hepsi' ? 'active' : ''}`} onClick={() => set({ list: 'hepsi' })}>Hepsi</button>
            <button className={`pill ${f.list === 'liste' ? 'active' : ''}`} onClick={() => set({ list: 'liste' })}>
              ★ İzleme Listem ({props.watchlist.length})
            </button>
            <button className={`pill ${f.list === 'izlendi' ? 'active' : ''}`} onClick={() => set({ list: 'izlendi' })}>
              ✓ İzlenenler ({props.watched.length})
            </button>
          </div>
          <div className="filter-group" role="group" aria-label="Türkçe dil">
            <span className="filter-label">Dil</span>
            <button className={`pill ${f.lang === 'hepsi' ? 'active' : ''}`} aria-pressed={f.lang === 'hepsi'} onClick={() => set({ lang: 'hepsi' })}>Hepsi</button>
            <button className={`pill ${f.lang === 'tr-ses' ? 'active' : ''}`} aria-pressed={f.lang === 'tr-ses'} onClick={() => set({ lang: 'tr-ses' })}>Türkçe dublajlı</button>
            <button className={`pill ${f.lang === 'tr-altyazi' ? 'active' : ''}`} aria-pressed={f.lang === 'tr-altyazi'} onClick={() => set({ lang: 'tr-altyazi' })}>Türkçe altyazılı</button>
          </div>
          <label className="select">
            <span className="filter-label">Platform</span>
            <select value={f.platform} onChange={(e) => set({ platform: e.target.value })}>
              <option value="">Tümü</option>
              {ALL_PLATFORMS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="select">
            <span className="filter-label">Sırala</span>
            <select value={f.sort} onChange={(e) => set({ sort: e.target.value as SortKey })}>
              <option value="onerilen">Önerilen sıra</option>
              <option value="imdb">IMDb Puanı</option>
              <option value="yil">Yayın Yılı</option>
              <option value="yas">Yaş Sınırı</option>
            </select>
          </label>
          <button className="btn btn-accent random-inline" onClick={props.onRandom}>
            {Icon.dice} Bu Akşam Ne İzleyelim?
          </button>
          {dirty && (
            <button className="pill reset" onClick={() => setFilters(RESET_FILTERS)}>
              Filtreleri temizle ×
            </button>
          )}
        </div>
      </div>

      {props.vitrin && (
        <p className="result-count vitrin-count" aria-live="polite">
          <strong>{props.results.length}</strong> / {CARTOONS.length} yapım
        </p>
      )}

      {props.results.length === 0 ? (
        <div className="empty">
          <p>Bu filtrelerle eşleşen yapım bulunamadı.</p>
          <button className="btn btn-accent" onClick={() => setFilters(RESET_FILTERS)}>
            Tümünü göster
          </button>
        </div>
      ) : (
        <div className="grid">
          {props.results.map((c, i) => props.vitrin ? (
            <VitrinCard
              key={c.slug}
              c={c}
              inList={props.watchlist.includes(c.slug)}
              watched={props.watched.includes(c.slug)}
              onToggleList={props.onToggleList}
              onOpen={props.onOpen}
            />
          ) : (
            <Card
              key={c.slug}
              c={c}
              index={i}
              classic={props.classic}
              inList={props.watchlist.includes(c.slug)}
              watched={props.watched.includes(c.slug)}
              onToggleList={props.onToggleList}
              onToggleWatched={props.onToggleWatched}
              onOpen={props.onOpen}
            />
          ))}
        </div>
      )}
    </section>
  );
}

/* ---------------- Modal kabuğu ---------------- */
function ModalShell(props: { onClose: () => void; label: string; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') props.onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && props.onClose()}>
      <div className={`modal ${props.className ?? ''}`} role="dialog" aria-modal="true" aria-label={props.label} tabIndex={-1} ref={ref}>
        <button className="modal-close" onClick={props.onClose} aria-label="Kapat">{Icon.close}</button>
        {props.children}
      </div>
    </div>
  );
}

/* ---------------- Detay ---------------- */
function DetailModal(props: {
  c: Cartoon;
  inList: boolean;
  watched: boolean;
  onToggleList: (s: string) => void;
  onToggleWatched: (s: string) => void;
  onClose: () => void;
  onOpen: (c: Cartoon) => void;
}) {
  const { c } = props;
  const others = seriesOthers(c);
  const key = categoryKeyOf(c.kategori);
  const url = verifiedUrl(c);
  return (
    <ModalShell onClose={props.onClose} label={`${c.baslik_tr} detayları`} className={`detail cat-${key}`}>
      <div className="detail-poster">
        <img src={posterSrc(c.slug)} alt={`${c.baslik_tr} kapak resmi`} width={500} height={713} />
      </div>
      <div className="detail-body">
        <p className="detail-cat">{c.kategori}</p>
        <h2 className="detail-title">{c.baslik_tr}</h2>
        {c.baslik_orijinal !== c.baslik_tr && <p className="detail-original">Orijinal adı: {c.baslik_orijinal}</p>}
        <dl className="detail-facts">
          <div><dt>IMDb</dt><dd className="imdb">★ {c.imdbRating.toFixed(1)}</dd></div>
          <div><dt>Yayın Yılı</dt><dd>{c.releaseYear}</dd></div>
          <div><dt>Yaş</dt><dd>{c.age}</dd></div>
          <div><dt>Tür</dt><dd>{c.tur}</dd></div>
        </dl>
        <h3>Konusu</h3>
        <p>{c.plot}</p>
        <div className="detail-teaches">
          <h3>Ne Öğretir?</h3>
          <p>{c.teaches}</p>
        </div>
        {c.ebeveynNotu && (
          <p className="detail-parent-note"><b>Ebeveyn notu:</b> {c.ebeveynNotu}</p>
        )}
        <h3>Türkçe Dil Seçenekleri</h3>
        <dl className="detail-lang">
          <div><dt>Türkçe dublaj</dt><dd className={dubBadge(c.turkceDublaj).cls}>{c.turkceDublaj}</dd></div>
          <div><dt>Türkçe altyazı</dt><dd className={c.turkceAltyazi === 'Var' ? 'sub-yes' : c.turkceAltyazi === 'Yok' ? 'dub-no' : 'dub-unknown'}>{c.turkceAltyazi}</dd></div>
        </dl>
        {c.dilNotu && <p className="detail-lang-note">{c.dilNotu}</p>}
        {others.length > 0 && (
          <section className="detail-series" aria-label="Aynı seriden">
            <h3>Aynı seriden · {c.seri}</h3>
            <ul className="series-list">
              {others.map((o) => (
                <li key={o.slug}>
                  <button type="button" className="series-item" onClick={() => props.onOpen(o)} aria-label={o.baslik_tr + ' detaylarını aç'}>
                    <img src={posterSrc(o.slug)} alt="" loading="lazy" width={500} height={713} />
                    <span className="series-text">
                      <b>{o.baslik_tr}</b>
                      <small>{o.tur} · {o.releaseYear} · ★ {o.imdbRating.toFixed(1)}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        <h3>Nerede İzlenir?</h3>
        <ul className="platforms">
          {c.platformlar.map((p) => (
            <li key={p} className={isPlatformUnverified(p) ? 'unverified' : ''}>{p}</li>
          ))}
        </ul>
        <div className="detail-actions">
          <button className={`icon-btn big ${props.inList ? 'on' : ''}`} aria-pressed={props.inList} onClick={() => props.onToggleList(c.slug)}>
            {Icon.bookmark(props.inList)} <span>{props.inList ? 'İzleme Listemde' : 'İzleme Listeme Ekle'}</span>
          </button>
          <button className={`icon-btn big ${props.watched ? 'on done' : ''}`} aria-pressed={props.watched} onClick={() => props.onToggleWatched(c.slug)}>
            {Icon.check} <span>{props.watched ? 'İzlendi' : 'İzlendi Olarak İşaretle'}</span>
          </button>
          {url && (
            <a className="btn btn-accent big" href={url} target="_blank" rel="noopener noreferrer">
              {isYoutubeUrl(url) ? 'YouTube’da Aç (resmî kanal)' : 'İzle / Platformda Aç'} {Icon.external}
            </a>
          )}
        </div>
        {!url && <p className="detail-note">Bu yapım için doğrulanmış bir platform bağlantısı yok; yukarıdaki platform bilgisini kontrol edin.</p>}
        <p className="detail-parent">Ebeveyn notu: Yaş sınırı öneridir; bazı sahneler çocuğunuza göre farklılık gösterebilir. Birlikte izleyip üzerine konuşmak öğrenmeyi güçlendirir.</p>
      </div>
    </ModalShell>
  );
}

/* ---------------- Rulet ---------------- */
function RandomModal(props: { pool: Cartoon[]; onClose: () => void; onOpen: (c: Cartoon) => void; poolLabel: string }) {
  const [phase, setPhase] = useState<'spin' | 'done'>('spin');
  const [shown, setShown] = useState<Cartoon>(props.pool[0] ?? CARTOONS[0]);
  const [winner, setWinner] = useState<Cartoon | null>(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    const pool = props.pool.length ? props.pool : CARTOONS;
    setPhase('spin');
    setWinner(null);
    const pick = pool[Math.floor(Math.random() * pool.length)];
    let n = 0;
    const total = 18;
    let timer = 0;
    const step = () => {
      n++;
      if (n >= total) {
        setShown(pick);
        setWinner(pick);
        setPhase('done');
        return;
      }
      setShown(pool[Math.floor(Math.random() * pool.length)]);
      timer = window.setTimeout(step, 60 + n * n * 0.45);
    };
    timer = window.setTimeout(step, 60);
    return () => window.clearTimeout(timer);
  }, [round, props.pool]);

  const key = categoryKeyOf(shown.kategori);
  return (
    <ModalShell onClose={props.onClose} label="Bu Akşam Ne İzleyelim?" className={`random cat-${key}`}>
      <p className="eyebrow">Bu Akşam Ne İzleyelim?</p>
      <p className="random-pool">{props.poolLabel}</p>
      <div className={`random-stage ${phase}`}>
        <div className="random-poster">
          <img key={shown.slug + phase} src={posterSrc(shown.slug)} alt={`${shown.baslik_tr} kapak resmi`} width={500} height={713} />
        </div>
        <div className="random-info">
          {phase === 'spin' ? (
            <h2 className="random-title spinning">Seçiliyor…</h2>
          ) : (
            <h2 className="random-title">Bu akşam: <span>{shown.baslik_tr}</span></h2>
          )}
          <p className="random-meta">
            {shown.tur} · {shown.releaseYear} · ★ {shown.imdbRating.toFixed(1)} · {shown.age}
          </p>
          {phase === 'done' && <p className="random-teaches"><b>Ne Öğretir?</b> {shown.teaches}</p>}
        </div>
        {phase === 'done' && (
          <div className="confetti" aria-hidden="true">
            {Array.from({ length: 36 }, (_, i) => (
              <i key={i} style={{ '--x': `${(i * 29) % 100}%`, '--d': `${(i % 8) * 0.12}s`, '--r': `${(i * 47) % 360}deg`, '--c': i % 4 } as React.CSSProperties} />
            ))}
          </div>
        )}
      </div>
      <div className="random-actions">
        <button className="btn btn-ghost" onClick={() => setRound((r) => r + 1)} disabled={phase === 'spin'}>
          {Icon.dice} Tekrar Çevir
        </button>
        <button
          className="btn btn-accent"
          disabled={phase !== 'done' || !winner}
          onClick={() => {
            if (winner) props.onOpen(winner);
          }}
        >
          Detayları Gör
        </button>
      </div>
    </ModalShell>
  );
}

/* ---------------- Uygulama ---------------- */
export default function App() {
  const [theme, setTheme] = useState<Theme>(() => watchlistStorage.loadTheme());
  const initial = useMemo(() => watchlistStorage.loadLibrary(), []);
  const [watchlist, setWatchlist] = useState<string[]>(initial.watchlist);
  const [watched, setWatched] = useState<string[]>(initial.watched);
  const [filters, setFilters] = useState<Filters>(RESET_FILTERS);
  const [detail, setDetail] = useState<Cartoon | null>(null);
  const [randomOpen, setRandomOpen] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'vitrin' ? '#f8f7f2' : theme === 'klasik' ? '#f6f8f7' : '#071d1a');
    watchlistStorage.saveTheme(theme);
  }, [theme]);

  const toggleList = useCallback((slug: string) => {
    setWatchlist((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug];
      watchlistStorage.saveWatchlist(next);
      return next;
    });
  }, []);
  const toggleWatched = useCallback((slug: string) => {
    setWatched((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug];
      watchlistStorage.saveWatched(next);
      return next;
    });
  }, []);

  const results = useMemo(() => {
    const q = normalize(filters.q.trim());
    let list = CARTOONS.filter((c) => {
      if (filters.cat !== 'hepsi' && categoryKeyOf(c.kategori) !== filters.cat) return false;
      if (filters.type !== 'Tümü' && c.tur !== filters.type) return false;
      if (filters.platform && !c.platformlar.map(platformName).includes(filters.platform)) return false;
      if (filters.lang === 'tr-ses' && !hasTurkishAudio(c)) return false;
      if (filters.lang === 'tr-altyazi' && c.turkceAltyazi !== 'Var') return false;
      if (!fitsAge(c, filters.age)) return false;
      if (filters.list === 'liste' && !watchlist.includes(c.slug)) return false;
      if (filters.list === 'izlendi' && !watched.includes(c.slug)) return false;
      if (q) {
        const hay = normalize([c.baslik_tr, c.baslik_orijinal, c.plot, c.teaches, c.kategori, c.seri ?? ''].join(' '));
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (filters.sort === 'imdb') list = [...list].sort((a, b) => b.imdbRating - a.imdbRating);
    if (filters.sort === 'yil') list = [...list].sort((a, b) => startYear(b) - startYear(a));
    if (filters.sort === 'yas') list = [...list].sort((a, b) => ageNumber(a) - ageNumber(b) || b.imdbRating - a.imdbRating);
    return list;
  }, [filters, watchlist, watched]);

  const counts = useMemo(() => {
    const out = { doga: 0, bilim: 0, macera: 0, duygu: 0 } as Record<CategoryKey, number>;
    CARTOONS.forEach((c) => out[categoryKeyOf(c.kategori)]++);
    return out;
  }, []);

  const changeTheme = (t: Theme) => {
    if (t === theme) return;
    setTheme(t);
    window.scrollTo({ top: 0 });
  };

  const pickCategory = (k: CategoryKey) => {
    setFilters((f) => ({ ...f, cat: k }));
    setTimeout(() => scrollToId('katalog'), 30);
  };

  const openList = () => {
    setFilters((f) => ({ ...f, list: 'liste' }));
    scrollToId('katalog');
  };

  const poolLabel =
    results.length === CARTOONS.length
      ? `${CARTOONS.length} yapımın tamamı arasından seçiliyor`
      : results.length > 0
        ? `Filtrelenmiş ${results.length} yapım arasından seçiliyor`
        : `Filtre sonucu boş olduğu için ${CARTOONS.length} yapımın tamamı arasından seçiliyor`;

  const classic = theme === 'klasik';
  const vitrin = theme === 'vitrin';

  return (
    <>
      {vitrin && <VitrinCollage />}
      <Navbar theme={theme} onTheme={changeTheme} listCount={watchlist.length} onOpenList={openList} onRandom={() => setRandomOpen(true)} />
      <main>
        {vitrin && <VitrinHero onBrowse={() => scrollToId('katalog')} />}
        {theme === 'sinematik' && <Hero onRandom={() => setRandomOpen(true)} counts={counts} />}
        {theme === 'sinematik' && <Journey onPickCategory={pickCategory} onOpen={setDetail} />}
        {classic && <div className="classic-spacer" id="top" />}
        <Catalog
          classic={classic}
          vitrin={vitrin}
          filters={filters}
          setFilters={setFilters}
          results={results}
          watchlist={watchlist}
          watched={watched}
          onToggleList={toggleList}
          onToggleWatched={toggleWatched}
          onOpen={setDetail}
          onRandom={() => setRandomOpen(true)}
        />
        <section className="parent-note" id="ebeveyn">
          <div className="parent-grid">
            <div>
              <p className="eyebrow">Ebeveynler için</p>
              <h2 className="section-title">Güvenli ve eğitici bir izleme listesi</h2>
            </div>
            <ul className="parent-points">
              <li><b>Resmî kaynaklar.</b> Yalnızca doğrulanmış platform sayfaları ve resmî/lisanslı YouTube kanalları (ör. TRT Çocuk, PBS KIDS, Minika) bağlantı olarak verilir.</li>
              <li><b>Türkçe dublaj ve altyazı.</b> Her yapımda Türkçe dublaj ve Türkçe altyazı durumu ayrı ayrı belirtilir; doğrulanamayan bilgiler açıkça "Doğrulanamadı" olarak işaretlenir.</li>
              <li><b>Yaş ve IMDb.</b> Her yapımda önerilen yaş sınırı, yayın yılı ve IMDb puanı yer alır. Katalog 13 yaşa kadar olan yapımları içerir; Yaş filtresiyle çocuğunuzun yaşına uygun olanları listeleyebilirsiniz. 9+ ve üzeri yapımları birlikte izlemeniz önerilir.</li>
              <li><b>Platformlar değişebilir.</b> Yayın ve dil bilgileri 21–29 Aralık 2026'da kontrol edildi; izlemeden önce platformda tekrar bakın.</li>
              <li><b>Listeniz bu cihazda saklanır.</b> İzleme listesi, izlendi işaretleri ve tema tercihi tarayıcıda tutulur.</li>
            </ul>
          </div>
        </section>
      </main>
      <footer className="footer">
        <span>Keşif Sineması</span>
        <span>Çocuklar ve aileler için · 13 yaşa kadar · {categoryInfo('doga').name} · Bilim · Macera · Duygular</span>
      </footer>

      {detail && (
        <DetailModal
          c={detail}
          inList={watchlist.includes(detail.slug)}
          watched={watched.includes(detail.slug)}
          onToggleList={toggleList}
          onToggleWatched={toggleWatched}
          onClose={() => setDetail(null)}
          onOpen={(c) => setDetail(c)}
        />
      )}
      {randomOpen && (
        <RandomModal
          pool={results}
          poolLabel={poolLabel}
          onClose={() => setRandomOpen(false)}
          onOpen={(c) => {
            setRandomOpen(false);
            setDetail(c);
          }}
        />
      )}
    </>
  );
}
