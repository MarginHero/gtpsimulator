# 🏢 GTP Simulator — Corporate IT Multiplayer Board Game

**GTP Simulator** adalah *board game* satir korporat bertema dunia IT berbasis web (*turn-based*) yang dapat dimainkan secara *multiplayer* langsung dari browser HP atau laptop tanpa memerlukan server *backend* maupun database (menggunakan koneksi **Peer-to-Peer WebRTC** via **PeerJS**).

---

## 📁 Struktur Folder & Fungsi Tiap File

```text
gtp-simulator/
├── index.html               # Kerangka antarmuka utama (Lobby P2P, Papan 40 Petak, Panel Pemain, & Modal)
├── README.md                # Dokumentasi arsitektur proyek & panduan pengembangan
├── css/
│   └── style.css            # Styling tata letak papan 11x11, responsif mobile, warna grup SDLC, & gambar aset
├── data/
│   ├── config.js            # Master data 6 Profesi, 4 Jenjang Karier, warna grup, dan konfigurasi 40 Petak
│   └── cards.js             # Daftar 20 Kartu Memo Pak Boss M & 20 Kartu Ticket Operasional beserta pembangun dek
├── js/
│   ├── main.js              # Pengendali tampilan (UI Renderer), event listener tombol, & modal interaktif
│   ├── network.js           # Manajemen koneksi P2P Multiplayer (Host membuat room, Client bergabung & sinkronisasi)
│   ├── engine.js            # Mesin inti aturan permainan (dadu, Payroll, cicilan, kasbon, audit teknis, End-Game)
│   ├── actions.js           # Penanganan seluruh aksi keputusan pemain (beli tunai/kredit, takeover, upgrade, skill)
│   └── cardEffects.js       # Kumpulan fungsi efek dari setiap kartu Memo Pak Boss M & Ticket Operasional
└── assets/                  # Direktori opsional untuk menampung gambar kustom (papan, kartu, avatar profesi)
    ├── board/
    ├── cards/
    └── roles/
