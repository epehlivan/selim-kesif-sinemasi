# Keşif Sineması

13 yaşa kadar çocuklar ve aileler için seçilmiş çizgi dizi ve filmlerin Türkçe, animasyonlu kataloğu. İzleme kaynakları arasında resmî YouTube kanalları da yer alabilir.

## Yerelde çalıştırma

```bash
# proje klasöründe
npm install
npm run dev        # http://localhost:5173
# veya üretim derlemesi:
npm run build && npm run preview   # http://localhost:4173
```

## Temalar

- **Vitrin Tema** (varsayılan): kenarlarda uçuşan afiş kolajı, çizim tarzı kapak görseli ve sade kapak ızgarası.
- **Sinematik Tema**: animasyonlu tam ekran açılış, kaydırmayla ilerleyen 4 bölümlük "Keşif Yolculuğu", renkli katalog.
- **Klasik Tema**: sakin, açık renkli, sade katalog.

Üst menüdeki **Vitrin / Sinematik / Klasik** düğmesiyle geçiş yapılır; seçim tarayıcıda saklanır.

## Özellikler

Dünya (kategori) / tür / yaş (Tümü, 6–8, 9–12, 13) / dil / platform / izleme listesi filtreleri, Türkçe arama, sıralama (IMDb, yıl, yaş),
İzleme Listem ve İzlendi işaretleri, "Bu Akşam Ne İzleyelim?" rastgele seçici, detay penceresi ve "Aynı seriden" bölümü.
Yaş filtresi, seçilen yaş grubundaki bir çocuğun izleyebileceği yapımları gösterir (önerilen yaş, grubun üst sınırını aşmayanlar).
"Platformda Aç" düğmesi yalnızca doğrulanmış bir platform bağlantısı olan yapımlarda görünür.

## Yapı

- `src/data/cartoons.json`: çizgi film verileri; kapaklar `public/posters/<slug>.jpg`.
- `src/services/watchlistStorage.ts`: izleme listesi, izlendi durumu ve tema tercihi (şimdilik localStorage; ileride Supabase'e geçirilebilir).
- `vite.config.ts`: `base: './'` ile GitHub Pages alt yollarında da çalışır.
- `qa/`: başsız tarayıcı kontrol betikleri.
