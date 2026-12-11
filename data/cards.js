export const MEMO_DECK_CONFIG = [
  { id: "kpi_up", count: 2, title: "Kenaikan KPI Mendadak", text: "Performa melampaui target! +1 Token KPI.", image: "" },
  { id: "reimburse", count: 1, title: "Reimburse Perjalanan Cair", text: "Terima Rp 5 Jt dari Pak Boss M.", image: "" },
  { id: "sp1", count: 2, title: "Dipanggil Pak Boss M", text: "Langsung masuk Ruang Evaluasi / SP1 (hangus 1 KPI jika punya).", image: "" },
  { id: "req_change", count: 1, title: "Request Perubahan Mendadak", text: "Pak Boss M ubah alur proyek! +1 Pendingan Teknis (BA kebal).", image: "" },
  { id: "overload", count: 2, title: "Kerjaan Nambah Mulu", text: "Beban kerja menumpuk! Selama 2 giliran berikutnya kamu hanya bisa melempar 1 dadu.", image: "" },
  { id: "no_po", count: 2, title: "Belum Nerima PO dari Klien", text: "Semua pemain dilarang upgrade ke UAT/Prod selama 2 putaran!", image: "" },
  { id: "backing", count: 2, title: "Backing Orang Dalam", text: "Simpan kartu ini untuk bebas dari Ruang Evaluasi / SP1 kapan saja.", image: "" },
  { id: "goto_start", count: 2, title: "Proyek Titipan Klien VIP", text: "Maju langsung ke petak START dan klaim Payroll!", image: "" },
  { id: "meeting", count: 2, title: "Meeting Mendadak Pak Boss M", text: "Gaji pemain berikutnya yang lewat START ditahan sampai melewati Petak 20 (WFC)!", image: "" },
  { id: "promo", count: 1, title: "Apresiasi Townhall Tahunan", text: "Langsung naik 1 Tingkat Karier! (Bonus Rp 8 Jt jika Legend).", image: "" },
  { id: "demo", count: 1, title: "Restrukturisasi & Demosi", text: "Turun 1 Tingkat Karier! (Legend & Freelance kebal).", image: "" },
  { id: "thr", count: 1, title: "THR & Bonus Akhir Tahun", text: "Terima Rp 10 Jt dari Pak Boss M!", image: "" },
  { id: "grant", count: 1, title: "Dana Hibah Inovasi", text: "Upgrade gratis 1 fase SDLC pada salah satu asetmu!", image: "" }
];

export const TICKET_DECK_CONFIG = [
  { id: "bug_high", count: 3, title: "Deploy Jumat Sore", text: "Pasang 1 Bug di proyekmu dengan nilai sewa tertinggi.", image: "" },
  { id: "hotfix", count: 3, title: "Hotfix Berhasil!", text: "Hapus gratis 1 Bug atau 1 Pendingan Teknis milikmu.", image: "" },
  { id: "urgent", count: 2, title: "Komplain Klien VIP", text: "Bayar denda SLA Rp 4 Jt (Support Engineer kebal).", image: "" },
  { id: "deadline", count: 2, title: "Deadline Dimajukan Sepihak", text: "+1 Pendingan Teknis, tapi dapat lembur Rp 4 Jt.", image: "" },
  { id: "escalate", count: 2, title: "Lempar Tiket Eskalasi", text: "Tempelkan 1 Bug ke aset lawan secara acak.", image: "" },
  { id: "ddos", count: 2, title: "Serangan DDoS & Traffic", text: "Bayar biaya cloud Rp 1,5 Jt per aset proyek yang kamu miliki.", image: "" },
  { id: "pentest", count: 2, title: "Penetration Test Gagal", text: "Bayar Rp 3 Jt patching atau kena 1 Bug di proyekmu.", image: "" },
  { id: "zerobug", count: 1, title: "Zero-Bug Release!", text: "Terima bonus Rp 5 Jt + 1 Token KPI!", image: "" },
  { id: "refactor_all", count: 1, title: "Refactoring Codebase", text: "Hapus hingga 2 token Pendingan Teknis gratis!", image: "" },
  { id: "warroom", count: 1, title: "War Room Tengah Malam", text: "Semua pemain lain membayar Rp 2 Jt kepadamu!", image: "" },
  { id: "rollback", count: 1, title: "Rollback Database Darurat", text: "1 asetmu yang sudah di-upgrade turun 1 fase SDLC.", image: "" }
];

// Helper otomatis mengembangkan kartu sesuai jumlah salinan (count) menjadi array 20 kartu
export function buildDeck(deckConfig) {
  const result = [];
  deckConfig.forEach(item => {
    for (let i = 0; i < item.count; i++) {
      result.push({ ...item });
    }
  });
  return result;
}