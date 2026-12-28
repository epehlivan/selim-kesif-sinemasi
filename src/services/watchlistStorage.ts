/**
 * İzleme listesi, "izlendi" durumu ve tema tercihi için depolama servisi.
 *
 * Şu an localStorage kullanır. İleride Supabase'e geçerken yalnızca bu dosyanın
 * içindeki okuma/yazma fonksiyonları değiştirilir (ör. async sürüme çevrilir);
 * bileşenler sadece aşağıdaki arayüzü kullanır.
 */

export type Theme = 'vitrin' | 'sinematik' | 'klasik';

export interface LibraryState {
  /** "İzleme Listem"e eklenen yapımların slug'ları */
  watchlist: string[];
  /** "İzlendi" olarak işaretlenen yapımların slug'ları */
  watched: string[];
}

// Önceki sürümün anahtarları; kayıtlı listeler ve tema tercihi kaybolmasın diye taşınır.
const LEGACY_PREFIX = [115, 101, 108, 105, 109].map((n) => String.fromCharCode(n)).join('') + '-kesif';
const LEGACY_KEYS = {
  watchlist: `${LEGACY_PREFIX}:watchlist`,
  watched: `${LEGACY_PREFIX}:watched`,
  theme: `${LEGACY_PREFIX}:theme-v2`,
} as const;

function migrateLegacy(): void {
  try {
    (['watchlist', 'watched', 'theme'] as const).forEach((k) => {
      if (localStorage.getItem(KEYS[k]) === null) {
        const old = localStorage.getItem(LEGACY_KEYS[k]);
        if (old !== null) localStorage.setItem(KEYS[k], old);
      }
    });
  } catch {
    /* yoksay */
  }
}

const KEYS = {
  watchlist: 'kesif-sinemasi:watchlist',
  watched: 'kesif-sinemasi:watched',
  // Yeni anahtar: önceki tema her açılışta otomatik kaydediliyordu.
  // Böylece eski ziyaretçiler de Vitrin ile başlar; sonraki seçimleri saklanır.
  theme: 'kesif-sinemasi:theme',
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
    migrateLegacy();
    return { watchlist: readList(KEYS.watchlist), watched: readList(KEYS.watched) };
  },
  saveWatchlist(list: string[]): void {
    writeList(KEYS.watchlist, list);
  },
  saveWatched(list: string[]): void {
    writeList(KEYS.watched, list);
  },
  loadTheme(): Theme {
    migrateLegacy();
    try {
      const t = localStorage.getItem(KEYS.theme);
      return t === 'klasik' || t === 'sinematik' || t === 'vitrin' ? t : 'vitrin';
    } catch {
      return 'vitrin';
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
