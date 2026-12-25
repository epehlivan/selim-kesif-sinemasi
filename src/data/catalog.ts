import raw from './cartoons.json';

export type CategoryKey = 'doga' | 'bilim' | 'macera' | 'duygu';

export interface Cartoon {
  id: number;
  slug: string;
  baslik_tr: string;
  baslik_orijinal: string;
  tur: 'Dizi' | 'Film';
  kategori: string;
  age: string;
  releaseYear: string;
  imdbRating: number;
  plot: string;
  teaches: string;
  platformlar: string[];
  url: string | null;
  posterFile: string;
  /** Türkçe dublaj durumu: Var / Yok / Orijinal Türkçe / Diyalogsuz / Doğrulanamadı */
  turkceDublaj: DubStatus;
  /** Türkçe altyazı durumu: Var / Yok / Doğrulanamadı */
  turkceAltyazi: SubStatus;
  dilNotu?: string;
  /** Aynı film/dizi serisinin adı (ör. "Ejderhanı Nasıl Eğitirsin"). */
  seri?: string;
  /** Seri içindeki izleme sırası. */
  seriSira?: number;
  /** İsteğe bağlı ebeveyn notu (ör. daha küçük yaşa hitap eden veya puanı düşük seri yapımları). */
  ebeveynNotu?: string;
}

export type DubStatus = 'Var' | 'Yok' | 'Orijinal Türkçe' | 'Diyalogsuz' | 'Doğrulanamadı';
export type SubStatus = 'Var' | 'Yok' | 'Doğrulanamadı';

export interface CategoryInfo {
  key: CategoryKey;
  name: string;
  short: string;
  chapter: string;
  headline: string;
  text: string;
  /** ana, vurgu, ikincil */
  colors: [string, string, string];
}

export const CATEGORIES: CategoryInfo[] = [
  {
    key: 'doga',
    name: 'Doğa & Hayvanlar',
    short: 'Doğa',
    chapter: '01',
    headline: 'Vahşi doğanın süper güçleri',
    text: 'Ormanlardan çöllere, okyanuslardan dağlara: hayvanların bedenlerini, yaşam alanlarını ve doğayı nasıl koruduğumuzu keşfet.',
    colors: ['#0b4a3a', '#f0a93b', '#1f9c8a'],
  },
  {
    key: 'bilim',
    name: 'Bilim & Uzay',
    short: 'Bilim',
    chapter: '02',
    headline: 'Neden? Nasıl? Hadi deneyelim!',
    text: 'Soru soran robotlar, şekil değiştiren okul otobüsleri ve yıldızlara uzanan yolculuklar. Merak, bilimin ilk adımıdır.',
    colors: ['#0a1a3f', '#2ad4ff', '#f6c343'],
  },
  {
    key: 'macera',
    name: 'Macera & Problem Çözme',
    short: 'Macera',
    chapter: '03',
    headline: 'Gizemleri zekânla çöz',
    text: 'Ejderhalar, troller ve şifreli günlükler… Kahramanlar sorunları güçle değil, cesaret, dostluk ve yaratıcılıkla aşıyor.',
    colors: ['#262b33', '#ff6a2b', '#2bb7b3'],
  },
  {
    key: 'duygu',
    name: 'Duygular & Yaşam',
    short: 'Duygular',
    chapter: '04',
    headline: 'Kalbin ve mahallenin hikâyeleri',
    text: 'Duyguları tanımak, dostluk kurmak, aileyle gülmek ve farklı olana sevgiyle yaklaşmak: hayatın en güzel dersleri.',
    colors: ['#b5482f', '#ff7a63', '#e8a83a'],
  },
];

const NAME_TO_KEY: Record<string, CategoryKey> = Object.fromEntries(
  CATEGORIES.map((c) => [c.name, c.key]),
) as Record<string, CategoryKey>;

export function categoryKeyOf(name: string): CategoryKey {
  return NAME_TO_KEY[name] ?? 'macera';
}

export function categoryInfo(key: CategoryKey): CategoryInfo {
  return CATEGORIES.find((c) => c.key === key)!;
}

export const CARTOONS: Cartoon[] = (raw as { cizgi_filmler: Cartoon[] }).cizgi_filmler;

/** Kapak yolu: göreli, her base path altında çalışır. */
export function posterSrc(slug: string): string {
  return `./posters/${slug}.jpg`;
}

/** "MinikaGO (TV yayını, Vikipedi'ye göre)" -> "MinikaGO" */
export function platformName(p: string): string {
  return p.replace(/\s*\(.*\)\s*$/, '').trim();
}

export function isPlatformUnverified(p: string): boolean {
  return /\(/.test(p);
}

export function startYear(c: Cartoon): number {
  const m = c.releaseYear.match(/\d{4}/);
  return m ? Number(m[0]) : 0;
}

export function ageNumber(c: Cartoon): number {
  const m = c.age.match(/\d+/);
  return m ? Number(m[0]) : 0;
}

/** Yalnızca doğrulanmış https bağlantıları gösterilir (resmî YouTube kanalları dahil). */
export function verifiedUrl(c: Cartoon): string | null {
  if (!c.url) return null;
  try {
    const u = new URL(c.url);
    return u.protocol === 'https:' ? c.url : null;
  } catch {
    return null;
  }
}

export function isYoutubeUrl(url: string): boolean {
  try {
    return /(^|\.)(youtube\.com|youtu\.be)$/i.test(new URL(url).hostname);
  } catch {
    return false;
  }
}

/** Türkçe sesle izlenebilir: dublajı var ya da yapım zaten Türkçe. */
export function hasTurkishAudio(c: Cartoon): boolean {
  return c.turkceDublaj === 'Var' || c.turkceDublaj === 'Orijinal Türkçe';
}

/** Aynı serideki diğer yapımlar, seri sırasına göre. */
export function seriesOthers(c: Cartoon): Cartoon[] {
  if (!c.seri) return [];
  return CARTOONS.filter((x) => x.seri === c.seri && x.slug !== c.slug).sort(
    (a, b) => (a.seriSira ?? 99) - (b.seriSira ?? 99) || startYear(a) - startYear(b),
  );
}

export const ALL_PLATFORMS: string[] = Array.from(
  new Set(CARTOONS.flatMap((c) => c.platformlar.map(platformName))),
).sort((a, b) => a.localeCompare(b, 'tr'));
