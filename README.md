# Selim'in Keşif Sineması

8 yaş için seçilmiş 38 eğitici çizgi dizi ve filmin Türkçe, animasyonlu kataloğu. İzleme kaynakları arasında resmî YouTube kanalları da yer alabilir.

## Yerelde çalıştırma

```bash
cd /workspace/selim-kesif-sinemasi
npm install
npm run dev        # http://localhost:5173
# veya üretim derlemesi:
npm run build && npm run preview   # http://localhost:4173
```

## Temalar

- **Sinematik Tema** (varsayılan): animasyonlu tam ekran açılış, kaydırmayla ilerleyen 4 bölümlük "Keşif Yolculuğu", renkli katalog.
- **Klasik Tema**: sakin, açık renkli, sade katalog.

Üst menüdeki **Sinematik Tema / Klasik Tema** düğmesiyle geçiş yapılır; seçim tarayıcıda saklanır.

## Özellikler

Kategori / tür / platform / izleme listesi filtreleri, Türkçe arama, sıralama (IMDb, yıl, yaş),
İzleme Listem ve İzlendi işaretleri, "Bu Akşam Ne İzleyelim?" rastgele seçici, detay penceresi.
"Platformda Aç" düğmesi yalnızca doğrulanmış bir platform bağlantısı olan yapımlarda görünür.

## Yapı

- `src/data/cartoons.json`: çizgi film verileri; kapaklar `public/posters/<slug>.jpg`.
- `src/services/watchlistStorage.ts`: izleme listesi, izlendi durumu ve tema tercihi (şimdilik localStorage; ileride Supabase'e geçirilebilir).
- `vite.config.ts`: `base: './'` ile GitHub Pages alt yollarında da çalışır.
- `qa/`: başsız tarayıcı kontrol betikleri.
