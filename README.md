# Audit Sentinel — Admin & Operator

Aplikasi audit berbasis web/PWA yang dapat dipasang di Android. Analisis dilakukan lokal di browser/perangkat; file CSV tidak diunggah ke server.

## Fitur
- Dashboard ringkasan log dan operator.
- Import CSV, pencarian, filter kategori/tanggal.
- Pemeriksaan login/logout, perubahan saldo, edit, hapus, dan perubahan rekening.
- Temuan untuk aktivitas sensitif, waktu/identitas kosong, serta perubahan nilai lama/baru.
- Ekspor temuan CSV.
- PWA offline setelah pertama kali dibuka melalui HTTPS.

## Jalankan lokal
Buka `index.html` di browser. Untuk menguji PWA/service worker, jalankan melalui server lokal atau GitHub Pages (HTTPS).

## Deploy ke GitHub Pages
1. Buat repository baru di GitHub.
2. Upload seluruh isi folder ini (pastikan `index.html` berada di root repository).
3. Buka **Settings → Pages**.
4. Pada **Build and deployment**, pilih **Deploy from a branch**.
5. Pilih branch `main`, folder `/ (root)`, lalu Save.
6. Tunggu URL Pages aktif, buka dari Android Chrome.
7. Pilih menu Chrome **Install app** atau **Add to Home screen**.

## Membuat APK Android
Proyek ini disiapkan sebagai PWA. Untuk APK native, bungkus dengan Capacitor:
```bash
npm init -y
npm install @capacitor/core @capacitor/android
npm install -D @capacitor/cli
npx cap init "Audit Sentinel" "com.auditsentinel.app" --web-dir .
npx cap add android
npx cap sync android
npx cap open android
```
Di Android Studio pilih **Build → Build Bundle(s) / APK(s) → Build APK(s)**. File APK biasanya tersedia di `android/app/build/outputs/apk/debug/`.

## Format CSV
Minimal header aktivitas (`activity`, `action`, `event`, `aktivitas`, atau `aksi`). Disarankan:
`timestamp,operator,activity,details,old_value,new_value,ip`

Log contoh yang diberikan (26.349 baris) memiliki kolom `Date`, `Waktu`, `Operator`, `Detail`, `Affected User`, `Tipe`, dan `Komentar`. Aplikasi versi ini sudah disesuaikan untuk membaca format tersebut secara langsung. File konversi `log-audit-format-apk.csv` juga disertakan sebagai alternatif.

Header umum bahasa Indonesia juga didukung: `waktu/tanggal`, `operator/admin/username`, `aktivitas/aksi`, `keterangan`, `saldo_lama`, `saldo_baru`, `ip`.

Contoh data tersedia melalui menu **Panduan Data → Unduh contoh CSV**.

## Catatan penting
- Ini adalah starter audit berbasis file log, bukan alat yang dapat mengakses log server secara otomatis.
- Hasil “Perlu diperiksa” adalah indikator untuk pemeriksaan manusia, bukan bukti kecurangan.
- Untuk audit forensik yang kuat, pastikan sumber log memuat timestamp server, ID transaksi, identitas operator, nilai sebelum/sesudah, IP/perangkat, dan jejak perubahan yang tidak dapat diedit.
- Versi ini menerima CSV. Dukungan Excel/API/database memerlukan integrasi tambahan dengan sumber data dan autentikasi yang sesuai.
