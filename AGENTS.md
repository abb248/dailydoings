# dailydoings — Proje Özeti

- **Mimari:** Sıfır kurulumlu, tarayıcı/telefon ana ekranına eklenebilir çevrimdışı PWA (`index.html`, `styles.css`, `app.js`, `store.js`, `icons.js`, `drag.js`, `gestures.js`, `manifest.webmanifest`, `sw.js`, `icons/`).
- **Tasarım & Deneyim:** Sağ üstteki dişliden açılan 4 sekmeli **Ayarlar** (`Görünüm`, `Ekran`, `Davranış`, `Veri`) ile 6 tema, mobilde alttan kayan ve sürükleyerek kapanan iOS bottom sheet pencereler, sağa/sola kaydırarak gün değişimi, satır içi sola kaydır-sil, tik/skor mikro animasyonları ve bildirim / `.ics` takvim alarmı içerir; yalnızca `SF Pro` font yığını ve `tabular-nums` kullanılır.
- **Veri Modeli:** Kategoriler (`+` → `Kategori ekle`), bağımsız not kartları (`+` → `Not ekle`, kalıcı veya güne özel), FLIP ile pürüzsüz sürükle-bırak sıralama, etiket modları (`Spor` `3×5`, `Beslenme` sayaç, `Odak` `dk`, diğerleri tik) ve ayarlar `localStorage` (`dailydoings:v1`) üzerinde canlı saklanır; JSON yedek desteklenir.
- **Doğrulama:** `node --test store.test.mjs` birim testlerini çalıştırır; lokal önizleme için `npx --yes serve .` veya `python -m http.server 8080`.
- **Yayın:** GitHub Pages (`https://abb248.github.io/dailydoings/`, repo `abb248/dailydoings`); `main` dalına push edildiğinde canlı site otomatik güncellenir.
