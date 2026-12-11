export const ROLES = {
  fullstack: {
    name: "Senior Full Stack Dev", baseSalary: 14, color: "#3b82f6",
    image: "", // Contoh nanti: "./assets/roles/fullstack.png"
    desc: "Passive (One-Man Army): Upgrade aset hingga UAT tanpa 1 set warna. Active: Lempar dadu 2x pilih salah satu (pilihan ke-2 +1 Pendingan Teknis)."
  },
  techlead: {
    name: "Tech Lead", baseSalary: 15, color: "#8b5cf6",
    image: "",
    desc: "Passive (Code Review): Biaya upgrade proyek -20%. Active: Hapus 1 Bug atau 1 Pendingan Teknis secara gratis."
  },
  support: {
    name: "Support Engineer", baseSalary: 11, color: "#10b981",
    image: "",
    desc: "Passive (Firefighter): Hotfix Bug diskon 50% (Rp 1,5 Jt) & kebal komplain tiket urgent. Active: Pindahkan/pasang 1 Bug ke aset lawan."
  },
  qa: {
    name: "QA Lead", baseSalary: 12, color: "#f59e0b",
    image: "",
    desc: "Passive (Bug Bounty): Mendarat di aset lawan ber-Bug gratis sewa + dapat Rp 3 Jt (Bug hilang). Active: Pasang 1 Bug di aset lawan pilihan."
  },
  pm: {
    name: "Project Manager (PM)", baseSalary: 13, color: "#ec4899",
    image: "",
    desc: "Passive (Client Negotiation): +Rp 2 Jt tiap mendarat di aset sendiri. Active: Tarik tunjangan anggaran Rp 5 Jt dari Pak Boss M."
  },
  ba: {
    name: "Business Analyst (BA)", baseSalary: 12, color: "#06b6d4",
    image: "",
    desc: "Passive (Scope Control): Cashback 15% saat beli tunai aset baru & kebal revisi mendadak. Active: Diskon 50% sewa saat mendarat di aset lawan."
  }
};

export const CAREERS = [
  { level: 1, name: "Freelance", mult: 0.5 },
  { level: 2, name: "Kontrak (PKWT)", mult: 0.75 },
  { level: 3, name: "Pegawai Tetap (PKWTT)", mult: 1.0 },
  { level: 4, name: "Legend / Kepala Suku", mult: 1.0 }
];

export const GROUP_COLORS = {
  brown: "#78350f", lightblue: "#38bdf8", pink: "#f472b6", orange: "#fb923c",
  red: "#ef4444", yellow: "#eab308", green: "#22c55e", darkblue: "#1d4ed8",
  infra: "#64748b", util: "#14b8a6"
};

export const BOARD_TEMPLATE = [
  { id: 0, type: "start", name: "START: Payroll & Review", image: "" },
  { id: 1, type: "prop", group: "brown", name: "Maint. Web Compro", price: 6, upg: 4, rent: [0.5, 2, 6, 18], image: "" },
  { id: 2, type: "ticket", name: "Ticket Operasional", image: "" },
  { id: 3, type: "prop", group: "brown", name: "Landing Page Event", price: 6, upg: 4, rent: [0.5, 2, 6, 18], image: "" },
  { id: 4, type: "tax", name: "Potongan BPJS & PPh21", amount: 5, image: "" },
  { id: 5, type: "infra", group: "infra", name: "Server VPS Lokal", price: 15, image: "" },
  { id: 6, type: "prop", group: "lightblue", name: "Bot Absensi Telegram", price: 10, upg: 4, rent: [1, 3, 9, 25], image: "" },
  { id: 7, type: "memo", name: "Memo Pak Boss M", image: "" },
  { id: 8, type: "prop", group: "lightblue", name: "Internal HRIS Tools", price: 10, upg: 4, rent: [1, 3, 9, 25], image: "" },
  { id: 9, type: "prop", group: "lightblue", name: "Dashboard Monitoring", price: 12, upg: 4, rent: [1.5, 4, 11, 30], image: "" },
  { id: 10, type: "eval", name: "Ruang Evaluasi / SP1", image: "" },
  { id: 11, type: "prop", group: "pink", name: "Mobile App Koperasi", price: 14, upg: 7, rent: [1.5, 5, 14, 35], image: "" },
  { id: 12, type: "util", group: "util", name: "Internet Dedicated", price: 12, image: "" },
  { id: 13, type: "prop", group: "pink", name: "Inventory Gudang", price: 14, upg: 7, rent: [1.5, 5, 14, 35], image: "" },
  { id: 14, type: "prop", group: "pink", name: "Booking Ruang Meeting", price: 16, upg: 7, rent: [2, 6, 16, 40], image: "" },
  { id: 15, type: "infra", group: "infra", name: "Cloud AWS / GCP", price: 15, image: "" },
  { id: 16, type: "prop", group: "orange", name: "POS Kasir Retail", price: 18, upg: 7, rent: [2, 7, 18, 45], image: "" },
  { id: 17, type: "ticket", name: "Ticket Operasional", image: "" },
  { id: 18, type: "prop", group: "orange", name: "Ticketing & Helpdesk", price: 18, upg: 7, rent: [2, 7, 18, 45], image: "" },
  { id: 19, type: "prop", group: "orange", name: "CRM Sales & Marketing", price: 20, upg: 7, rent: [2.5, 8, 20, 50], image: "" },
  { id: 20, type: "wfc", name: "WFC / Cuti Bersama", image: "" },
  { id: 21, type: "prop", group: "red", name: "E-Commerce B2B", price: 22, upg: 10, rent: [2.5, 9, 24, 55], image: "" },
  { id: 22, type: "memo", name: "Memo Pak Boss M", image: "" },
  { id: 23, type: "prop", group: "red", name: "Payment Gateway", price: 22, upg: 10, rent: [2.5, 9, 24, 55], image: "" },
  { id: 24, type: "prop", group: "red", name: "ERP Manufaktur", price: 24, upg: 10, rent: [3, 10, 26, 60], image: "" },
  { id: 25, type: "infra", group: "infra", name: "CI/CD & Kubernetes", price: 15, image: "" },
  { id: 26, type: "prop", group: "yellow", name: "Fleet & Logistic App", price: 26, upg: 10, rent: [3, 11, 28, 65], image: "" },
  { id: 27, type: "prop", group: "yellow", name: "Mobile Banking", price: 26, upg: 10, rent: [3, 11, 28, 65], image: "" },
  { id: 28, type: "util", group: "util", name: "AI Copilot & Cloud DB", price: 12, image: "" },
  { id: 29, type: "prop", group: "yellow", name: "Remittance & Trade Fin", price: 28, upg: 10, rent: [3.5, 12, 30, 70], image: "" },
  { id: 30, type: "gotoeval", name: "DROP TABLE DI PROD!", image: "" },
  { id: 31, type: "prop", group: "green", name: "Switching Nasional", price: 30, upg: 14, rent: [4, 13, 34, 75], image: "" },
  { id: 32, type: "prop", group: "green", name: "Smart City Pemerintah", price: 30, upg: 14, rent: [4, 13, 34, 75], image: "" },
  { id: 33, type: "ticket", name: "Ticket Operasional", image: "" },
  { id: 34, type: "prop", group: "green", name: "Core Banking Enterprise", price: 32, upg: 14, rent: [4.5, 14, 36, 80], image: "" },
  { id: 35, type: "infra", group: "infra", name: "Data Center Tier-4", price: 15, image: "" },
  { id: 36, type: "memo", name: "Memo Pak Boss M", image: "" },
  { id: 37, type: "prop", group: "darkblue", name: "Proyek Strategis Nas.", price: 35, upg: 14, rent: [5, 16, 40, 90], image: "" },
  { id: 38, type: "audit", name: "Audit Efisiensi Boss M", image: "" },
  { id: 39, type: "prop", group: "darkblue", name: "Core Monopoli GTP", price: 40, upg: 14, rent: [6, 18, 45, 100], image: "" }
];