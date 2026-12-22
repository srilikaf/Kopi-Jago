# ☕ Kopi Jago Keliling

**Kopi Jago Keliling** adalah aplikasi berbasis web yang dikembangkan untuk mendukung pengelolaan bisnis kopi keliling secara digital. Aplikasi ini dirancang dengan tampilan modern, minimalis, dan responsif untuk memberikan pengalaman penggunaan yang nyaman serta mempermudah pengelolaan operasional bisnis.

---

## ✨ Fitur Utama

- **Dashboard** — Menampilkan ringkasan informasi dan aktivitas bisnis.
- **Manajemen Produk** — Mengelola data produk dan menu kopi.
- **Manajemen Kategori** — Mengelompokkan produk berdasarkan kategori.
- **Manajemen Transaksi** — Mendukung pencatatan dan pengelolaan transaksi.
- **Manajemen Pengguna** — Pengelolaan akun dan hak akses pengguna.
- **Responsive Design** — Tampilan yang menyesuaikan berbagai ukuran layar.

*Catatan: Fitur akan disesuaikan dengan implementasi aplikasi yang sedang dikembangkan.*

---

## 🛠️ Teknologi yang Digunakan

| Teknologi | Kegunaan |
|---|---|
| Laravel 10 | Backend Framework |
| React.js | Frontend Library |
| Inertia.js | Integrasi Laravel dan React |
| Tailwind CSS 3 | Styling dan UI |
| MySQL | Database |
| Vite | Build Tool |
| Lucide Icons | Ikon antarmuka |
| Plus Jakarta Sans | Tipografi UI |

---

## 🎨 Design System

Aplikasi menggunakan konsep **Minimalist Corporate SaaS** dengan kombinasi warna yang terinspirasi dari karakteristik kopi.

| Elemen | Warna | Kode |
|---|---|---|
| Primary | Espresso | `#3D2418` |
| Secondary | Caramel | `#A66B45` |
| Background | Warm White | `#FAF9F6` |
| Surface | White | `#FFFFFF` |
| Accent | Cream | `#F5EFE6` |
| Border | Soft Gray | `#E5E2DE` |

**Typography:**
- Plus Jakarta Sans — Antarmuka aplikasi.
- Spline Sans Mono — Kode dan identifikasi data.

---

## 💻 Persyaratan Sistem

Pastikan perangkat telah memiliki:

- PHP 8.1 atau lebih baru.
- Composer.
- Node.js dan NPM.
- MySQL.
- Git.

---

## 🚀 Instalasi dan Menjalankan Project

### 1. Clone Repository

```bash
git clone https://github.com/USERNAME/kopi-jago-keliling.git
```

### 2. Masuk ke Folder Project

```bash
cd kopi-jago-keliling
```

### 3. Install Dependencies Laravel

```bash
composer install
```

### 4. Install Dependencies Frontend

```bash
npm install
```

### 5. Konfigurasi Environment

Salin file `.env.example` menjadi `.env`.

```bash
cp .env.example .env
```

Untuk Windows CMD:

```cmd
copy .env.example .env
```

### 6. Generate Application Key

```bash
php artisan key:generate
```

### 7. Konfigurasi Database

Buat database MySQL, kemudian sesuaikan konfigurasi pada file `.env`.

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=kopi_jago_keliling
DB_USERNAME=root
DB_PASSWORD=
```

### 8. Jalankan Migration

```bash
php artisan migrate
```

### 9. Jalankan Aplikasi

Buka dua terminal.

**Terminal 1 — Laravel**

```bash
php artisan serve
```

**Terminal 2 — Vite**

```bash
npm run dev
```

Buka aplikasi melalui browser:

```text
http://127.0.0.1:8000
```

---

## 📂 Struktur Project

```text
kopi-jago-keliling/
├── app/
│   ├── Http/
│   └── Models/
├── bootstrap/
├── config/
├── database/
│   ├── migrations/
│   └── seeders/
├── public/
├── resources/
│   ├── css/
│   └── js/
│       ├── Components/
│       ├── Layouts/
│       └── Pages/
├── routes/
│   └── web.php
├── storage/
├── tests/
├── .env.example
├── artisan
├── composer.json
├── package.json
└── vite.config.js
```

---

## 📸 Preview Aplikasi

Screenshot aplikasi akan ditambahkan setelah pengembangan antarmuka selesai.

---

## 🗺️ Roadmap Pengembangan

- [x] Inisialisasi project Laravel.
- [x] Integrasi React dan Inertia.js.
- [x] Konfigurasi Tailwind CSS.
- [ ] Pengembangan dashboard utama.
- [ ] Pengembangan manajemen produk.
- [ ] Pengembangan manajemen kategori.
- [ ] Pengembangan manajemen transaksi.
- [ ] Pengembangan manajemen pengguna.
- [ ] Pengujian sistem.
- [ ] Deployment aplikasi.

---

## 👨‍💻 Developer

**Kopi Jago Keliling**

Project pengembangan aplikasi pengelolaan bisnis kopi keliling berbasis web.

---

## 📄 License

Project ini dikembangkan untuk kebutuhan pengembangan dan pengelolaan bisnis Kopi Jago Keliling.

---

<p align="center">
  ☕ <strong>Kopi Jago Keliling</strong><br>
  <i>Bringing Coffee Closer to You.</i>
</p>
