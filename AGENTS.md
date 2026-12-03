# dailydoings — Proje Özeti

- **Mimari:** Sıfır kurulumlu, tarayıcı/telefon ana ekranına eklenebilir çevrimdışı PWA (`index.html`, `styles.css`, `app.js`, `store.js`, `icons.js`, `manifest.webmanifest`, `sw.js`, `icons/`).
- **Tasarım:** Opal iOS ilhamlı Obsidian Dark (`#040506` / `#070909` / `#0f1313` + zümrüt-mint `#5eead4` skor yayı), yalnızca `SF Pro` font yığını (`-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display"`), yarı dairesel günlük skor göstergesi, kategori özet hapları, yüzen alt dock, `tabular-nums`, inline Lucide SVG ikonlar.
- **Veri Modeli:** Tüm kategoriler (`+` → `Kategori ekle` pop-up penceresinden isim/etiket/ilk madde seçilerek eklenir), etiketler (`Spor` için `3×5` set×tekrar, `Beslenme` için sayaç, `Odak` için `dk`, diğerleri için sade tik), satır içi tıklanabilir 2 satırlık not önizlemesi/pop-up ve gün bazlı kayıtlar `localStorage` (`dailydoings:v1`) üzerinde canlı saklanır; JSON yedek dışa/içe aktarma desteklenir.
- **Doğrulama:** `node --test store.test.mjs` birim testlerini çalıştırır; lokal önizleme için `npx --yes serve .` veya `python -m http.server 8080`.
- **Yayın:** GitHub Pages (`https://abb248.github.io/dailydoings/`, repo `abb248/dailydoings`); `main` dalına push edildiğinde canlı site otomatik güncellenir.
