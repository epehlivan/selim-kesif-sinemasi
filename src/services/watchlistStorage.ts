/**
 * İzleme listesi, "izlendi" durumu ve tema tercihi için depolama servisi.
 *
 * Şu an localStorage kullanır. İleride Supabase'e geçerken yalnızca bu dosyanın
 * içindeki okuma/yazma fonksiyonları değiştirilir (ör. async sürüme çevrilir);
 * bileşenler sadece aşağıdaki arayüzü kullanır.
 */

export type Theme = 'sinematik' | 'klasik';

export interface LibraryState {
  /** "İzleme Listem"e eklenen yapımların slug'ları */
  watchlist: string[];
  /** "İzlendi" olarak işaretlenen yapımların slug'ları */
  watched: string[];
}

const KEYS = {
  watchlist: 'selim-kesif:watchlist',
  watched: 'selim-kesif:watched',
  theme: 'selim-kesif:theme',
} as const;

function readList(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeList(key: string, value: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* depolama kapalıysa sessizce geç */
  }
}

export const watchlistStorage = {
  loadLibrary(): LibraryState {
    return { watchlist: readList(KEYS.watchlist), watched: readList(KEYS.watched) };
  },
  saveWatchlist(list: string[]): void {
    writeList(KEYS.watchlist, list);
  },
  saveWatched(list: string[]): void {
    writeList(KEYS.watched, list);
  },
  loadTheme(): Theme {
    try {
      return localStorage.getItem(KEYS.theme) === 'klasik' ? 'klasik' : 'sinematik';
    } catch {
      return 'sinematik';
    }
  },
  saveTheme(theme: Theme): void {
    try {
      localStorage.setItem(KEYS.theme, theme);
    } catch {
      /* yoksay */
    }
  },
};
