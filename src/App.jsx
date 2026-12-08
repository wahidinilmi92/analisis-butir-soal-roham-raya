import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  FileSpreadsheet,
  Users,
  BarChart3,
  Printer,
  Plus,
  Trash2,
  RotateCcw,
  Download,
  Upload,
  CheckCircle2,
  Award,
  BookOpen,
  Calculator,
  Search,
  Info,
  HelpCircle,
  X,
  LayoutDashboard,
  ArrowLeft,
  Copy,
  FolderPlus,
  Calendar,
  Check,
  ChevronDown,
  Sparkles,
  FileJson,
  AlertCircle,
  LogIn,
  LogOut,
  UserPlus,
  ShieldCheck,
  KeyRound,
  Eye,
  EyeOff,
  UserCog,
  Lock,
  FileDown,
  FileUp,
  Tag
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

// ============================================================================
// KONSTANTA & VERSI APLIKASI (V.1.1)
// ============================================================================
const APP_VERSION = 'V.1.1';
const STORAGE_KEY_PREFIX = 'analisis_butir_soal_guru_v4_';
const LEGACY_STORAGE_KEY = 'analisis_butir_soal_multi_mapel_v3';
const AUTH_STORAGE_KEY = 'analisis_butir_soal_auth_v2';
const ADMIN_CREDENTIALS = {
  username: 'admin',
  password: 'admin123',
  nama: 'Administrator Tim IT',
};

const DEFAULT_TEACHER_MAYA_ID = 'guru-maya-roham';

const INITIAL_TEACHERS = [
  {
    id: DEFAULT_TEACHER_MAYA_ID,
    username: 'maya',
    nip: '199101012024212075',
    namaGuru: 'Maya Martini, S.Pd',
    namaSekolah: 'SDN ROHAM RAYA',
    kepalaSekolah: 'Murni Sitanggang, S.Pd',
    nipKepalaSekolah: '196902202007012014',
    tempatTtd: 'Roham Raya',
    password: '123',
    role: 'Guru Kelas I',
  },
];

function getTeacherStorageKey(teacherId) {
  return `${STORAGE_KEY_PREFIX}${teacherId}`;
}

const CLASS_LEVEL_OPTIONS = ['1', '2', '3', '4', '5', '6'];
const SEMESTER_OPTIONS = ['1', '2'];
const ACADEMIC_YEAR_OPTIONS = [
  '2024/2025',
  '2025/2026',
  '2026/2027',
  '2027/2028',
  '2028/2029',
  '2029/2030',
  '2030/2031',
  '2031/2032',
  '2032/2033',
  '2033/2034',
  '2034/2035',
  '2035/2036',
];

function formatKelasSemesterLabel(kelas, semester) {
  const k = String(kelas || '1').trim();
  const s = String(semester || '1').trim();
  if (k.toLowerCase().includes('kelas') || k.includes('/')) {
    return k;
  }
  return `Kelas ${k} / Semester ${s}`;
}

function formatIndonesianDate(isoDateStr) {
  if (!isoDateStr) return '';
  const parts = isoDateStr.split('-');
  if (parts.length !== 3) return isoDateStr;
  const bulan = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const monthIdx = parseInt(parts[1], 10) - 1;
  if (monthIdx < 0 || monthIdx > 11) return isoDateStr;
  return `${parts[2]} ${bulan[monthIdx]} ${parts[0]}`;
}

function parseKelasSemesterValue(rawValue) {
  const val = String(rawValue || '').trim();
  const kelasMatch = val.match(/(?:kelas\s*)?([1-6])/i);
  const semesterMatch = val.match(/(?:semester\s*|\/\s*|[ivx]+\s*\/\s*)([12])\b/i);
  let semester = semesterMatch ? semesterMatch[1] : '';
  if (!semester && /\bII\b/i.test(val)) semester = '2';
  if (!semester && /\bI\b/i.test(val)) semester = '1';
  return {
    kelas: kelasMatch ? kelasMatch[1] : '1',
    semester: semester || '1',
  };
}

const DEFAULT_PACKAGE_ID = 'pkg-bahasa-banjar-psat-2026';

const INITIAL_PACKAGES = [
  {
    id: DEFAULT_PACKAGE_ID,
    teacherId: DEFAULT_TEACHER_MAYA_ID,
    updatedAt: '2026-06-08T10:00:00.000Z',
    metadata: {
      namaSekolah: 'SDN ROHAM RAYA',
      mataPelajaran: 'BAHASA BANJAR',
      kelasTingkat: '1',
      semester: '2',
      kelasSemester: 'Kelas 1 / Semester 2',
      tahunPelajaran: '2025/2026',
      namaTes: 'PSAT',
      tanggalTes: '2026-06-08',
      kompetensiDasar:
        'Memahami kosakata, ungkapan sapaan, dan cerita rakyat sederhana dalam Bahasa Banjar',
      namaPengajar: 'Maya Martini, S.Pd',
      nipPengajar: '199101012024212075',
      kepalaSekolah: 'Murni Sitanggang, S.Pd',
      nipKepalaSekolah: '196902202007012014',
      tempatTtd: 'Roham Raya',
      tanggalTtd: '08 Juni 2026',
    },
    config: {
      kunciJawaban: 'AAABBBABBAABBABABABA',
      jumlahOpsi: 2,
      skorBenar: 5,
      skorSalah: 0,
      skalaNilai: 100,
      kkm: 60,
      jumlahUraian: 0,
      bobotUraian: [10, 10, 10, 10, 10],
    },
    students: [
      { id: 1, nama: 'Ahmad Husayni', jk: 'L', jawabanPG: 'ABABABABABABAABABABA', skorUraian: [0, 0, 0, 0, 0] },
      { id: 2, nama: 'Ahmad Naufal Ramadhan', jk: 'L', jawabanPG: 'BABABABABABABABABABA', skorUraian: [0, 0, 0, 0, 0] },
      { id: 3, nama: 'Aulia Reyhana Zema', jk: 'P', jawabanPG: 'AABBBBABBBABBABABABA', skorUraian: [0, 0, 0, 0, 0] },
      { id: 4, nama: 'Auren Qanita Mahya', jk: 'P', jawabanPG: 'AAABBBBABBAABABABABA', skorUraian: [0, 0, 0, 0, 0] },
      { id: 5, nama: 'Elvan Altezza', jk: 'L', jawabanPG: 'ABABABAABBABAABAAABA', skorUraian: [0, 0, 0, 0, 0] },
      { id: 6, nama: 'Hana Humaira', jk: 'P', jawabanPG: 'AAAABBAABAAABABBBABA', skorUraian: [0, 0, 0, 0, 0] },
      { id: 7, nama: 'Karla Julyani', jk: 'P', jawabanPG: 'AAABBBABBAAABABBBABA', skorUraian: [0, 0, 0, 0, 0] },
      { id: 8, nama: 'Mariya', jk: 'P', jawabanPG: 'BABBBBABBBABBABABAAA', skorUraian: [0, 0, 0, 0, 0] },
      { id: 9, nama: 'Muhamaad Faiz', jk: 'L', jawabanPG: 'AAAAAAAAAAAAAAAAAAAA', skorUraian: [0, 0, 0, 0, 0] },
      { id: 10, nama: 'Muknis Al Mukarim', jk: 'L', jawabanPG: 'BBABBBABBABBBBBABBBA', skorUraian: [0, 0, 0, 0, 0] },
      { id: 11, nama: 'Nor Azizah', jk: 'P', jawabanPG: 'ABABBBABABBABABBABBA', skorUraian: [0, 0, 0, 0, 0] },
      { id: 12, nama: 'Siti Nur Latipah', jk: 'P', jawabanPG: 'AAABBBABBAABBBBABABA', skorUraian: [0, 0, 0, 0, 0] },
      { id: 13, nama: 'Sheza Khirani Putri', jk: 'P', jawabanPG: 'AAABBBAABAABBABABABA', skorUraian: [0, 0, 0, 0, 0] },
      { id: 14, nama: 'Muhammad Yusuf', jk: 'L', jawabanPG: 'BBBABBBBBBABBAABBBAB', skorUraian: [0, 0, 0, 0, 0] },
      { id: 15, nama: 'Gusti Umar Hasan', jk: 'L', jawabanPG: 'ABABABABABBABABABABA', skorUraian: [0, 0, 0, 0, 0] },
    ],
  },
];

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

// ============================================================================
// KOMPONEN ILUSTRASI BANNER SEKOLAH (SDN ROHAM RAYA) UNTUK HALAMAN LOGIN
// ============================================================================
function SchoolHeroIllustration() {
  return (
    <div className="relative w-full h-full min-h-[340px] bg-gradient-to-b from-[#0066e6] via-[#1289f8] to-[#5ec2ff] flex flex-col justify-between overflow-hidden select-none text-white">
      {/* Awan Latar Belakang */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox="0 0 600 620"
        preserveAspectRatio="xMidYMid slice"
      >
        {/* Awan Kiri & Kanan */}
        <g fill="#ffffff" opacity="0.88">
          <circle cx="65" cy="245" r="32" />
          <circle cx="95" cy="235" r="40" />
          <circle cx="132" cy="248" r="28" />
          <rect x="65" y="245" width="67" height="32" />

          <circle cx="465" cy="238" r="28" />
          <circle cx="498" cy="226" r="42" />
          <circle cx="536" cy="240" r="30" />
          <rect x="465" y="238" width="71" height="32" />
        </g>

        {/* Pepohonan Hijau di Samping Sekolah */}
        <g fill="#2d9e44">
          <circle cx="48" cy="370" r="46" />
          <circle cx="98" cy="382" r="38" />
          <circle cx="505" cy="382" r="38" />
          <circle cx="552" cy="368" r="46" />
        </g>
        <g fill="#45b854">
          <circle cx="42" cy="358" r="32" />
          <circle cx="555" cy="358" r="32" />
        </g>

        {/* Gedung Sekolah SDN Roham Raya */}
        <g>
          {/* Atap Sayap Kiri & Kanan */}
          <polygon points="85,365 130,318 470,318 515,365" fill="#e86424" />
          <polygon points="85,365 130,318 470,318 515,365" fill="none" stroke="#c24914" strokeWidth="3" />

          {/* Dinding Utama Gedung */}
          <rect x="105" y="365" width="390" height="92" fill="#ffe6a3" stroke="#d9b466" strokeWidth="2" />

          {/* Jendela Kiri */}
          <rect x="132" y="384" width="36" height="44" rx="2" fill="#3a86c9" stroke="#9e5a24" strokeWidth="4" />
          <line x1="150" y1="384" x2="150" y2="428" stroke="#9e5a24" strokeWidth="3" />
          <line x1="132" y1="406" x2="168" y2="406" stroke="#9e5a24" strokeWidth="3" />

          <rect x="184" y="384" width="36" height="44" rx="2" fill="#3a86c9" stroke="#9e5a24" strokeWidth="4" />
          <line x1="202" y1="384" x2="202" y2="428" stroke="#9e5a24" strokeWidth="3" />
          <line x1="184" y1="406" x2="220" y2="406" stroke="#9e5a24" strokeWidth="3" />

          {/* Jendela Kanan */}
          <rect x="380" y="384" width="36" height="44" rx="2" fill="#3a86c9" stroke="#9e5a24" strokeWidth="4" />
          <line x1="398" y1="384" x2="398" y2="428" stroke="#9e5a24" strokeWidth="3" />
          <line x1="380" y1="406" x2="416" y2="406" stroke="#9e5a24" strokeWidth="3" />

          <rect x="432" y="384" width="36" height="44" rx="2" fill="#3a86c9" stroke="#9e5a24" strokeWidth="4" />
          <line x1="450" y1="384" x2="450" y2="428" stroke="#9e5a24" strokeWidth="3" />
          <line x1="432" y1="406" x2="468" y2="406" stroke="#9e5a24" strokeWidth="3" />

          {/* Teras Tengah & Segitiga Atap Tengah */}
          <polygon points="232,368 300,310 368,368" fill="#f7a825" stroke="#c24914" strokeWidth="4" />
          <circle cx="300" cy="345" r="13" fill="#ffffff" stroke="#9e5a24" strokeWidth="3" />
          <line x1="300" y1="345" x2="300" y2="337" stroke="#334155" strokeWidth="2" />
          <line x1="300" y1="345" x2="306" y2="345" stroke="#334155" strokeWidth="2" />

          {/* Pintu Utama */}
          <rect x="246" y="368" width="108" height="89" fill="#fff0c2" />
          <rect x="268" y="392" width="64" height="65" fill="#7c431d" stroke="#52290e" strokeWidth="3" />
          <line x1="300" y1="392" x2="300" y2="457" stroke="#52290e" strokeWidth="3" />
        </g>

        {/* Halaman Rumput Hijau */}
        <rect x="0" y="455" width="600" height="165" fill="#4ab83b" />
        <path d="M 0,468 Q 150,455 300,468 T 600,468 L 600,620 L 0,620 Z" fill="#5cc944" />

        {/* Jalan Setapak ke Pintu Sekolah */}
        <polygon points="255,455 345,455 415,595 185,595" fill="#edd3a3" />

        {/* Tiang Bendera & Bendera Merah Putih */}
        <rect x="298" y="255" width="4" height="218" fill="#cbd5e1" />
        <circle cx="300" cy="253" r="5" fill="#facc15" />
        <path d="M 302,260 Q 325,254 348,262 L 348,278 Q 325,270 302,278 Z" fill="#dc2626" />
        <path d="M 302,278 Q 325,270 348,278 L 348,294 Q 325,286 302,294 Z" fill="#ffffff" />

        {/* Semak Bunga Kiri & Kanan */}
        <g>
          <ellipse cx="62" cy="512" rx="58" ry="26" fill="#2f8e36" />
          <circle cx="35" cy="505" r="5" fill="#facc15" />
          <circle cx="62" cy="498" r="5" fill="#f43f5e" />
          <circle cx="88" cy="508" r="5" fill="#fb923c" />

          <ellipse cx="538" cy="512" rx="58" ry="26" fill="#2f8e36" />
          <circle cx="512" cy="508" r="5" fill="#facc15" />
          <circle cx="538" cy="498" r="5" fill="#f43f5e" />
          <circle cx="565" cy="505" r="5" fill="#fb923c" />
        </g>

        {/* Karakter Siswa SD Putra (Seragam Merah Putih Semangat) */}
        <g transform="translate(132, 345)">
          {/* Tas Ransel Biru */}
          <rect x="18" y="88" width="64" height="58" rx="14" fill="#1d4ed8" />
          {/* Lengan Kiri Mengangkat Tangan */}
          <path d="M 28,95 L 8,56 L 24,48 L 40,86 Z" fill="#ffffff" />
          <circle cx="14" cy="46" r="11" fill="#f8c9a8" />
          {/* Lengan Kanan */}
          <path d="M 74,95 L 92,118 L 78,128 L 62,104 Z" fill="#ffffff" />
          <circle cx="86" cy="124" r="10" fill="#f8c9a8" />
          {/* Kemeja Putih & Dasi Merah */}
          <rect x="28" y="86" width="46" height="54" rx="8" fill="#ffffff" />
          <polygon points="51,88 45,122 51,130 57,122" fill="#dc2626" />
          {/* Celana Merah SD */}
          <rect x="28" y="136" width="46" height="36" rx="6" fill="#dc2626" />
          <rect x="28" y="135" width="46" height="6" fill="#1e293b" />
          {/* Kaki & Sepatu Hitam */}
          <rect x="33" y="172" width="12" height="22" fill="#f8c9a8" />
          <rect x="57" y="172" width="12" height="22" fill="#f8c9a8" />
          <rect x="33" y="186" width="12" height="10" fill="#ffffff" />
          <rect x="57" y="186" width="12" height="10" fill="#ffffff" />
          <ellipse cx="37" cy="200" rx="14" ry="8" fill="#1e293b" />
          <ellipse cx="65" cy="200" rx="14" ry="8" fill="#1e293b" />
          {/* Kepala & Wajah Ceria */}
          <circle cx="51" cy="52" r="34" fill="#f8c9a8" />
          <path d="M 17,48 C 17,16 85,16 85,48 C 78,30 62,28 51,33 C 40,28 24,30 17,48 Z" fill="#4a2c18" />
          <circle cx="39" cy="52" r="4.5" fill="#1e293b" />
          <circle cx="63" cy="52" r="4.5" fill="#1e293b" />
          <circle cx="40.5" cy="50.5" r="1.5" fill="#ffffff" />
          <circle cx="64.5" cy="50.5" r="1.5" fill="#ffffff" />
          <path d="M 41,64 Q 51,76 61,64 Z" fill="#e11d48" />
        </g>

        {/* Karakter Siswi SD Putri Berhijab (Seragam Merah Putih Semangat) */}
        <g transform="translate(362, 345)">
          {/* Tas Ransel Pink */}
          <rect x="20" y="90" width="62" height="56" rx="14" fill="#ec4899" />
          {/* Lengan Kiri */}
          <path d="M 28,96 L 10,120 L 24,130 L 40,104 Z" fill="#ffffff" />
          <circle cx="15" cy="126" r="10" fill="#f8c9a8" />
          {/* Lengan Kanan Mengangkat Tangan */}
          <path d="M 74,95 L 94,56 L 78,48 L 62,86 Z" fill="#ffffff" />
          <circle cx="88" cy="46" r="11" fill="#f8c9a8" />
          {/* Kemeja Putih & Dasi Merah */}
          <rect x="28" y="88" width="46" height="50" rx="8" fill="#ffffff" />
          <polygon points="51,90 45,120 51,128 57,120" fill="#dc2626" />
          {/* Rok Merah SD */}
          <polygon points="28,136 74,136 82,178 20,178" fill="#dc2626" />
          <rect x="28" y="135" width="46" height="6" fill="#1e293b" />
          {/* Kaki & Sepatu Hitam */}
          <rect x="35" y="178" width="11" height="18" fill="#f8c9a8" />
          <rect x="56" y="178" width="11" height="18" fill="#f8c9a8" />
          <rect x="35" y="188" width="11" height="9" fill="#ffffff" />
          <rect x="56" y="188" width="11" height="9" fill="#ffffff" />
          <ellipse cx="39" cy="200" rx="13" ry="8" fill="#1e293b" />
          <ellipse cx="63" cy="200" rx="13" ry="8" fill="#1e293b" />
          {/* Hijab Putih */}
          <path d="M 14,54 C 14,12 88,12 88,54 L 84,96 Q 51,106 18,96 Z" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2" />
          {/* Wajah Ceria */}
          <circle cx="51" cy="54" r="28" fill="#f8c9a8" />
          <circle cx="40" cy="53" r="4.2" fill="#1e293b" />
          <circle cx="62" cy="53" r="4.2" fill="#1e293b" />
          <circle cx="41.5" cy="51.5" r="1.5" fill="#ffffff" />
          <circle cx="63.5" cy="51.5" r="1.5" fill="#ffffff" />
          <path d="M 42,64 Q 51,75 60,64 Z" fill="#e11d48" />
        </g>

        {/* Pita Gelombang Kuning & Biru Tua di Bagian Bawah */}
        <path d="M 0,565 Q 160,535 320,575 T 600,565 L 600,620 L 0,620 Z" fill="#facc15" />
        <path d="M 0,582 Q 160,552 320,590 T 600,580 L 600,620 L 0,620 Z" fill="#0055cc" />
      </svg>

      {/* Konten Atas: Lambang Segilima & Judul SDN Roham Raya */}
      <div className="relative z-10 px-6 pt-6 pb-4 text-center flex flex-col items-center">
        {/* Emblem Segilima Sekolah */}
        <div className="w-24 h-24 mb-2 drop-shadow-md">
          <svg viewBox="0 0 120 120" className="w-full h-full">
            <polygon
              points="60,6 112,44 92,108 28,108 8,44"
              fill="#38bdf8"
              stroke="#dc2626"
              strokeWidth="6"
            />
            <text
              x="60"
              y="32"
              textAnchor="middle"
              fill="#0f172a"
              fontSize="7.2"
              fontWeight="800"
            >
              SD NEGERI ROHAM RAYA
            </text>
            {/* Buku Terbuka & Tunas */}
            <path d="M 36,68 Q 48,62 60,68 Q 72,62 84,68 L 84,84 Q 72,78 60,84 Q 48,78 36,84 Z" fill="#ffffff" stroke="#15803d" strokeWidth="2" />
            <line x1="60" y1="66" x2="60" y2="42" stroke="#15803d" strokeWidth="3.5" />
            <ellipse cx="52" cy="48" rx="8" ry="4.5" transform="rotate(-25 52 48)" fill="#16a34a" />
            <ellipse cx="68" cy="48" rx="8" ry="4.5" transform="rotate(25 68 48)" fill="#16a34a" />
            <ellipse cx="60" cy="39" rx="5" ry="7" fill="#22c55e" />
            {/* Padi & Kapas */}
            <path d="M 32,86 Q 24,68 34,50" fill="none" stroke="#facc15" strokeWidth="3" strokeDasharray="4,2" />
            <path d="M 88,86 Q 96,68 86,50" fill="none" stroke="#ffffff" strokeWidth="3" strokeDasharray="4,2" />
            <text
              x="60"
              y="101"
              textAnchor="middle"
              fill="#0f172a"
              fontSize="7"
              fontWeight="800"
            >
              KEC. WANARAYA
            </text>
          </svg>
        </div>

        {/* Garis Kuning Horizontal */}
        <div className="w-full max-w-xs h-1 bg-yellow-300 rounded-full mb-3 shadow-2xs" />

        <h2
          className="text-2xl sm:text-3xl font-black tracking-tight text-white"
          style={{ textShadow: '0 2px 6px rgba(0,35,95,0.55)' }}
        >
          SDN Roham Raya
        </h2>
        <p
          className="text-xs sm:text-sm font-extrabold italic text-white mt-0.5 tracking-wide"
          style={{ textShadow: '0 1px 4px rgba(0,35,95,0.6)' }}
        >
          Berprestasi, Berkarakter, dan Berbudaya
        </p>
      </div>

      {/* Spacer agar ilustrasi siswa & gedung sekolah terlihat utuh */}
      <div className="h-56 sm:h-64" />
    </div>
  );
}

// ============================================================================
// KOMPONEN HELPER PEMILIH KELAS (1-6), SEMESTER (1-2), & TAHUN PELAJARAN
// ============================================================================
function ClassSemesterSelector({
  kelasTingkat,
  semester,
  kelasSemesterLabel,
  onChange,
  compact = false,
}) {
  return (
    <div className={`grid grid-cols-1 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-3'} gap-2.5`}>
      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1">Kelas (1–6)</label>
        <select
          value={String(kelasTingkat || '1')}
          onChange={(e) => {
            const nextKelas = e.target.value;
            const nextSem = String(semester || '1');
            onChange({
              kelasTingkat: nextKelas,
              semester: nextSem,
              kelasSemester: formatKelasSemesterLabel(nextKelas, nextSem),
            });
          }}
          className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-teal-600 outline-none"
        >
          {CLASS_LEVEL_OPTIONS.map((k) => (
            <option key={k} value={k}>
              Kelas {k}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1">Semester (1 / 2)</label>
        <select
          value={String(semester || '1')}
          onChange={(e) => {
            const nextSem = e.target.value;
            const nextKelas = String(kelasTingkat || '1');
            onChange({
              kelasTingkat: nextKelas,
              semester: nextSem,
              kelasSemester: formatKelasSemesterLabel(nextKelas, nextSem),
            });
          }}
          className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-teal-600 outline-none"
        >
          {SEMESTER_OPTIONS.map((s) => (
            <option key={s} value={s}>
              Semester {s}
            </option>
          ))}
        </select>
      </div>
      {!compact && (
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Label di Laporan (Dapat Diedit)
          </label>
          <input
            type="text"
            value={kelasSemesterLabel || formatKelasSemesterLabel(kelasTingkat, semester)}
            onChange={(e) =>
              onChange({
                kelasTingkat: String(kelasTingkat || '1'),
                semester: String(semester || '1'),
                kelasSemester: e.target.value,
              })
            }
            className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
          />
        </div>
      )}
    </div>
  );
}

function AcademicYearInput({ value, onChange, listId }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">
        Tahun Pelajaran (Pilih s.d. 2035 atau Ketik Manual)
      </label>
      <input
        type="text"
        list={listId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Contoh: 2025/2026"
        className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
      />
      <datalist id={listId}>
        {ACADEMIC_YEAR_OPTIONS.map((yr) => (
          <option key={yr} value={yr} />
        ))}
      </datalist>
    </div>
  );
}

// ============================================================================
// KOMPONEN HALAMAN LOGIN & REGISTRASI AKUN GURU (DENGAN ILUSTRASI & VERSI)
// ============================================================================
function LoginScreen({
  teachers,
  onLoginSuccess,
  onRegisterTeacher,
  onAdminLoginSuccess,
}) {
  const [authTab, setAuthTab] = useState('login'); // 'login' | 'register' | 'admin'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [adminUser, setAdminUser] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [authError, setAuthError] = useState('');

  // State form registrasi guru baru
  const [regForm, setRegForm] = useState({
    namaGuru: '',
    username: '',
    nip: '',
    namaSekolah: 'SDN ROHAM RAYA',
    kepalaSekolah: 'Murni Sitanggang, S.Pd',
    nipKepalaSekolah: '196902202007012014',
    tempatTtd: 'Roham Raya',
    password: '',
    role: 'Guru Mata Pelajaran',
  });

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    setAuthError('');
    const query = identifier.trim().toLowerCase();
    const matched = teachers.find(
      (t) =>
        (t.username && t.username.toLowerCase() === query) ||
        (t.nip && t.nip.toLowerCase() === query) ||
        (t.namaGuru && t.namaGuru.toLowerCase() === query)
    );

    if (!matched) {
      setAuthError(
        'Akun guru tidak ditemukan. Periksa username/NIP atau silakan buat akun baru di tab Daftar Baru.'
      );
      return;
    }

    if (matched.password && password !== matched.password) {
      setAuthError('Kata sandi / PIN tidak sesuai untuk akun ini.');
      return;
    }

    onLoginSuccess(matched);
  };

  const handleRegisterSubmit = (e) => {
    e.preventDefault();
    setAuthError('');
    const nama = regForm.namaGuru.trim();
    const user = regForm.username.trim().toLowerCase();
    if (!nama || !user) {
      setAuthError('Nama lengkap guru dan username wajib diisi.');
      return;
    }
    const duplicate = teachers.some((t) => t.username.toLowerCase() === user);
    if (duplicate) {
      setAuthError(`Username "${user}" sudah digunakan. Silakan pilih username lain.`);
      return;
    }

    const newTeacher = {
      id: `guru-${Date.now()}`,
      username: user,
      nip: regForm.nip.trim() || '-',
      namaGuru: nama,
      namaSekolah: regForm.namaSekolah.trim() || 'SDN ROHAM RAYA',
      kepalaSekolah: regForm.kepalaSekolah.trim() || 'Kepala Sekolah',
      nipKepalaSekolah: regForm.nipKepalaSekolah.trim() || '-',
      tempatTtd: regForm.tempatTtd.trim() || 'Tempat',
      password: regForm.password.trim() || '123',
      role: regForm.role || 'Guru Mata Pelajaran',
    };

    onRegisterTeacher(newTeacher);
  };

  const handleAdminSubmit = (e) => {
    e.preventDefault();
    setAuthError('');
    if (
      adminUser.trim().toLowerCase() === ADMIN_CREDENTIALS.username &&
      adminPass === ADMIN_CREDENTIALS.password
    ) {
      onAdminLoginSuccess();
    } else {
      setAuthError('Username atau Kata Sandi Admin tidak valid.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-sky-50/60 to-teal-50/50 flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="max-w-4xl w-full bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* KOLOM KIRI: ILUSTRASI SEKOLAH SDN ROHAM RAYA */}
        <div className="md:col-span-5 relative">
          <SchoolHeroIllustration />
        </div>

        {/* KOLOM KANAN: FORM LOGIN / DAFTAR / ADMIN */}
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            {/* Baris Badge Versi di Pojok Atas Form */}
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="inline-flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center shadow-2xs">
                  <Calculator className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                  Sistem Evaluasi Guru
                </span>
              </div>
              <span
                title="Versi Aplikasi Terbaru"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold bg-teal-50 text-teal-800 border border-teal-200 shadow-2xs"
              >
                <Tag className="w-3 h-3 text-teal-600" />
                {APP_VERSION}
              </span>
            </div>

            {/* Judul Aplikasi */}
            <div className="mb-5">
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                Analisis Butir Soal & Hasil Ulangan
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Masuk menggunakan akun guru masing-masing untuk mengelola nilai & analisis soal
              </p>
            </div>

            {/* Switcher Login / Daftar / Admin */}
            <div className="grid grid-cols-3 bg-slate-100 p-1 rounded-xl mb-5 gap-1">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login');
                  setAuthError('');
                }}
                className={`flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                  authTab === 'login'
                    ? 'bg-white text-teal-800 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                Masuk Guru
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('register');
                  setAuthError('');
                }}
                className={`flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                  authTab === 'register'
                    ? 'bg-white text-teal-800 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                Daftar Baru
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('admin');
                  setAuthError('');
                }}
                className={`flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
                  authTab === 'admin'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserCog className="w-3.5 h-3.5" />
                Menu Admin
              </button>
            </div>

            {authError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            {authTab === 'login' && (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Username / NIP / Nama Guru
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Masukkan username atau NIP Anda"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kata Sandi / PIN
                  </label>
                  <div className="relative">
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan kata sandi atau PIN"
                      className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-600 outline-none"
                    />
                    <KeyRound className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold shadow-2xs transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  Masuk ke Dashboard Guru
                </button>
              </form>
            )}

            {authTab === 'register' && (
              <form onSubmit={handleRegisterSubmit} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Nama Lengkap & Gelar <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={regForm.namaGuru}
                      onChange={(e) => setRegForm({ ...regForm, namaGuru: e.target.value })}
                      placeholder="Contoh: Siti Aminah, S.Pd"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Username Login <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={regForm.username}
                      onChange={(e) => setRegForm({ ...regForm, username: e.target.value })}
                      placeholder="Contoh: sitiaminah"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">NIP (Opsional)</label>
                    <input
                      type="text"
                      value={regForm.nip}
                      onChange={(e) => setRegForm({ ...regForm, nip: e.target.value })}
                      placeholder="199201012025012001"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Kata Sandi / PIN <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="password"
                      required
                      value={regForm.password}
                      onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                      placeholder="Buat kata sandi / PIN"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Nama Sekolah</label>
                    <input
                      type="text"
                      value={regForm.namaSekolah}
                      onChange={(e) => setRegForm({ ...regForm, namaSekolah: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Kepala Sekolah</label>
                    <input
                      type="text"
                      value={regForm.kepalaSekolah}
                      onChange={(e) => setRegForm({ ...regForm, kepalaSekolah: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 mt-1 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold shadow-2xs transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  Daftar & Masuk Akun Guru
                </button>
              </form>
            )}

            {authTab === 'admin' && (
              <form onSubmit={handleAdminSubmit} className="space-y-4">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
                  Khusus <strong>Administrator / Tim IT Sekolah</strong> untuk mengelola akun guru,
                  mengecek kata sandi, serta melakukan reset password.
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Username Admin
                  </label>
                  <input
                    type="text"
                    required
                    value={adminUser}
                    onChange={(e) => setAdminUser(e.target.value)}
                    placeholder="Masukkan username admin"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-800 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kata Sandi Admin
                  </label>
                  <div className="relative">
                    <input
                      type="password"
                      required
                      value={adminPass}
                      onChange={(e) => setAdminPass(e.target.value)}
                      placeholder="Masukkan kata sandi admin"
                      className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-800 outline-none"
                    />
                    <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold shadow-2xs transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Masuk Panel Admin Sekolah
                </button>
              </form>
            )}
          </div>

          {/* Footer Bawah Form */}
          <div className="mt-6 pt-4 border-t border-slate-100 text-center space-y-1">
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
              <span>Data nilai & kunci jawaban terpisah aman pada masing-masing akun</span>
            </div>
            <p className="text-[11px] font-semibold text-teal-800">
              Dibuat oleh Tim IT SDN Roham Raya • {APP_VERSION}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// PANEL KHUSUS ADMIN SEKOLAH (KELOLA AKUN, CEK & RESET PASSWORD GURU)
// ============================================================================
function AdminPanel({
  teachers,
  onResetTeacherPassword,
  onDeleteTeacherAccount,
  onLoginAsTeacher,
  onLogoutAdmin,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [resetModalTeacher, setResetModalTeacher] = useState(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [deleteTeacherConfirm, setDeleteTeacherConfirm] = useState(null);

  const filteredTeachers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.namaGuru.toLowerCase().includes(q) ||
        t.username.toLowerCase().includes(q) ||
        (t.nip && t.nip.toLowerCase().includes(q)) ||
        (t.namaSekolah && t.namaSekolah.toLowerCase().includes(q))
    );
  }, [teachers, searchQuery]);

  const toggleRevealPassword = (teacherId) => {
    setVisiblePasswords((prev) => ({
      ...prev,
      [teacherId]: !prev[teacherId],
    }));
  };

  const getTeacherPackageCount = (teacherId) => {
    try {
      const raw = localStorage.getItem(getTeacherStorageKey(teacherId));
      if (!raw) return teacherId === DEFAULT_TEACHER_MAYA_ID ? 1 : 0;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.length : 0;
    } catch {
      return 0;
    }
  };

  const handleConfirmResetPassword = (e) => {
    e.preventDefault();
    if (!resetModalTeacher || !newPasswordInput.trim()) return;
    onResetTeacherPassword(resetModalTeacher.id, newPasswordInput.trim());
    setResetModalTeacher(null);
    setNewPasswordInput('');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between text-slate-800">
      <div>
        <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center text-white shadow-sm">
                <UserCog className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-lg font-bold tracking-tight">
                    Panel Administrator Akun Guru
                  </h1>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-teal-700 text-teal-100">
                    {APP_VERSION}
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  Manajemen Akun, Pemeriksaan & Reset Kata Sandi Guru • SDN Roham Raya
                </p>
              </div>
            </div>
            <button
              onClick={onLogoutAdmin}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition cursor-pointer self-start sm:self-auto"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar Panel Admin
            </button>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          {/* Ringkasan Admin */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">Total Akun Guru Terdaftar</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{teachers.length} Akun</p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">Status Keamanan Data</p>
              <p className="text-sm font-bold text-teal-700 mt-2 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Terisolasi per Akun Guru
              </p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">Kredensial Default Admin</p>
              <p className="text-xs text-slate-600 mt-2">
                User: <code className="bg-slate-100 px-1.5 py-0.5 rounded font-bold">admin</code> •
                Pass: <code className="bg-slate-100 px-1.5 py-0.5 rounded font-bold">admin123</code>
              </p>
            </div>
          </div>

          {/* Tabel Daftar Guru */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Daftar Akun Guru & Kontrol Kata Sandi
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Klik ikon mata untuk mengecek kata sandi guru yang lupa, atau klik Reset Password
                  untuk membuatkan sandi baru.
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari nama, username, NIP..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-100 text-slate-700 uppercase font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 text-center w-12">No</th>
                    <th className="py-3 px-4">Nama Lengkap & NIP</th>
                    <th className="py-3 px-4">Unit Sekolah</th>
                    <th className="py-3 px-4">Username</th>
                    <th className="py-3 px-4">Kata Sandi / PIN</th>
                    <th className="py-3 px-4 text-center">Paket Analisis</th>
                    <th className="py-3 px-4 text-right">Tindakan Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTeachers.map((teacher, idx) => {
                    const isShown = !!visiblePasswords[teacher.id];
                    const pkgCount = getTeacherPackageCount(teacher.id);
                    return (
                      <tr key={teacher.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4 text-center font-medium text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{teacher.namaGuru}</div>
                          <div className="text-[11px] text-slate-500">NIP: {teacher.nip || '-'}</div>
                        </td>
                        <td className="py-3 px-4 text-slate-700">{teacher.namaSekolah}</td>
                        <td className="py-3 px-4 font-mono font-semibold text-teal-800">
                          @{teacher.username}
                        </td>
                        <td className="py-3 px-4">
                          <div className="inline-flex items-center gap-2 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                            <span className="font-mono font-bold text-slate-800">
                              {isShown ? teacher.password : '••••••••'}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleRevealPassword(teacher.id)}
                              title={isShown ? 'Sembunyikan sandi' : 'Lihat kata sandi'}
                              className="text-slate-500 hover:text-teal-700 cursor-pointer"
                            >
                              {isShown ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 font-semibold border border-teal-200">
                            {pkgCount} Mapel
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setResetModalTeacher(teacher);
                                setNewPasswordInput(teacher.password || '');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              Reset Sandi
                            </button>
                            <button
                              type="button"
                              onClick={() => onLoginAsTeacher(teacher)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition cursor-pointer"
                            >
                              Buka Akun
                            </button>
                            {teacher.id !== DEFAULT_TEACHER_MAYA_ID && (
                              <button
                                type="button"
                                onClick={() => setDeleteTeacherConfirm(teacher)}
                                title="Hapus akun guru"
                                className="p-1.5 text-slate-400 hover:text-rose-600 bg-white hover:bg-rose-50 border border-slate-200 rounded-lg transition cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>

      {/* Modal Reset Password Guru */}
      {resetModalTeacher && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-1">Reset Kata Sandi Guru</h3>
            <p className="text-xs text-slate-500 mb-4">
              Atur kata sandi / PIN baru untuk{' '}
              <strong className="text-slate-800">{resetModalTeacher.namaGuru}</strong> (@
              {resetModalTeacher.username}).
            </p>
            <form onSubmit={handleConfirmResetPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kata Sandi / PIN Baru
                </label>
                <input
                  type="text"
                  required
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  placeholder="Masukkan kata sandi baru"
                  className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-600 outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetModalTeacher(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                >
                  Simpan Kata Sandi Baru
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Hapus Akun Guru */}
      {deleteTeacherConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-2">Hapus Akun Guru?</h3>
            <p className="text-xs text-slate-600 mb-5 leading-relaxed">
              Anda akan menghapus akun{' '}
              <strong className="text-slate-900">{deleteTeacherConfirm.namaGuru}</strong> beserta
              seluruh paket analisis mata pelajaran yang tersimpan pada akun ini.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setDeleteTeacherConfirm(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  onDeleteTeacherAccount(deleteTeacherConfirm.id);
                  setDeleteTeacherConfirm(null);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
              >
                Ya, Hapus Akun
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="bg-white border-t border-slate-200 py-3.5 px-4 text-center text-xs text-slate-500">
        Sistem Analisis Butir Soal & Hasil Ulangan ({APP_VERSION}) •{' '}
        <span className="font-semibold text-teal-800">Dibuat oleh Tim IT SDN Roham Raya</span>
      </footer>
    </div>
  );
}

// ============================================================================
// FUNGSI HELPER STATISTIK & PSIKOMETRIK (REUSABLE UNTUK SEMUA PAKET)
// ============================================================================
function calculatePearsonCorrelation(x, y) {
  const n = x.length;
  if (n < 2) return 0;
  const meanX = x.reduce((a, b) => a + b, 0) / n;
  const meanY = y.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const den = Math.sqrt(denX * denY);
  return den === 0 ? 0 : num / den;
}

function getTafsiranKesukaran(p) {
  if (p > 0.85) return { label: 'Terlalu Mudah', color: 'bg-sky-100 text-sky-800 border-sky-200' };
  if (p > 0.70) return { label: 'Mudah', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
  if (p >= 0.31) return { label: 'Sedang', color: 'bg-teal-100 text-teal-800 border-teal-200' };
  if (p >= 0.15) return { label: 'Sukar', color: 'bg-amber-100 text-amber-800 border-amber-200' };
  return { label: 'Terlalu Sukar', color: 'bg-rose-100 text-rose-800 border-rose-200' };
}

function getTafsiranDayaBeda(d) {
  if (d >= 0.40) return { label: 'Sangat Baik', color: 'text-emerald-700 font-semibold' };
  if (d >= 0.30) return { label: 'Baik', color: 'text-teal-700 font-semibold' };
  if (d >= 0.20) return { label: 'Cukup', color: 'text-amber-700 font-medium' };
  if (d >= 0.00) return { label: 'Jelek', color: 'text-orange-700 font-medium' };
  return { label: 'Dibuang (Negatif)', color: 'text-rose-700 font-semibold' };
}

function getTafsiranReliabilitas(r) {
  if (r >= 0.80) return { label: 'Sangat Tinggi', color: 'text-emerald-600' };
  if (r >= 0.60) return { label: 'Tinggi', color: 'text-teal-600' };
  if (r >= 0.40) return { label: 'Cukup / Sedang', color: 'text-amber-600' };
  if (r >= 0.20) return { label: 'Rendah', color: 'text-orange-600' };
  return { label: 'Sangat Rendah', color: 'text-rose-600' };
}

// Mesin Analisis Lengkap untuk 1 Paket Mata Pelajaran
function computePackageAnalysis(pkg) {
  const { config, students } = pkg;
  const kunci = (config.kunciJawaban || '').toUpperCase().trim();
  const numItemsPG = kunci.length;
  const numUraian = Number(config.jumlahUraian) || 0;

  const maxSkorPG = numItemsPG * Number(config.skorBenar);
  const maxSkorUraian = Array.from({ length: numUraian }).reduce(
    (acc, _, idx) => acc + (Number(config.bobotUraian?.[idx]) || 0),
    0
  );
  const maxTotalSkor = maxSkorPG + maxSkorUraian;

  const processedStudents = (students || []).map((student) => {
    const ans = (student.jawabanPG || '').toUpperCase().trim();
    let benarPG = 0;
    let salahPG = 0;
    let kosongPG = 0;
    const itemBinary = [];
    let polaKoreksi = '';

    for (let i = 0; i < numItemsPG; i++) {
      const charAns = ans[i] || '';
      const charKey = kunci[i];
      if (!charAns || charAns === ' ' || charAns === '-') {
        kosongPG++;
        itemBinary.push(0);
        polaKoreksi += '-';
      } else if (charAns === charKey) {
        benarPG++;
        itemBinary.push(1);
        polaKoreksi += charAns;
      } else {
        salahPG++;
        itemBinary.push(0);
        polaKoreksi += '-';
      }
    }

    const skorPG = benarPG * Number(config.skorBenar) + salahPG * Number(config.skorSalah);
    let skorUraianTotal = 0;
    for (let u = 0; u < numUraian; u++) {
      const val = Number(student.skorUraian?.[u]) || 0;
      const maxU = Number(config.bobotUraian?.[u]) || 0;
      skorUraianTotal += Math.min(Math.max(0, val), maxU);
    }

    const totalSkor = skorPG + skorUraianTotal;
    const nilaiAkhir =
      maxTotalSkor > 0 ? (totalSkor / maxTotalSkor) * Number(config.skalaNilai) : 0;
    const isTuntas = nilaiAkhir >= Number(config.kkm);
    const isLengthValid = numItemsPG > 0 && ans.length === numItemsPG;

    return {
      ...student,
      ansClean: ans,
      isLengthValid,
      benarPG,
      salahPG,
      kosongPG,
      itemBinary,
      polaKoreksi,
      skorPG,
      skorUraianTotal,
      totalSkor,
      nilaiAkhir,
      isTuntas,
    };
  });

  const nStudents = processedStudents.length;
  const nilaiList = processedStudents.map((s) => s.nilaiAkhir);
  const totalSkorPGList = processedStudents.map((s) => s.benarPG);

  const sumNilai = nilaiList.reduce((a, b) => a + b, 0);
  const meanNilai = nStudents > 0 ? sumNilai / nStudents : 0;
  const minNilai = nStudents > 0 ? Math.min(...nilaiList) : 0;
  const maxNilai = nStudents > 0 ? Math.max(...nilaiList) : 0;

  const variancePop =
    nStudents > 0
      ? nilaiList.reduce((acc, v) => acc + Math.pow(v - meanNilai, 2), 0) / nStudents
      : 0;
  const stdDevPop = Math.sqrt(variancePop);

  const jumlahTuntas = processedStudents.filter((s) => s.isTuntas).length;
  const jumlahTidakTuntas = nStudents - jumlahTuntas;
  const persentaseTuntas = nStudents > 0 ? (jumlahTuntas / nStudents) * 100 : 0;
  const diAtasRataRata = processedStudents.filter((s) => s.nilaiAkhir >= meanNilai).length;
  const diBawahRataRata = nStudents - diAtasRataRata;

  // Kelompok Atas & Bawah 27%
  const sortedByScore = [...processedStudents].sort((a, b) => b.benarPG - a.benarPG);
  const groupSize = Math.max(1, Math.round(nStudents * 0.27));
  const upperGroup = sortedByScore.slice(0, groupSize);
  const lowerGroup = sortedByScore.slice(Math.max(0, nStudents - groupSize));

  const activeOptions = OPTION_LETTERS.slice(0, Number(config.jumlahOpsi) || 4);
  let sumPQ = 0;

  const itemAnalysis = Array.from({ length: numItemsPG }).map((_, itemIdx) => {
    const keyChar = kunci[itemIdx];
    const itemScores = processedStudents.map((s) => s.itemBinary[itemIdx]);
    const correctCount = itemScores.reduce((a, b) => a + b, 0);

    const pValue = nStudents > 0 ? correctCount / nStudents : 0;
    const qValue = 1 - pValue;
    sumPQ += pValue * qValue;

    const upperCorrect = upperGroup.reduce((acc, s) => acc + s.itemBinary[itemIdx], 0);
    const lowerCorrect = lowerGroup.reduce((acc, s) => acc + s.itemBinary[itemIdx], 0);
    const pUpper = upperGroup.length > 0 ? upperCorrect / upperGroup.length : 0;
    const pLower = lowerGroup.length > 0 ? lowerCorrect / lowerGroup.length : 0;
    const dIndex = pUpper - pLower;

    const rPbis = calculatePearsonCorrelation(itemScores, totalSkorPGList);

    const optionCounts = {};
    activeOptions.forEach((opt) => (optionCounts[opt] = 0));
    let omitCount = 0;

    processedStudents.forEach((s) => {
      const chosen = s.ansClean[itemIdx];
      if (chosen && Object.prototype.hasOwnProperty.call(optionCounts, chosen)) {
        optionCounts[chosen]++;
      } else {
        omitCount++;
      }
    });

    const optionStats = activeOptions.map((opt) => {
      const count = optionCounts[opt];
      const prop = nStudents > 0 ? count / nStudents : 0;
      const isKey = opt === keyChar;
      const minThreshold = nStudents < 20 ? 1 : Math.ceil(nStudents * 0.025);
      const isEffectiveDistractor = !isKey && count >= minThreshold;
      return { option: opt, count, prop, isKey, isEffectiveDistractor };
    });

    const nonKeyOptions = optionStats.filter((o) => !o.isKey);
    const functioningDistractors = nonKeyOptions.filter((o) => o.isEffectiveDistractor).length;
    const distractorStatus =
      nonKeyOptions.length === 0
        ? 'N/A'
        : functioningDistractors === nonKeyOptions.length
        ? 'Berfungsi Baik'
        : functioningDistractors > 0
        ? 'Revisi Sebagian'
        : 'Pengecoh Pasif';

    let keputusan = 'Diterima (Baik)';
    let keputusanBadge = 'bg-emerald-100 text-emerald-800 border-emerald-200';
    if (dIndex < 0.0 || rPbis < 0.0) {
      keputusan = 'Ditolak / Dibuang';
      keputusanBadge = 'bg-rose-100 text-rose-800 border-rose-200';
    } else if (dIndex < 0.2 || pValue > 0.85 || pValue < 0.15) {
      keputusan = 'Perlu Revisi';
      keputusanBadge = 'bg-amber-100 text-amber-800 border-amber-200';
    }

    return {
      nomor: itemIdx + 1,
      kunci: keyChar,
      correctCount,
      pValue,
      tafsiranP: getTafsiranKesukaran(pValue),
      dIndex,
      rPbis,
      tafsiranD: getTafsiranDayaBeda(dIndex),
      optionStats,
      omitCount,
      distractorStatus,
      keputusan,
      keputusanBadge,
    };
  });

  const meanRawPG = nStudents > 0 ? totalSkorPGList.reduce((a, b) => a + b, 0) / nStudents : 0;
  const varRawPG =
    nStudents > 0
      ? totalSkorPGList.reduce((acc, v) => acc + Math.pow(v - meanRawPG, 2), 0) / nStudents
      : 0;

  let kr20 = 0;
  if (numItemsPG > 1 && varRawPG > 0) {
    kr20 = (numItemsPG / (numItemsPG - 1)) * (1 - sumPQ / varRawPG);
  }

  const summaryQuality = {
    baik: itemAnalysis.filter((i) => i.keputusan === 'Diterima (Baik)').length,
    revisi: itemAnalysis.filter((i) => i.keputusan === 'Perlu Revisi').length,
    ditolak: itemAnalysis.filter((i) => i.keputusan === 'Ditolak / Dibuang').length,
  };

  return {
    numItemsPG,
    numUraian,
    maxSkorPG,
    maxSkorUraian,
    maxTotalSkor,
    processedStudents,
    nStudents,
    meanNilai,
    minNilai,
    maxNilai,
    stdDevPop,
    jumlahTuntas,
    jumlahTidakTuntas,
    persentaseTuntas,
    diAtasRataRata,
    diBawahRataRata,
    itemAnalysis,
    kr20,
    tafsiranKR20: getTafsiranReliabilitas(kr20),
    summaryQuality,
    groupSize,
  };
}

// ============================================================================
// KOMPONEN UTAMA APLIKASI
// ============================================================================
export default function App() {
  // State daftar akun guru & sesi guru/admin yang sedang login
  const [authState, setAuthState] = useState(() => {
    try {
      const savedAuth = localStorage.getItem(AUTH_STORAGE_KEY);
      if (savedAuth) {
        const parsed = JSON.parse(savedAuth);
        if (Array.isArray(parsed.teachers) && parsed.teachers.length > 0) {
          return {
            teachers: parsed.teachers,
            currentTeacherId: parsed.currentTeacherId || null,
            isAdminSession: Boolean(parsed.isAdminSession),
          };
        }
      }
    } catch (e) {
      console.error('Gagal memuat data akun guru:', e);
    }
    return {
      teachers: INITIAL_TEACHERS,
      currentTeacherId: null,
      isAdminSession: false,
    };
  });

  // State paket mata pelajaran khusus untuk akun guru yang sedang aktif login
  const [packages, setPackages] = useState([]);

  // View Mode: 'dashboard' atau 'workspace'
  const [viewMode, setViewMode] = useState('dashboard');
  const [activePackageId, setActivePackageId] = useState(DEFAULT_PACKAGE_ID);
  const [activeTab, setActiveTab] = useState('input'); // 'input' | 'matrix' | 'psychometric' | 'report'
  const [lastSavedTime, setLastSavedTime] = useState('Tersimpan Otomatis');

  // Filter & Pencarian Dashboard
  const [dashSearch, setDashSearch] = useState('');
  const [filterKelas, setFilterKelas] = useState('ALL');
  const [filterSemester, setFilterSemester] = useState('ALL');
  const [filterTahun, setFilterTahun] = useState('ALL');

  // Pencarian Siswa di Workspace
  const [studentSearch, setStudentSearch] = useState('');

  // Modals & Import Excel
  const [showNewMapelModal, setShowNewMapelModal] = useState(false);
  const [showImportExcelModal, setShowImportExcelModal] = useState(false);
  const [importModalTab, setImportModalTab] = useState('file'); // 'file' | 'paste'
  const [importMode, setImportMode] = useState('replace'); // 'replace' | 'append'
  const [deleteConfirmPkg, setDeleteConfirmPkg] = useState(null);
  const [pasteText, setPasteText] = useState('');
  const [notification, setNotification] = useState(null);
  const fileInputRef = useRef(null);
  const excelStudentInputRef = useRef(null);

  // Guru yang sedang aktif login
  const currentTeacher = useMemo(() => {
    if (!authState.currentTeacherId) return null;
    return authState.teachers.find((t) => t.id === authState.currentTeacherId) || null;
  }, [authState]);

  // Helper memuat paket data milik satu akun guru tertentu dari localStorage terisolasi
  const loadPackagesForTeacher = (teacher) => {
    if (!teacher) return [];
    try {
      const perTeacherKey = getTeacherStorageKey(teacher.id);
      const savedPerTeacher = localStorage.getItem(perTeacherKey);
      if (savedPerTeacher) {
        const parsed = JSON.parse(savedPerTeacher);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }

      // Migrasi otomatis data lama jika ada
      const legacySaved = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacySaved) {
        const legacyParsed = JSON.parse(legacySaved);
        if (Array.isArray(legacyParsed)) {
          const ownedLegacy = legacyParsed.filter(
            (p) => (p.teacherId || DEFAULT_TEACHER_MAYA_ID) === teacher.id
          );
          if (ownedLegacy.length > 0) {
            localStorage.setItem(perTeacherKey, JSON.stringify(ownedLegacy));
            return ownedLegacy;
          }
        }
      }

      // Jika akun bawaan Maya belum punya data tersimpan, muat data awal SDN Roham Raya
      if (teacher.id === DEFAULT_TEACHER_MAYA_ID) {
        localStorage.setItem(perTeacherKey, JSON.stringify(INITIAL_PACKAGES));
        return INITIAL_PACKAGES;
      }
    } catch (e) {
      console.error('Gagal memuat data paket guru:', e);
    }
    return [];
  };

  // Muat ulang paket data setiap kali akun guru yang login berubah
  useEffect(() => {
    if (!currentTeacher) {
      setPackages([]);
      return;
    }
    const loaded = loadPackagesForTeacher(currentTeacher);
    setPackages(loaded);
    if (loaded.length > 0) {
      setActivePackageId(loaded[0].id);
    }
  }, [currentTeacher?.id]);

  // Paket milik guru yang sedang login
  const teacherPackages = packages;

  // Form Modal Tambah Mata Pelajaran Baru
  const [newMapelForm, setNewMapelForm] = useState({
    mataPelajaran: '',
    kelasTingkat: '1',
    semester: '2',
    kelasSemester: 'Kelas 1 / Semester 2',
    tahunPelajaran: '2025/2026',
    namaTes: 'PSAT',
    tanggalTes: new Date().toISOString().slice(0, 10),
    kunciJawaban: 'ABCDABCDABCDABCDABCD',
    jumlahOpsi: 4,
    skorBenar: 5,
    kkm: 65,
    copyFromPackageId: DEFAULT_PACKAGE_ID,
  });

  // Auto-save auth ke localStorage
  useEffect(() => {
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authState));
    } catch (e) {
      console.error('Gagal menyimpan sesi akun guru:', e);
    }
  }, [authState]);

  // Auto-save paket mata pelajaran khusus ke ruang penyimpanan akun guru yang aktif
  useEffect(() => {
    if (!currentTeacher) return;
    try {
      const perTeacherKey = getTeacherStorageKey(currentTeacher.id);
      localStorage.setItem(perTeacherKey, JSON.stringify(packages));
      const now = new Date();
      const timeStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      setLastSavedTime(`Tersimpan di Akun (${timeStr})`);
    } catch (e) {
      console.error('Gagal menyimpan ke localStorage akun guru:', e);
      setLastSavedTime('Gagal menyimpan lokal');
    }
  }, [packages, currentTeacher?.id]);

  const showToast = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3800);
  };

  // Handler Login, Registrasi & Logout Guru
  const handleLoginSuccess = (teacher) => {
    const owned = loadPackagesForTeacher(teacher);
    setPackages(owned);
    if (owned.length > 0) {
      setActivePackageId(owned[0].id);
    }
    setAuthState((prev) => ({
      ...prev,
      currentTeacherId: teacher.id,
      isAdminSession: false,
    }));
    setViewMode('dashboard');
    setFilterKelas('ALL');
    setFilterSemester('ALL');
    setFilterTahun('ALL');
    showToast(`Selamat datang, ${teacher.namaGuru}!`);
  };

  const handleAdminLoginSuccess = () => {
    setAuthState((prev) => ({
      ...prev,
      currentTeacherId: null,
      isAdminSession: true,
    }));
    showToast('Berhasil masuk ke Panel Admin Sekolah.');
  };

  const handleResetTeacherPassword = (teacherId, newPassword) => {
    setAuthState((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) =>
        t.id === teacherId ? { ...t, password: newPassword } : t
      ),
    }));
    showToast('Kata sandi akun guru berhasil diperbarui.');
  };

  const handleDeleteTeacherAccount = (teacherId) => {
    localStorage.removeItem(getTeacherStorageKey(teacherId));
    setAuthState((prev) => ({
      ...prev,
      teachers: prev.teachers.filter((t) => t.id !== teacherId),
    }));
    showToast('Akun guru dan datanya berhasil dihapus.');
  };

  const handleRegisterTeacher = (newTeacher) => {
    const starterPkg = {
      id: `pkg-${Date.now()}`,
      teacherId: newTeacher.id,
      updatedAt: new Date().toISOString(),
      metadata: {
        namaSekolah: newTeacher.namaSekolah,
        mataPelajaran: 'BAHASA INDONESIA',
        kelasTingkat: '1',
        semester: '1',
        kelasSemester: 'Kelas 1 / Semester 1',
        tahunPelajaran: '2025/2026',
        namaTes: 'SUMATIF HARIAN 1',
        tanggalTes: new Date().toISOString().slice(0, 10),
        kompetensiDasar: 'Memahami teks cerita dan kosakata sehari-hari',
        namaPengajar: newTeacher.namaGuru,
        nipPengajar: newTeacher.nip,
        kepalaSekolah: newTeacher.kepalaSekolah,
        nipKepalaSekolah: newTeacher.nipKepalaSekolah,
        tempatTtd: newTeacher.tempatTtd,
        tanggalTtd: '08 Juni 2026',
      },
      config: {
        kunciJawaban: 'ABCDABCDABCDABCDABCD',
        jumlahOpsi: 4,
        skorBenar: 5,
        skorSalah: 0,
        skalaNilai: 100,
        kkm: 65,
        jumlahUraian: 0,
        bobotUraian: [10, 10, 10, 10, 10],
      },
      students: [
        { id: 1, nama: 'Peserta Didik 1', jk: 'L', jawabanPG: '', skorUraian: [0, 0, 0, 0, 0] },
        { id: 2, nama: 'Peserta Didik 2', jk: 'P', jawabanPG: '', skorUraian: [0, 0, 0, 0, 0] },
      ],
    };

    localStorage.setItem(getTeacherStorageKey(newTeacher.id), JSON.stringify([starterPkg]));
    setPackages([starterPkg]);
    setActivePackageId(starterPkg.id);
    setAuthState((prev) => ({
      teachers: [...prev.teachers, newTeacher],
      currentTeacherId: newTeacher.id,
      isAdminSession: false,
    }));
    setViewMode('dashboard');
    showToast(`Akun ${newTeacher.namaGuru} berhasil dibuat dan aktif!`);
  };

  const handleLogout = () => {
    setAuthState((prev) => ({
      ...prev,
      currentTeacherId: null,
      isAdminSession: false,
    }));
    setPackages([]);
    setViewMode('dashboard');
    showToast('Anda telah keluar dari akun.');
  };

  // Hitung analisis ringkas untuk paket milik guru yang login
  const packagesWithStats = useMemo(() => {
    return teacherPackages.map((pkg) => {
      const parsedKS = parseKelasSemesterValue(pkg.metadata.kelasSemester);
      return {
        ...pkg,
        metadata: {
          ...pkg.metadata,
          kelasTingkat: pkg.metadata.kelasTingkat || parsedKS.kelas,
          semester: pkg.metadata.semester || parsedKS.semester,
          kelasSemester:
            pkg.metadata.kelasSemester ||
            formatKelasSemesterLabel(
              pkg.metadata.kelasTingkat || parsedKS.kelas,
              pkg.metadata.semester || parsedKS.semester
            ),
        },
        stats: computePackageAnalysis(pkg),
      };
    });
  }, [teacherPackages]);

  // Statistik Agregat Akun Guru Aktif
  const globalStats = useMemo(() => {
    const totalMapel = packagesWithStats.length;
    const totalSiswaEntries = packagesWithStats.reduce((acc, p) => acc + p.stats.nStudents, 0);
    const avgKetuntasan =
      totalMapel > 0
        ? packagesWithStats.reduce((acc, p) => acc + p.stats.persentaseTuntas, 0) / totalMapel
        : 0;
    const avgNilaiAll =
      totalMapel > 0
        ? packagesWithStats.reduce((acc, p) => acc + p.stats.meanNilai, 0) / totalMapel
        : 0;
    return { totalMapel, totalSiswaEntries, avgKetuntasan, avgNilaiAll };
  }, [packagesWithStats]);

  // Opsi unik untuk dropdown filter di Dashboard
  const uniqueTahunOptions = useMemo(() => {
    const set = new Set([
      ...ACADEMIC_YEAR_OPTIONS,
      ...packagesWithStats.map((p) => p.metadata.tahunPelajaran).filter(Boolean),
    ]);
    return Array.from(set);
  }, [packagesWithStats]);

  // Filter paket yang tampil di Dashboard
  const filteredDashboardPackages = useMemo(() => {
    return packagesWithStats.filter((p) => {
      const matchSearch =
        !dashSearch.trim() ||
        p.metadata.mataPelajaran.toLowerCase().includes(dashSearch.toLowerCase()) ||
        p.metadata.namaTes.toLowerCase().includes(dashSearch.toLowerCase()) ||
        p.metadata.kelasSemester.toLowerCase().includes(dashSearch.toLowerCase());
      const matchKelas = filterKelas === 'ALL' || String(p.metadata.kelasTingkat) === filterKelas;
      const matchSemester =
        filterSemester === 'ALL' || String(p.metadata.semester) === filterSemester;
      const matchTahun =
        filterTahun === 'ALL' || (p.metadata.tahunPelajaran || '2025/2026') === filterTahun;
      return matchSearch && matchKelas && matchSemester && matchTahun;
    });
  }, [packagesWithStats, dashSearch, filterKelas, filterSemester, filterTahun]);

  // Paket aktif saat berada di Workspace
  const activePackage = useMemo(() => {
    return (
      packagesWithStats.find((p) => p.id === activePackageId) || packagesWithStats[0] || null
    );
  }, [packagesWithStats, activePackageId]);

  // ==========================================================================
  // HANDLERS TEMPLATE EXCEL (.XLS / .CSV) & IMPORT DATA SISWA DARI EXCEL
  // (Tanpa library eksternal agar bebas error kompilasi & langsung terbuka di Excel)
  // ==========================================================================
  const handleDownloadExcelTemplate = () => {
    const numUraian = activePackage ? Number(activePackage.config.jumlahUraian) || 0 : 0;
    const mapelTitle = activePackage ? activePackage.metadata.mataPelajaran : 'MATA PELAJARAN';
    const kunciSample = activePackage?.config?.kunciJawaban || 'ABCDABCDABCDABCDABCD';

    const headers = [
      'No',
      'Nama Peserta Didik',
      'Jenis Kelamin (L/P)',
      'Jawaban PG (Huruf A-E)',
      'Skor Uraian 1',
      'Skor Uraian 2',
      'Skor Uraian 3',
      'Skor Uraian 4',
      'Skor Uraian 5',
    ];

    const existingRows =
      activePackage && activePackage.students.length > 0
        ? activePackage.students.map((s, idx) => [
            idx + 1,
            s.nama,
            s.jk || 'L',
            s.jawabanPG || '',
            s.skorUraian?.[0] || 0,
            s.skorUraian?.[1] || 0,
            s.skorUraian?.[2] || 0,
            s.skorUraian?.[3] || 0,
            s.skorUraian?.[4] || 0,
          ])
        : [
            [1, 'Ahmad Husayni', 'L', kunciSample, 0, 0, 0, 0, 0],
            [2, 'Aulia Reyhana Zema', 'P', '', 0, 0, 0, 0, 0],
            [3, 'Muhammad Yusuf', 'L', '', 0, 0, 0, 0, 0],
          ];

    const escapeXml = (val) =>
      String(val ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const buildXmlRow = (cells, isHeader = false) => {
      const cellXml = cells
        .map((cell) => {
          const isNum = typeof cell === 'number' && !isHeader;
          const typeAttr = isNum ? 'Number' : 'String';
          const styleAttr = isHeader ? ' ss:StyleID="HeaderStyle"' : '';
          return `<Cell${styleAttr}><Data ss:Type="${typeAttr}">${escapeXml(cell)}</Data></Cell>`;
        })
        .join('');
      return `<Row>${cellXml}</Row>`;
    };

    const dataSheetRows = [
      buildXmlRow(headers, true),
      ...existingRows.map((r) => buildXmlRow(r, false)),
    ].join('\n');

    const guideLines = [
      ['PETUNJUK PENGISIAN TEMPLATE DATA SISWA & JAWABAN'],
      ['Aplikasi Analisis Butir Soal & Hasil Ulangan — SDN Roham Raya'],
      ['1. Isi data siswa pada sheet "Data Siswa" mulai baris ke-2 (jangan ubah header baris ke-1).'],
      ['2. Kolom "Nama Peserta Didik" wajib diisi nama lengkap siswa.'],
      ['3. Kolom "Jenis Kelamin (L/P)" diisi huruf L (Laki-laki) atau P (Perempuan).'],
      [`4. Kolom "Jawaban PG (Huruf A-E)" diisi huruf jawaban tanpa spasi (Contoh: ${kunciSample}).`],
      [
        numUraian > 0
          ? `5. Paket ini memiliki ${numUraian} soal uraian. Isi nilai pada kolom Skor Uraian 1 s.d. ${numUraian}.`
          : '5. Jika ujian tidak memiliki soal uraian, biarkan kolom Skor Uraian 1-5 bernilai 0.',
      ],
      ['6. Simpan file (atau Save As CSV / Excel), lalu klik tombol "Import Excel" di aplikasi.'],
    ];
    const guideSheetRows = guideLines.map((line, idx) => buildXmlRow(line, idx === 0)).join('\n');

    const spreadsheetXml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="HeaderStyle">
   <Font ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#0F766E" ss:Pattern="Solid"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="Data Siswa">
  <Table>
   <Column ss:Width="35"/>
   <Column ss:Width="170"/>
   <Column ss:Width="110"/>
   <Column ss:Width="165"/>
   <Column ss:Width="85"/>
   <Column ss:Width="85"/>
   <Column ss:Width="85"/>
   <Column ss:Width="85"/>
   <Column ss:Width="85"/>
   ${dataSheetRows}
  </Table>
 </Worksheet>
 <Worksheet ss:Name="Petunjuk Pengisian">
  <Table>
   <Column ss:Width="460"/>
   ${guideSheetRows}
  </Table>
 </Worksheet>
</Workbook>`;

    const blob = new Blob([spreadsheetXml], {
      type: 'application/vnd.ms-excel;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeMapel = mapelTitle.replace(/[^a-z0-9_-]/gi, '_');
    link.href = url;
    link.download = `Template_Input_Siswa_${safeMapel}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Template Excel (.xls) berhasil diunduh! Silakan buka dan isi di Microsoft Excel.');
  };

  const parseDelimitedLine = (line, delimiter) => {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === delimiter && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const handleImportExcelFile = (e) => {
    const file = e.target.files?.[0];
    if (!file || !activePackage) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const rawText = String(evt.target.result || '');
        if (!rawText.trim()) {
          throw new Error('File yang dipilih kosong.');
        }

        let rows = [];

        // 1. Cek apakah file berupa XML Spreadsheet (.xls template resmi) atau HTML table dari Excel
        if (rawText.includes('<Workbook') || rawText.includes('<Row')) {
          const parser = new DOMParser();
          const xmlDoc = parser.parseFromString(rawText, 'text/xml');
          const worksheet = xmlDoc.getElementsByTagName('Worksheet')[0] || xmlDoc;
          const xmlRows = Array.from(worksheet.getElementsByTagName('Row'));
          rows = xmlRows.map((rowEl) => {
            const cells = Array.from(rowEl.getElementsByTagName('Cell'));
            const rowArr = [];
            let colIdx = 0;
            cells.forEach((cellEl) => {
              const indexAttr = cellEl.getAttribute('ss:Index') || cellEl.getAttribute('Index');
              if (indexAttr) {
                colIdx = parseInt(indexAttr, 10) - 1;
              }
              const dataEl = cellEl.getElementsByTagName('Data')[0];
              rowArr[colIdx] = dataEl ? dataEl.textContent || '' : cellEl.textContent || '';
              colIdx++;
            });
            return rowArr;
          });
        } else if (rawText.includes('<table') || rawText.includes('<tr')) {
          const parser = new DOMParser();
          const htmlDoc = parser.parseFromString(rawText, 'text/html');
          const trs = Array.from(htmlDoc.querySelectorAll('tr'));
          rows = trs.map((tr) =>
            Array.from(tr.querySelectorAll('td, th')).map((td) => td.textContent?.trim() || '')
          );
        } else {
          // 2. Format CSV / TXT (pemisah titik koma, koma, atau tab)
          const lines = rawText
            .replace(/\r\n/g, '\n')
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean);

          if (lines.length === 0) {
            throw new Error('Tidak ada baris data yang ditemukan.');
          }

          const sampleLine = lines[0];
          const delimiter = sampleLine.includes('\t')
            ? '\t'
            : sampleLine.includes(';')
            ? ';'
            : ',';

          rows = lines.map((line) => parseDelimitedLine(line, delimiter));
        }

        if (!rows || rows.length === 0) {
          throw new Error('Tidak dapat membaca baris data dari file.');
        }

        const firstRowJoined = rows[0].map((c) => String(c || '').toLowerCase()).join(' ');
        const hasHeader =
          firstRowJoined.includes('nama') ||
          firstRowJoined.includes('peserta') ||
          firstRowJoined.includes('jawaban');

        const dataRows = hasHeader ? rows.slice(1) : rows;
        const parsedStudents = [];

        dataRows.forEach((row) => {
          if (!Array.isArray(row)) return;
          const col0 = String(row[0] ?? '').trim();
          const col1 = String(row[1] ?? '').trim();

          const isFirstColNumber = /^\d+$/.test(col0) && col1.length > 0;
          const nama = isFirstColNumber ? col1 : col0;
          if (!nama) return;

          const jkRaw = String(isFirstColNumber ? row[2] : row[1])
            .trim()
            .toUpperCase();
          const jk = jkRaw === 'P' || jkRaw.startsWith('PEREMPUAN') ? 'P' : 'L';

          const jawabanRaw = String(isFirstColNumber ? row[3] : row[2])
            .trim()
            .toUpperCase();
          const jawabanPG = jawabanRaw.replace(/[^A-E?-]/g, '');

          const startUraianIdx = isFirstColNumber ? 4 : 3;
          const skorUraian = [0, 1, 2, 3, 4].map((offset) => {
            const val = Number(row[startUraianIdx + offset]);
            return Number.isFinite(val) && val >= 0 ? val : 0;
          });

          parsedStudents.push({
            id: parsedStudents.length + 1,
            nama,
            jk,
            jawabanPG,
            skorUraian,
          });
        });

        if (parsedStudents.length === 0) {
          throw new Error(
            'Tidak ditemukan baris nama peserta didik yang valid. Jika file disimpan sebagai .xlsx baru dari Excel, Anda juga bisa menyimpannya sebagai CSV atau langsung Copy-Paste di tab sebelah.'
          );
        }

        updateActivePackage((pkg) => {
          if (importMode === 'append') {
            const maxId =
              pkg.students.length > 0 ? Math.max(...pkg.students.map((s) => s.id)) : 0;
            const appended = parsedStudents.map((s, idx) => ({
              ...s,
              id: maxId + idx + 1,
            }));
            return {
              ...pkg,
              students: [...pkg.students, ...appended],
            };
          }
          return {
            ...pkg,
            students: parsedStudents,
          };
        });

        setShowImportExcelModal(false);
        showToast(
          `Berhasil mengimpor ${parsedStudents.length} data siswa dari file "${file.name}"!`
        );
      } catch (err) {
        console.error(err);
        showToast(
          err?.message || 'Gagal membaca file. Gunakan template resmi atau tab Copy-Paste.',
          'error'
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // ==========================================================================
  // HANDLERS DASHBOARD (CREATE, DUPLICATE, DELETE, BACKUP/RESTORE)
  // ==========================================================================
  const handleOpenWorkspace = (pkgId, tab = 'input') => {
    setActivePackageId(pkgId);
    setActiveTab(tab);
    setStudentSearch('');
    setViewMode('workspace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenNewModal = () => {
    const refPkg = packagesWithStats[0] || packages[0];
    const parsedRef = parseKelasSemesterValue(refPkg?.metadata?.kelasSemester);
    const kTingkat = refPkg?.metadata?.kelasTingkat || parsedRef.kelas || '1';
    const semVal = refPkg?.metadata?.semester || parsedRef.semester || '2';

    setNewMapelForm({
      mataPelajaran: '',
      kelasTingkat: kTingkat,
      semester: semVal,
      kelasSemester: formatKelasSemesterLabel(kTingkat, semVal),
      tahunPelajaran: refPkg?.metadata?.tahunPelajaran || '2025/2026',
      namaTes: refPkg?.metadata?.namaTes || 'PSAT',
      tanggalTes: new Date().toISOString().slice(0, 10),
      kunciJawaban: 'ABCDABCDABCDABCDABCD',
      jumlahOpsi: 4,
      skorBenar: 5,
      kkm: refPkg?.config?.kkm || 65,
      copyFromPackageId: refPkg?.id || '',
    });
    setShowNewMapelModal(true);
  };

  const handleCreateNewPackage = (e) => {
    e.preventDefault();
    if (!currentTeacher) return;
    const mapelName = newMapelForm.mataPelajaran.trim();
    if (!mapelName) {
      showToast('Nama mata pelajaran wajib diisi.', 'error');
      return;
    }

    const templatePkg = packages.find((p) => p.id === newMapelForm.copyFromPackageId);
    const baseMeta = templatePkg ? templatePkg.metadata : INITIAL_PACKAGES[0].metadata;

    const copiedStudents = templatePkg
      ? templatePkg.students.map((s, idx) => ({
          id: idx + 1,
          nama: s.nama,
          jk: s.jk,
          jawabanPG: '',
          skorUraian: [0, 0, 0, 0, 0],
        }))
      : [
          {
            id: 1,
            nama: 'Peserta Didik 1',
            jk: 'L',
            jawabanPG: '',
            skorUraian: [0, 0, 0, 0, 0],
          },
        ];

    const newId = `pkg-${Date.now()}`;
    const formattedKS = formatKelasSemesterLabel(
      newMapelForm.kelasTingkat,
      newMapelForm.semester
    );

    const newPkg = {
      id: newId,
      teacherId: currentTeacher.id,
      updatedAt: new Date().toISOString(),
      metadata: {
        ...baseMeta,
        namaSekolah: currentTeacher.namaSekolah || baseMeta.namaSekolah,
        mataPelajaran: mapelName.toUpperCase(),
        kelasTingkat: newMapelForm.kelasTingkat,
        semester: newMapelForm.semester,
        kelasSemester: formattedKS,
        tahunPelajaran: newMapelForm.tahunPelajaran.trim() || '2025/2026',
        namaTes: newMapelForm.namaTes,
        tanggalTes: newMapelForm.tanggalTes,
        kompetensiDasar: `Kompetensi Dasar / Tujuan Pembelajaran ${mapelName}`,
        namaPengajar: currentTeacher.namaGuru,
        nipPengajar: currentTeacher.nip,
        kepalaSekolah: currentTeacher.kepalaSekolah || baseMeta.kepalaSekolah,
        nipKepalaSekolah: currentTeacher.nipKepalaSekolah || baseMeta.nipKepalaSekolah,
        tempatTtd: currentTeacher.tempatTtd || baseMeta.tempatTtd,
      },
      config: {
        kunciJawaban: newMapelForm.kunciJawaban.toUpperCase().replace(/[^A-E]/g, '') || 'ABCD',
        jumlahOpsi: Number(newMapelForm.jumlahOpsi) || 4,
        skorBenar: Number(newMapelForm.skorBenar) || 5,
        skorSalah: 0,
        skalaNilai: 100,
        kkm: Number(newMapelForm.kkm) || 65,
        jumlahUraian: 0,
        bobotUraian: [10, 10, 10, 10, 10],
      },
      students: copiedStudents,
    };

    setPackages([newPkg, ...packages]);
    setShowNewMapelModal(false);
    showToast(`Mata pelajaran "${newPkg.metadata.mataPelajaran}" berhasil dibuat!`);
    handleOpenWorkspace(newId, 'input');
  };

  const handleDuplicateTemplate = (sourcePkg) => {
    if (!currentTeacher) return;
    const newId = `pkg-${Date.now()}`;
    const duplicated = {
      id: newId,
      teacherId: currentTeacher.id,
      updatedAt: new Date().toISOString(),
      metadata: {
        ...sourcePkg.metadata,
        mataPelajaran: `${sourcePkg.metadata.mataPelajaran} (Salinan)`,
      },
      config: {
        ...sourcePkg.config,
        bobotUraian: [...(sourcePkg.config.bobotUraian || [10, 10, 10, 10, 10])],
      },
      students: sourcePkg.students.map((s, idx) => ({
        id: idx + 1,
        nama: s.nama,
        jk: s.jk,
        jawabanPG: '',
        skorUraian: [0, 0, 0, 0, 0],
      })),
    };

    setPackages([duplicated, ...packages]);
    showToast(
      `Template ${sourcePkg.students.length} siswa disalin! Silakan ganti nama mata pelajaran & kunci jawaban.`
    );
  };

  const handleConfirmDeletePackage = () => {
    if (!deleteConfirmPkg) return;
    const nextList = packages.filter((p) => p.id !== deleteConfirmPkg.id);
    setPackages(nextList);
    const remainingMine = nextList.filter(
      (p) => (p.teacherId || DEFAULT_TEACHER_MAYA_ID) === currentTeacher?.id
    );
    if (activePackageId === deleteConfirmPkg.id && remainingMine.length > 0) {
      setActivePackageId(remainingMine[0].id);
    }
    showToast(`Paket "${deleteConfirmPkg.metadata.mataPelajaran}" telah dihapus.`);
    setDeleteConfirmPkg(null);
  };

  // Backup data akun guru aktif ke JSON
  const handleExportJSONBackup = () => {
    const payload = {
      app: `Sistem Analisis Butir Soal Multi-Guru (${APP_VERSION})`,
      exportedAt: new Date().toISOString(),
      teacher: currentTeacher
        ? {
            id: currentTeacher.id,
            username: currentTeacher.username,
            namaGuru: currentTeacher.namaGuru,
          }
        : null,
      packages: packagesWithStats.map(({ stats: _ignore, ...rest }) => rest),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeUser = (currentTeacher?.username || 'guru').replace(/[^a-z0-9_-]/gi, '_');
    link.href = url;
    link.download = `Backup_Analisis_${safeUser}_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('File backup JSON berhasil diunduh.');
  };

  // Restore data dari file JSON ke akun guru aktif
  const handleImportJSONBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file || !currentTeacher) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        const importedPackages = Array.isArray(parsed) ? parsed : parsed.packages;
        if (!Array.isArray(importedPackages) || importedPackages.length === 0) {
          throw new Error('Format file backup tidak valid.');
        }

        const scopedImported = importedPackages.map((pkg, idx) => ({
          ...pkg,
          id: pkg.id ? `${pkg.id}-${Date.now()}-${idx}` : `pkg-${Date.now()}-${idx}`,
          teacherId: currentTeacher.id,
        }));

        setPackages((prev) => [...scopedImported, ...prev]);
        setActivePackageId(scopedImported[0].id);
        showToast(
          `Berhasil memulihkan ${scopedImported.length} paket ke akun ${currentTeacher.namaGuru}!`
        );
      } catch {
        showToast('Gagal membaca file backup JSON. Pastikan format sesuai.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // ==========================================================================
  // HANDLERS UPDATE DATA DI DALAM WORKSPACE AKTIF
  // ==========================================================================
  const updateActivePackage = (updaterFn) => {
    if (!activePackage) return;
    setPackages((prev) =>
      prev.map((pkg) => {
        if (pkg.id !== activePackage.id) return pkg;
        const { stats: _ignoreStats, ...cleanBase } = pkg;
        return {
          ...updaterFn(cleanBase),
          updatedAt: new Date().toISOString(),
        };
      })
    );
  };

  const handleUpdateMetadata = (field, value) => {
    updateActivePackage((pkg) => ({
      ...pkg,
      metadata: { ...pkg.metadata, [field]: value },
    }));
  };

  const handleUpdateClassSemester = ({ kelasTingkat, semester, kelasSemester }) => {
    updateActivePackage((pkg) => ({
      ...pkg,
      metadata: {
        ...pkg.metadata,
        kelasTingkat,
        semester,
        kelasSemester,
      },
    }));
  };

  const handleUpdateConfig = (field, value) => {
    updateActivePackage((pkg) => ({
      ...pkg,
      config: { ...pkg.config, [field]: value },
    }));
  };

  const handleAddStudent = () => {
    updateActivePackage((pkg) => {
      const nextId =
        pkg.students.length > 0 ? Math.max(...pkg.students.map((s) => s.id)) + 1 : 1;
      return {
        ...pkg,
        students: [
          ...pkg.students,
          {
            id: nextId,
            nama: `Peserta Didik ${nextId}`,
            jk: 'L',
            jawabanPG: '',
            skorUraian: [0, 0, 0, 0, 0],
          },
        ],
      };
    });
    showToast('Baris siswa baru ditambahkan.');
  };

  const handleDeleteStudent = (studentId) => {
    updateActivePackage((pkg) => ({
      ...pkg,
      students: pkg.students.filter((s) => s.id !== studentId),
    }));
    showToast('Data siswa dihapus.');
  };

  const handleUpdateStudent = (studentId, field, value) => {
    updateActivePackage((pkg) => ({
      ...pkg,
      students: pkg.students.map((s) => {
        if (s.id !== studentId) return s;
        if (field === 'jawabanPG') {
          const clean = value.toUpperCase().replace(/[^A-E?-]/g, '');
          return { ...s, jawabanPG: clean };
        }
        return { ...s, [field]: value };
      }),
    }));
  };

  const handleUpdateUraianScore = (studentId, uraianIdx, val) => {
    const numVal = val === '' ? 0 : Number(val);
    updateActivePackage((pkg) => ({
      ...pkg,
      students: pkg.students.map((s) => {
        if (s.id !== studentId) return s;
        const nextUraian = [...(s.skorUraian || [0, 0, 0, 0, 0])];
        nextUraian[uraianIdx] = numVal;
        return { ...s, skorUraian: nextUraian };
      }),
    }));
  };

  const handleResetToDefault = () => {
    if (!currentTeacher) return;
    if (currentTeacher.id === DEFAULT_TEACHER_MAYA_ID) {
      setPackages(INITIAL_PACKAGES);
      setActivePackageId(DEFAULT_PACKAGE_ID);
      showToast('Data dikembalikan ke data awal SDN Roham Raya (Bahasa Banjar).');
    } else {
      showToast('Gunakan tombol + Tambah Mata Pelajaran untuk menambah paket baru.');
    }
  };

  const handleImportPasteExcel = () => {
    const lines = pasteText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      showToast('Tidak ada teks yang ditempel.', 'error');
      return;
    }

    const parsed = lines.map((line, idx) => {
      const parts = line.includes('\t')
        ? line.split('\t')
        : line.includes(';')
        ? line.split(';')
        : line.split(',');

      const nama = (parts[0] || `Siswa ${idx + 1}`).trim();
      let jk = 'L';
      let jawaban = '';

      if (parts.length >= 3) {
        const col2 = parts[1].trim().toUpperCase();
        if (col2 === 'L' || col2 === 'P') {
          jk = col2;
          jawaban = parts[2].trim().toUpperCase().replace(/[^A-E?-]/g, '');
        } else {
          jawaban = col2.replace(/[^A-E?-]/g, '');
        }
      } else if (parts.length === 2) {
        jawaban = parts[1].trim().toUpperCase().replace(/[^A-E?-]/g, '');
      }

      return {
        id: idx + 1,
        nama,
        jk,
        jawabanPG: jawaban,
        skorUraian: [0, 0, 0, 0, 0],
      };
    });

    updateActivePackage((pkg) => {
      if (importMode === 'append') {
        const maxId = pkg.students.length > 0 ? Math.max(...pkg.students.map((s) => s.id)) : 0;
        const appended = parsed.map((s, idx) => ({ ...s, id: maxId + idx + 1 }));
        return { ...pkg, students: [...pkg.students, ...appended] };
      }
      return { ...pkg, students: parsed };
    });

    setShowImportExcelModal(false);
    setPasteText('');
    showToast(`Berhasil mengimpor ${parsed.length} data siswa ke ${activePackage.metadata.mataPelajaran}.`);
  };

  const handleExportCSV = () => {
    const { metadata, stats } = activePackage;
    const headers = [
      'No',
      'Nama Peserta Didik',
      'L/P',
      'Jawaban PG',
      'Pola Koreksi',
      'Benar PG',
      'Salah PG',
      'Skor PG',
      'Skor Uraian',
      'Total Skor',
      'Nilai Akhir',
      'Status Ketuntasan',
    ];

    const rows = stats.processedStudents.map((s, idx) => [
      idx + 1,
      `"${s.nama}"`,
      s.jk,
      s.ansClean,
      s.polaKoreksi,
      s.benarPG,
      s.salahPG,
      s.skorPG,
      s.skorUraianTotal,
      s.totalSkor,
      s.nilaiAkhir.toFixed(2),
      s.isTuntas ? 'TUNTAS' : 'TIDAK TUNTAS',
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `Analisis_${metadata.mataPelajaran.replace(/\s+/g, '_')}_${metadata.namaTes}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('File CSV berhasil diunduh.');
  };

  // Filtered students di dalam workspace
  const filteredStudents = useMemo(() => {
    if (!activePackage) return [];
    const list = activePackage.stats.processedStudents;
    if (!studentSearch.trim()) return list;
    const q = studentSearch.toLowerCase();
    return list.filter((s) => s.nama.toLowerCase().includes(q));
  }, [activePackage, studentSearch]);

  // Data Grafik
  const difficultyChartData = useMemo(() => {
    if (!activePackage) return [];
    return activePackage.stats.itemAnalysis.map((item) => ({
      name: `No.${item.nomor}`,
      kesukaran: Number(item.pValue.toFixed(2)),
      dayaBeda: Number(item.dIndex.toFixed(2)),
    }));
  }, [activePackage]);

  // Tampilkan Panel Admin jika sedang sesi Admin
  if (authState.isAdminSession) {
    return (
      <>
        {notification && (
          <div className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg border border-slate-700 text-sm">
            {notification.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
        )}
        <AdminPanel
          teachers={authState.teachers}
          onResetTeacherPassword={handleResetTeacherPassword}
          onDeleteTeacherAccount={handleDeleteTeacherAccount}
          onLoginAsTeacher={handleLoginSuccess}
          onLogoutAdmin={handleLogout}
        />
      </>
    );
  }

  // Tampilkan Halaman Login jika belum ada guru yang masuk
  if (!currentTeacher) {
    return (
      <>
        {notification && (
          <div className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg border border-slate-700 text-sm">
            {notification.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
        )}
        <LoginScreen
          teachers={authState.teachers}
          onLoginSuccess={handleLoginSuccess}
          onRegisterTeacher={handleRegisterTeacher}
          onAdminLoginSuccess={handleAdminLoginSuccess}
        />
      </>
    );
  }

  // ==========================================================================
  // RENDER UI UTAMA (SETELAH LOGIN GURU)
  // ==========================================================================
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col justify-between">
      <div>
        {/* STYLE KHUSUS CETAK */}
        <style>{`
          @media print {
            body {
              background: white !important;
              color: black !important;
              font-size: 11pt;
            }
            .no-print {
              display: none !important;
            }
            .print-container {
              box-shadow: none !important;
              border: none !important;
              padding: 0 !important;
              margin: 0 !important;
              max-width: 100% !important;
            }
            table {
              page-break-inside: auto;
            }
            tr {
              page-break-inside: avoid;
              page-break-after: auto;
            }
          }
        `}</style>

        {/* TOAST NOTIFICATION */}
        {notification && (
          <div className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg border border-slate-700 text-sm">
            {notification.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
        )}

        {/* ==================================================================== */}
        {/* TOP HEADER NAVBAR                                                    */}
        {/* ==================================================================== */}
        <header className="no-print bg-white border-b border-slate-200 sticky top-0 z-30 shadow-2xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between py-3.5 gap-3">
              {/* Kiri: Brand / Tombol Kembali + Info Akun Guru */}
              <div className="flex items-center gap-3">
                {viewMode === 'workspace' ? (
                  <button
                    onClick={() => setViewMode('dashboard')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-xl transition cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Dashboard
                  </button>
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-teal-700 flex items-center justify-center text-white shadow-sm shrink-0">
                    <Calculator className="w-5 h-5" />
                  </div>
                )}

                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                      {viewMode === 'dashboard'
                        ? 'Dashboard Analisis Butir Soal'
                        : `Analisis: ${activePackage?.metadata.mataPelajaran}`}
                    </h1>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-700 border border-slate-200">
                      {APP_VERSION}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <Check className="w-3 h-3" />
                      {lastSavedTime}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 flex items-center gap-1.5 flex-wrap">
                    <span className="font-semibold text-teal-800">{currentTeacher.namaGuru}</span>
                    <span>•</span>
                    <span>
                      {viewMode === 'dashboard'
                        ? `${currentTeacher.namaSekolah} • Akun: @${currentTeacher.username}`
                        : `${activePackage?.metadata.namaSekolah} • ${activePackage?.metadata.kelasSemester} • ${activePackage?.metadata.namaTes}`}
                    </span>
                  </p>
                </div>
              </div>

              {/* Kanan: Kontrol Kontekstual + Tombol Keluar Akun */}
              {viewMode === 'dashboard' ? (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json"
                    onChange={handleImportJSONBackup}
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-slate-500" />
                    Impor (.json)
                  </button>
                  <button
                    onClick={handleExportJSONBackup}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition cursor-pointer"
                  >
                    <FileJson className="w-3.5 h-3.5 text-teal-600" />
                    Ekspor (.json)
                  </button>
                  <button
                    onClick={handleOpenNewModal}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg shadow-2xs transition cursor-pointer"
                  >
                    <FolderPlus className="w-4 h-4" />
                    + Tambah Mata Pelajaran
                  </button>
                  <button
                    onClick={handleLogout}
                    title="Keluar dari akun guru"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Keluar
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <select
                      value={activePackage?.id || ''}
                      onChange={(e) => {
                        setActivePackageId(e.target.value);
                        setStudentSearch('');
                      }}
                      aria-label="Pilih Mata Pelajaran"
                      className="appearance-none pl-3 pr-8 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200/80 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer"
                    >
                      {packagesWithStats.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.metadata.mataPelajaran} ({p.metadata.kelasSemester} - {p.metadata.namaTes})
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>

                  <button
                    onClick={handleDownloadExcelTemplate}
                    title="Unduh template file Excel (.xls) untuk mengisi data siswa"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg transition cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5 text-emerald-700" />
                    Template Excel
                  </button>

                  <button
                    onClick={() => {
                      setImportModalTab('file');
                      setShowImportExcelModal(true);
                    }}
                    title="Import data siswa dari file Excel (.xls/.csv) atau tempel dari Excel"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-300 rounded-lg transition cursor-pointer"
                  >
                    <FileUp className="w-3.5 h-3.5 text-teal-700" />
                    Import Excel
                  </button>

                  <button
                    onClick={handleExportCSV}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-600" />
                    Unduh CSV
                  </button>

                  <button
                    onClick={handleLogout}
                    title="Keluar dari akun guru"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Keluar
                  </button>
                </div>
              )}
            </div>

            {/* NAVIGATION TABS (HANYA MUNCUL SAAT DI WORKSPACE MATA PELAJARAN) */}
            {viewMode === 'workspace' && (
              <nav className="flex space-x-1 overflow-x-auto pb-px -mb-px">
                {[
                  { id: 'input', label: '1. Data & Input Nilai', icon: Users },
                  { id: 'matrix', label: '2. Matriks Jawaban', icon: FileSpreadsheet },
                  { id: 'psychometric', label: '3. Analisis Butir Soal', icon: BarChart3 },
                  { id: 'report', label: '4. Laporan & Cetak', icon: Printer },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition cursor-pointer ${
                        isActive
                          ? 'border-teal-700 text-teal-700 bg-teal-50/50'
                          : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {tab.label}
                    </button>
                  );
                })}
              </nav>
            )}
          </div>
        </header>

        {/* ==================================================================== */}
        {/* VIEW 1: DASHBOARD UTAMA (DAFTAR MATA PELAJARAN)                      */}
        {/* ==================================================================== */}
        {viewMode === 'dashboard' && (
          <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
            {/* BANNER RINGKASAN GLOBAL LINTAS MATA PELAJARAN */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">Total Mata Pelajaran</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">
                    {globalStats.totalMapel}{' '}
                    <span className="text-xs font-normal text-slate-500">Paket Ujian</span>
                  </p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                  <LayoutDashboard className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">Total Lembar Jawaban</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">
                    {globalStats.totalSiswaEntries}{' '}
                    <span className="text-xs font-normal text-slate-500">Entri Siswa</span>
                  </p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">Rata-Rata Nilai Semua Mapel</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">
                    {globalStats.avgNilaiAll.toFixed(1)}
                  </p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                  <Award className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">Rata-Rata Ketuntasan</p>
                  <p className="text-2xl font-bold text-teal-700 mt-1">
                    {globalStats.avgKetuntasan.toFixed(1)}%
                  </p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>
            </div>

            {/* TOOLBAR FILTER & PENCARIAN MATA PELAJARAN */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 flex-1">
                <div className="relative flex-1 min-w-[210px] max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Cari mata pelajaran, jenis tes, atau kelas..."
                    value={dashSearch}
                    onChange={(e) => setDashSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                  />
                </div>

                <select
                  value={filterKelas}
                  onChange={(e) => setFilterKelas(e.target.value)}
                  aria-label="Filter Kelas 1 sampai 6"
                  className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer"
                >
                  <option value="ALL">Semua Kelas (1–6)</option>
                  {CLASS_LEVEL_OPTIONS.map((k) => (
                    <option key={k} value={k}>
                      Kelas {k}
                    </option>
                  ))}
                </select>

                <select
                  value={filterSemester}
                  onChange={(e) => setFilterSemester(e.target.value)}
                  aria-label="Filter Semester 1 atau 2"
                  className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer"
                >
                  <option value="ALL">Semua Semester</option>
                  {SEMESTER_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      Semester {s}
                    </option>
                  ))}
                </select>

                <select
                  value={filterTahun}
                  onChange={(e) => setFilterTahun(e.target.value)}
                  aria-label="Filter Tahun Pelajaran"
                  className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer"
                >
                  <option value="ALL">Semua Tahun Pelajaran</option>
                  {uniqueTahunOptions.map((t) => (
                    <option key={t} value={t}>
                      TP {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleResetToDefault}
                  title="Kembalikan data contoh awal"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Default
                </button>
              </div>
            </div>

            {/* TIPS WORKFLOW UNTUK PENGGUNA */}
            <div className="bg-teal-900 text-white rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-teal-800 text-emerald-300 shrink-0 mt-0.5">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold">
                    Baru di {APP_VERSION}: Unduh Template Excel & Import Data Siswa Otomatis!
                  </h2>
                  <p className="text-xs text-teal-100 mt-1 leading-relaxed">
                    Buka paket mata pelajaran pilihan Anda, lalu gunakan tombol{' '}
                    <strong className="text-white">Template Excel</strong> untuk mengunduh format
                    file Excel siap isi, kemudian unggah kembali lewat menu{' '}
                    <strong className="text-white">Import Excel</strong>. Anda juga dapat memakai{' '}
                    <strong className="text-white">Duplikat</strong> untuk menyalin daftar siswa
                    antar mata pelajaran.
                  </p>
                </div>
              </div>
              <button
                onClick={handleOpenNewModal}
                className="px-4 py-2 text-xs font-bold text-teal-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg shrink-0 transition cursor-pointer"
              >
                + Buat Mapel Baru
              </button>
            </div>

            {/* GRID KARTU MATA PELAJARAN (SUBJECT CARDS) */}
            {filteredDashboardPackages.length === 0 ? (
              <div className="bg-white rounded-xl border border-dashed border-slate-300 p-12 text-center">
                <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <h3 className="text-sm font-bold text-slate-800">
                  Tidak ada paket mata pelajaran yang cocok
                </h3>
                <p className="text-xs text-slate-500 mt-1 mb-4">
                  Coba ubah kata kunci pencarian atau tambahkan paket mata pelajaran baru.
                </p>
                <button
                  onClick={handleOpenNewModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Tambah Mata Pelajaran
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredDashboardPackages.map((pkg) => {
                  const { metadata, config, stats } = pkg;
                  const isCompletedInput = pkg.students.some((s) => (s.jawabanPG || '').length > 0);

                  return (
                    <div
                      key={pkg.id}
                      className="bg-white rounded-2xl border border-slate-200 hover:border-teal-400 shadow-2xs hover:shadow-md transition flex flex-col justify-between overflow-hidden"
                    >
                      <div>
                        <div className="p-5 pb-4 border-b border-slate-100">
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                              {metadata.namaTes} • {metadata.kelasSemester}
                            </span>
                            <span className="text-[11px] text-slate-400 flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {metadata.tanggalTes}
                            </span>
                          </div>

                          <h3 className="text-lg font-extrabold text-slate-900 tracking-tight line-clamp-1">
                            {metadata.mataPelajaran}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                            {metadata.namaSekolah} • TP {metadata.tahunPelajaran || '2025/2026'}
                          </p>
                        </div>

                        <div className="p-5 space-y-4">
                          <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 p-3 rounded-xl border border-slate-100">
                            <div>
                              <div className="text-[11px] text-slate-500">Peserta</div>
                              <div className="text-sm font-bold text-slate-900">
                                {stats.nStudents} <span className="text-[10px] font-normal">Siswa</span>
                              </div>
                            </div>
                            <div className="border-x border-slate-200">
                              <div className="text-[11px] text-slate-500">Butir Soal</div>
                              <div className="text-sm font-bold text-slate-900">
                                {stats.numItemsPG}{' '}
                                <span className="text-[10px] font-normal">
                                  PG{stats.numUraian > 0 ? `+${stats.numUraian}U` : ''}
                                </span>
                              </div>
                            </div>
                            <div>
                              <div className="text-[11px] text-slate-500">Rata-Rata</div>
                              <div className="text-sm font-bold text-teal-700">
                                {isCompletedInput ? stats.meanNilai.toFixed(1) : '-'}
                              </div>
                            </div>
                          </div>

                          <div>
                            <div className="flex items-center justify-between text-xs mb-1.5">
                              <span className="text-slate-600 font-medium">
                                Ketuntasan (KKM {config.kkm})
                              </span>
                              <span className="font-bold text-slate-900">
                                {isCompletedInput
                                  ? `${stats.persentaseTuntas.toFixed(1)}% (${stats.jumlahTuntas}/${stats.nStudents})`
                                  : 'Belum ada jawaban'}
                              </span>
                            </div>
                            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-teal-600 rounded-full transition-all duration-300"
                                style={{
                                  width: `${isCompletedInput ? Math.min(100, stats.persentaseTuntas) : 0}%`,
                                }}
                              />
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                            <div>
                              <span className="text-slate-500">Reliabilitas KR-20: </span>
                              <span className={`font-bold ${stats.tafsiranKR20.color}`}>
                                {isCompletedInput ? stats.kr20.toFixed(3) : '-'}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold text-[10px]">
                                {stats.summaryQuality.baik} Baik
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 font-semibold text-[10px]">
                                {stats.summaryQuality.revisi} Rev
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="px-5 py-3.5 bg-slate-50/80 border-t border-slate-200/80 flex items-center justify-between gap-2">
                        <button
                          onClick={() => handleOpenWorkspace(pkg.id, 'input')}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition cursor-pointer shadow-2xs"
                        >
                          Buka Analisis
                        </button>

                        <button
                          onClick={() => handleDuplicateTemplate(pkg)}
                          title="Duplikat daftar siswa untuk mata pelajaran lain"
                          className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5 text-teal-700" />
                          <span className="hidden sm:inline">Duplikat</span>
                        </button>

                        <button
                          onClick={() => setDeleteConfirmPkg(pkg)}
                          title="Hapus paket mata pelajaran ini"
                          className="p-2 text-slate-400 hover:text-rose-600 bg-white hover:bg-rose-50 border border-slate-300 hover:border-rose-200 rounded-lg transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </main>
        )}

        {/* ==================================================================== */}
        {/* VIEW 2: WORKSPACE ANALISIS MATA PELAJARAN (4 TAB)                    */}
        {/* ==================================================================== */}
        {viewMode === 'workspace' && activePackage && (
          <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {/* KPI SUMMARY CARDS */}
            <div className="no-print grid grid-cols-2 lg:grid-cols-5 gap-3.5 mb-6">
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
                  <span>Peserta & Butir Soal</span>
                  <BookOpen className="w-4 h-4 text-teal-600" />
                </div>
                <div className="text-xl font-bold text-slate-900">
                  {activePackage.stats.nStudents}{' '}
                  <span className="text-xs font-normal text-slate-500">Siswa</span> •{' '}
                  {activePackage.stats.numItemsPG}{' '}
                  <span className="text-xs font-normal text-slate-500">PG</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  KKM:{' '}
                  <span className="font-semibold text-slate-700">{activePackage.config.kkm}</span>{' '}
                  (Skala {activePackage.config.skalaNilai})
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
                  <span>Rata-Rata Nilai</span>
                  <Award className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-xl font-bold text-slate-900">
                  {activePackage.stats.meanNilai.toFixed(2)}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  Min: {activePackage.stats.minNilai.toFixed(1)} • Maks:{' '}
                  {activePackage.stats.maxNilai.toFixed(1)}
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
                  <span>Ketuntasan Klasikal</span>
                  <CheckCircle2 className="w-4 h-4 text-teal-500" />
                </div>
                <div className="text-xl font-bold text-teal-700">
                  {activePackage.stats.persentaseTuntas.toFixed(1)}%
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {activePackage.stats.jumlahTuntas} Tuntas • {activePackage.stats.jumlahTidakTuntas}{' '}
                  Belum
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
                  <span>Reliabilitas (KR-20)</span>
                  <BarChart3 className="w-4 h-4 text-teal-600" />
                </div>
                <div className="text-xl font-bold text-slate-900">
                  {activePackage.stats.kr20.toFixed(3)}
                </div>
                <div
                  className={`text-[11px] font-medium mt-1 ${activePackage.stats.tafsiranKR20.color}`}
                >
                  Kategori: {activePackage.stats.tafsiranKR20.label}
                </div>
              </div>

              <div className="col-span-2 lg:col-span-1 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
                  <span>Kualitas Butir Soal</span>
                  <Info className="w-4 h-4 text-amber-500" />
                </div>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="px-2 py-0.5 text-xs font-semibold rounded bg-emerald-100 text-emerald-800">
                    {activePackage.stats.summaryQuality.baik} Baik
                  </span>
                  <span className="px-2 py-0.5 text-xs font-semibold rounded bg-amber-100 text-amber-800">
                    {activePackage.stats.summaryQuality.revisi} Revisi
                  </span>
                  <span className="px-2 py-0.5 text-xs font-semibold rounded bg-rose-100 text-rose-800">
                    {activePackage.stats.summaryQuality.ditolak} Tolak
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1.5">
                  Kelompok atas/bawah: {activePackage.stats.groupSize} siswa (27%)
                </div>
              </div>
            </div>

            {/* ================================================================== */}
            {/* TAB 1: DATA & INPUT NILAI                                          */}
            {/* ================================================================== */}
            {activeTab === 'input' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Identitas Ujian */}
                  <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
                    <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-teal-600"></span>
                      Identitas Satuan Pendidikan & Mata Pelajaran
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Nama Sekolah
                        </label>
                        <input
                          type="text"
                          value={activePackage.metadata.namaSekolah}
                          onChange={(e) => handleUpdateMetadata('namaSekolah', e.target.value)}
                          className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Mata Pelajaran
                        </label>
                        <input
                          type="text"
                          value={activePackage.metadata.mataPelajaran}
                          onChange={(e) => handleUpdateMetadata('mataPelajaran', e.target.value)}
                          className="w-full px-3 py-1.5 font-semibold text-teal-900 bg-teal-50/40 border border-teal-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <ClassSemesterSelector
                          kelasTingkat={activePackage.metadata.kelasTingkat}
                          semester={activePackage.metadata.semester}
                          kelasSemesterLabel={activePackage.metadata.kelasSemester}
                          onChange={handleUpdateClassSemester}
                        />
                      </div>
                      <div>
                        <AcademicYearInput
                          value={activePackage.metadata.tahunPelajaran || '2025/2026'}
                          onChange={(val) => handleUpdateMetadata('tahunPelajaran', val)}
                          listId="workspace-tahun-ajaran-list"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Nama Tes / Evaluasi
                        </label>
                        <input
                          type="text"
                          value={activePackage.metadata.namaTes}
                          onChange={(e) => handleUpdateMetadata('namaTes', e.target.value)}
                          className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Tanggal Pelaksanaan
                        </label>
                        <input
                          type="date"
                          value={activePackage.metadata.tanggalTes}
                          onChange={(e) => handleUpdateMetadata('tanggalTes', e.target.value)}
                          className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Guru Kelas / Mata Pelajaran
                        </label>
                        <input
                          type="text"
                          value={activePackage.metadata.namaPengajar}
                          onChange={(e) => handleUpdateMetadata('namaPengajar', e.target.value)}
                          className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          NIP Pengajar
                        </label>
                        <input
                          type="text"
                          value={activePackage.metadata.nipPengajar}
                          onChange={(e) => handleUpdateMetadata('nipPengajar', e.target.value)}
                          className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Kepala Sekolah
                        </label>
                        <input
                          type="text"
                          value={activePackage.metadata.kepalaSekolah}
                          onChange={(e) => handleUpdateMetadata('kepalaSekolah', e.target.value)}
                          className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          NIP Kepala Sekolah
                        </label>
                        <input
                          type="text"
                          value={activePackage.metadata.nipKepalaSekolah}
                          onChange={(e) => handleUpdateMetadata('nipKepalaSekolah', e.target.value)}
                          className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Tempat Penandatanganan
                        </label>
                        <input
                          type="text"
                          value={activePackage.metadata.tempatTtd}
                          onChange={(e) => handleUpdateMetadata('tempatTtd', e.target.value)}
                          placeholder="Contoh: Roham Raya"
                          className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Tanggal Penandatanganan Laporan
                        </label>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={activePackage.metadata.tanggalTtd}
                            onChange={(e) => handleUpdateMetadata('tanggalTtd', e.target.value)}
                            placeholder="Contoh: 08 Juni 2026"
                            className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                          />
                          <input
                            type="date"
                            title="Pilih dari kalender"
                            onChange={(e) => {
                              const formatted = formatIndonesianDate(e.target.value);
                              if (formatted) handleUpdateMetadata('tanggalTtd', formatted);
                            }}
                            className="w-10 px-1.5 py-1.5 border border-slate-300 rounded-lg bg-slate-50 hover:bg-slate-100 cursor-pointer outline-none"
                          />
                        </div>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Kompetensi Dasar / Tujuan Pembelajaran
                        </label>
                        <input
                          type="text"
                          value={activePackage.metadata.kompetensiDasar}
                          onChange={(e) => handleUpdateMetadata('kompetensiDasar', e.target.value)}
                          className="w-full px-3 py-1.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Konfigurasi Kunci Jawaban & Skoring */}
                  <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between">
                    <div>
                      <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                        Kunci Jawaban & Parameter Penilaian
                      </h2>

                      <div className="space-y-3.5 text-sm">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-medium text-slate-600">
                              Kunci Jawaban Pilihan Ganda (A–E)
                            </label>
                            <span className="text-xs font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded">
                              {activePackage.config.kunciJawaban.length} Soal PG
                            </span>
                          </div>
                          <input
                            type="text"
                            value={activePackage.config.kunciJawaban}
                            onChange={(e) =>
                              handleUpdateConfig(
                                'kunciJawaban',
                                e.target.value.toUpperCase().replace(/[^A-E]/g, '')
                              )
                            }
                            placeholder="Contoh: AAABBBABBA..."
                            className="w-full px-3 py-2 font-mono tracking-widest uppercase border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:ring-2 focus:ring-teal-600 outline-none text-slate-900 font-semibold"
                          />
                        </div>

                        <div className="grid grid-cols-3 gap-2.5">
                          <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">
                              Jumlah Opsi
                            </label>
                            <select
                              value={activePackage.config.jumlahOpsi}
                              onChange={(e) =>
                                handleUpdateConfig('jumlahOpsi', Number(e.target.value))
                              }
                              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white outline-none focus:ring-2 focus:ring-teal-600"
                            >
                              <option value={2}>2 (A - B)</option>
                              <option value={3}>3 (A - C)</option>
                              <option value={4}>4 (A - D)</option>
                              <option value={5}>5 (A - E)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">
                              Skor Benar
                            </label>
                            <input
                              type="number"
                              value={activePackage.config.skorBenar}
                              onChange={(e) =>
                                handleUpdateConfig('skorBenar', Number(e.target.value))
                              }
                              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-teal-600"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">
                              Skor Salah
                            </label>
                            <input
                              type="number"
                              value={activePackage.config.skorSalah}
                              onChange={(e) =>
                                handleUpdateConfig('skorSalah', Number(e.target.value))
                              }
                              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-teal-600"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2.5">
                          <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">
                              Skala Nilai
                            </label>
                            <input
                              type="number"
                              value={activePackage.config.skalaNilai}
                              onChange={(e) =>
                                handleUpdateConfig('skalaNilai', Number(e.target.value))
                              }
                              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-teal-600"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">
                              KKM / KKTP
                            </label>
                            <input
                              type="number"
                              value={activePackage.config.kkm}
                              onChange={(e) => handleUpdateConfig('kkm', Number(e.target.value))}
                              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-teal-600"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">
                              Soal Uraian
                            </label>
                            <select
                              value={activePackage.config.jumlahUraian}
                              onChange={(e) =>
                                handleUpdateConfig('jumlahUraian', Number(e.target.value))
                              }
                              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white outline-none focus:ring-2 focus:ring-teal-600"
                            >
                              <option value={0}>0 (Hanya PG)</option>
                              <option value={1}>1 Soal</option>
                              <option value={2}>2 Soal</option>
                              <option value={3}>3 Soal</option>
                              <option value={4}>4 Soal</option>
                              <option value={5}>5 Soal</option>
                            </select>
                          </div>
                        </div>

                        {activePackage.config.jumlahUraian > 0 && (
                          <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-lg">
                            <div className="text-xs font-semibold text-amber-800 mb-2">
                              Skor Maksimal Tiap Soal Uraian:
                            </div>
                            <div className="grid grid-cols-5 gap-2">
                              {Array.from({ length: activePackage.config.jumlahUraian }).map(
                                (_, idx) => (
                                  <div key={idx}>
                                    <label className="block text-[10px] text-amber-700 mb-0.5">
                                      Uraian #{idx + 1}
                                    </label>
                                    <input
                                      type="number"
                                      min="1"
                                      value={activePackage.config.bobotUraian[idx]}
                                      onChange={(e) => {
                                        const nextBobot = [...activePackage.config.bobotUraian];
                                        nextBobot[idx] = Number(e.target.value);
                                        handleUpdateConfig('bobotUraian', nextBobot);
                                      }}
                                      className="w-full px-2 py-1 text-xs bg-white border border-amber-300 rounded outline-none"
                                    />
                                  </div>
                                )
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span>Skor Maksimal Total:</span>
                      <span className="font-bold text-slate-800">
                        {activePackage.stats.maxTotalSkor} poin
                      </span>
                    </div>
                  </div>
                </div>

                {/* TABEL INPUT JAWABAN SISWA */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
                  <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        Daftar Jawaban & Perolehan Nilai Peserta Didik
                      </h3>
                      <p className="text-xs text-slate-500">
                        Input manual di tabel bawah atau gunakan{' '}
                        <span className="font-semibold text-emerald-700">Template Excel</span> &amp;{' '}
                        <span className="font-semibold text-teal-700">Import Excel</span>. Panjang
                        karakter ideal:{' '}
                        <span className="font-semibold text-teal-700">
                          {activePackage.stats.numItemsPG} karakter
                        </span>
                        .
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="Cari nama siswa..."
                          value={studentSearch}
                          onChange={(e) => setStudentSearch(e.target.value)}
                          className="pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none w-44"
                        />
                      </div>
                      <button
                        onClick={handleDownloadExcelTemplate}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg transition cursor-pointer"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        Unduh Template Excel
                      </button>
                      <button
                        onClick={() => {
                          setImportModalTab('file');
                          setShowImportExcelModal(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-300 rounded-lg transition cursor-pointer"
                      >
                        <FileUp className="w-3.5 h-3.5" />
                        Import Data Siswa
                      </button>
                      <button
                        onClick={handleAddStudent}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition cursor-pointer shadow-2xs"
                      >
                        <Plus className="w-4 h-4" />
                        Tambah Siswa
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left border-collapse">
                      <thead className="bg-slate-100/80 text-slate-700 text-xs uppercase font-semibold border-b border-slate-200">
                        <tr>
                          <th className="py-3 px-3 text-center w-10">No</th>
                          <th className="py-3 px-3 min-w-[180px]">Nama Peserta Didik</th>
                          <th className="py-3 px-2 text-center w-16">L/P</th>
                          <th className="py-3 px-3 min-w-[230px]">
                            Rincian Jawaban PG ({activePackage.stats.numItemsPG} Soal)
                          </th>
                          {activePackage.config.jumlahUraian > 0 &&
                            Array.from({ length: activePackage.config.jumlahUraian }).map(
                              (_, idx) => (
                                <th key={idx} className="py-3 px-2 text-center w-16 bg-amber-50/60">
                                  U{idx + 1}
                                </th>
                              )
                            )}
                          <th className="py-3 px-2 text-center">B</th>
                          <th className="py-3 px-2 text-center">S</th>
                          <th className="py-3 px-2 text-center">Total</th>
                          <th className="py-3 px-3 text-center">Nilai</th>
                          <th className="py-3 px-3 text-center">Status</th>
                          <th className="py-3 px-2 text-center w-10">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredStudents.map((student, idx) => (
                          <tr key={student.id} className="hover:bg-slate-50/80 transition">
                            <td className="py-2 px-3 text-center text-slate-500 font-medium text-xs">
                              {idx + 1}
                            </td>
                            <td className="py-2 px-3">
                              <input
                                type="text"
                                value={student.nama}
                                onChange={(e) =>
                                  handleUpdateStudent(student.id, 'nama', e.target.value)
                                }
                                className="w-full bg-transparent hover:bg-white focus:bg-white px-2 py-1 rounded border border-transparent focus:border-teal-500 outline-none font-medium text-slate-800"
                              />
                            </td>
                            <td className="py-2 px-2 text-center">
                              <select
                                value={student.jk}
                                onChange={(e) =>
                                  handleUpdateStudent(student.id, 'jk', e.target.value)
                                }
                                className="bg-slate-50 border border-slate-200 rounded px-1.5 py-1 text-xs font-medium outline-none"
                              >
                                <option value="L">L</option>
                                <option value="P">P</option>
                              </select>
                            </td>
                            <td className="py-2 px-3">
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={student.jawabanPG}
                                  placeholder="Ketik jawaban..."
                                  onChange={(e) =>
                                    handleUpdateStudent(student.id, 'jawabanPG', e.target.value)
                                  }
                                  className={`w-full font-mono text-xs tracking-wider uppercase px-2.5 py-1 rounded border outline-none ${
                                    student.isLengthValid
                                      ? 'border-slate-300 focus:border-teal-600 bg-white'
                                      : 'border-amber-400 bg-amber-50/50 focus:border-amber-600'
                                  }`}
                                />
                                <span
                                  className={`text-[11px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
                                    student.isLengthValid
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-amber-100 text-amber-800 font-semibold'
                                  }`}
                                >
                                  {student.ansClean.length}/{activePackage.stats.numItemsPG}
                                </span>
                              </div>
                            </td>

                            {activePackage.config.jumlahUraian > 0 &&
                              Array.from({ length: activePackage.config.jumlahUraian }).map(
                                (_, uIdx) => (
                                  <td key={uIdx} className="py-2 px-1.5 text-center bg-amber-50/20">
                                    <input
                                      type="number"
                                      min="0"
                                      max={activePackage.config.bobotUraian[uIdx]}
                                      value={student.skorUraian?.[uIdx] ?? 0}
                                      onChange={(e) =>
                                        handleUpdateUraianScore(student.id, uIdx, e.target.value)
                                      }
                                      className="w-12 text-center text-xs border border-slate-300 rounded py-1 outline-none focus:border-teal-600"
                                    />
                                  </td>
                                )
                              )}

                            <td className="py-2 px-2 text-center font-semibold text-emerald-700">
                              {student.benarPG}
                            </td>
                            <td className="py-2 px-2 text-center text-rose-600">{student.salahPG}</td>
                            <td className="py-2 px-2 text-center font-medium text-slate-700">
                              {student.totalSkor}
                            </td>
                            <td className="py-2 px-3 text-center font-bold text-slate-900">
                              {student.nilaiAkhir.toFixed(1)}
                            </td>
                            <td className="py-2 px-3 text-center">
                              {student.isTuntas ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                                  TUNTAS
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-800">
                                  BELUM
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-2 text-center">
                              <button
                                onClick={() => handleDeleteStudent(student.id)}
                                title="Hapus siswa"
                                className="p-1 text-slate-400 hover:text-rose-600 rounded transition cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-slate-50 border-t-2 border-slate-200 text-xs font-semibold text-slate-700">
                        <tr>
                          <td colSpan={3} className="py-2.5 px-4 text-right">
                            Rata-Rata Kelas:
                          </td>
                          <td className="py-2.5 px-3 text-slate-500 font-normal">
                            Terkecil: {activePackage.stats.minNilai.toFixed(1)} | Terbesar:{' '}
                            {activePackage.stats.maxNilai.toFixed(1)}
                          </td>
                          {activePackage.config.jumlahUraian > 0 && (
                            <td colSpan={activePackage.config.jumlahUraian}></td>
                          )}
                          <td className="py-2.5 px-2 text-center text-emerald-700">
                            {(
                              activePackage.stats.processedStudents.reduce(
                                (a, b) => a + b.benarPG,
                                0
                              ) / (activePackage.stats.nStudents || 1)
                            ).toFixed(1)}
                          </td>
                          <td className="py-2.5 px-2 text-center text-rose-600">
                            {(
                              activePackage.stats.processedStudents.reduce(
                                (a, b) => a + b.salahPG,
                                0
                              ) / (activePackage.stats.nStudents || 1)
                            ).toFixed(1)}
                          </td>
                          <td className="py-2.5 px-2 text-center">
                            {(
                              activePackage.stats.processedStudents.reduce(
                                (a, b) => a + b.totalSkor,
                                0
                              ) / (activePackage.stats.nStudents || 1)
                            ).toFixed(1)}
                          </td>
                          <td className="py-2.5 px-3 text-center text-teal-700 text-sm">
                            {activePackage.stats.meanNilai.toFixed(2)}
                          </td>
                          <td colSpan={2} className="py-2.5 px-3 text-center text-slate-500">
                            SD: {activePackage.stats.stdDevPop.toFixed(2)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ================================================================== */}
            {/* TAB 2: MATRIKS JAWABAN (PROSES)                                    */}
            {/* ================================================================== */}
            {activeTab === 'matrix' && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
                <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Matriks Skor Dikotomi Per Butir Soal (1 = Benar, 0 = Salah)
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Visualisasi proses pencocokan jawaban setiap peserta didik terhadap kunci
                      jawaban per nomor soal.
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium">
                      <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500"></span> 1 = Benar
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-rose-50 text-rose-800 border border-rose-200 font-medium">
                      <span className="w-2.5 h-2.5 rounded-xs bg-rose-500"></span> 0 = Salah
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                        <th className="py-2.5 px-3 text-center w-10 sticky left-0 bg-slate-100 z-10">
                          No
                        </th>
                        <th className="py-2.5 px-3 min-w-[170px] sticky left-10 bg-slate-100 z-10 border-r border-slate-200">
                          Nama Peserta Didik
                        </th>
                        <th className="py-2.5 px-2 text-center w-20">Cek Jml</th>
                        {Array.from({ length: activePackage.stats.numItemsPG }).map((_, idx) => (
                          <th key={idx} className="py-2 px-1 text-center min-w-[30px] font-mono">
                            <div>{idx + 1}</div>
                            <div className="text-[10px] text-teal-700 font-bold">
                              ({activePackage.config.kunciJawaban[idx]})
                            </div>
                          </th>
                        ))}
                        <th className="py-2.5 px-3 text-center font-bold bg-slate-200/60">Benar</th>
                        <th className="py-2.5 px-3 text-center font-bold bg-slate-200/60">Nilai</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activePackage.stats.processedStudents.map((s, sIdx) => (
                        <tr key={s.id} className="hover:bg-slate-50">
                          <td className="py-2 px-3 text-center text-slate-500 sticky left-0 bg-white z-10">
                            {sIdx + 1}
                          </td>
                          <td className="py-2 px-3 font-medium text-slate-800 sticky left-10 bg-white z-10 border-r border-slate-200 truncate max-w-[180px]">
                            {s.nama}
                          </td>
                          <td className="py-2 px-2 text-center">
                            {s.isLengthValid ? (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold text-[10px]">
                                Ok !
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold text-[10px]">
                                {s.ansClean.length}/{activePackage.stats.numItemsPG}
                              </span>
                            )}
                          </td>
                          {s.itemBinary.map((val, itemIdx) => (
                            <td key={itemIdx} className="p-1 text-center">
                              <div
                                title={`Siswa: ${s.nama} | Soal ${itemIdx + 1} | Jawab: ${
                                  s.ansClean[itemIdx] || '-'
                                } | Kunci: ${activePackage.config.kunciJawaban[itemIdx]}`}
                                className={`w-6 h-6 mx-auto rounded flex items-center justify-center font-mono font-bold ${
                                  val === 1
                                    ? 'bg-emerald-100/90 text-emerald-800'
                                    : 'bg-rose-100/80 text-rose-700'
                                }`}
                              >
                                {val}
                              </div>
                            </td>
                          ))}
                          <td className="py-2 px-3 text-center font-bold text-slate-900 bg-slate-50">
                            {s.benarPG}
                          </td>
                          <td className="py-2 px-3 text-center font-bold text-teal-700 bg-slate-50">
                            {s.nilaiAkhir.toFixed(1)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-slate-100 border-t-2 border-slate-300 font-semibold text-slate-700">
                      <tr>
                        <td
                          colSpan={3}
                          className="py-2.5 px-3 text-right sticky left-0 bg-slate-100 z-10 border-r border-slate-200"
                        >
                          Jumlah Benar per Soal:
                        </td>
                        {activePackage.stats.itemAnalysis.map((item) => (
                          <td key={item.nomor} className="py-2 px-1 text-center font-mono">
                            {item.correctCount}
                          </td>
                        ))}
                        <td colSpan={2}></td>
                      </tr>
                      <tr className="bg-teal-50/70 text-teal-900">
                        <td
                          colSpan={3}
                          className="py-2.5 px-3 text-right sticky left-0 bg-teal-50 z-10 border-r border-slate-200"
                        >
                          Ketercapaian (%):
                        </td>
                        {activePackage.stats.itemAnalysis.map((item) => (
                          <td key={item.nomor} className="py-2 px-1 text-center font-mono text-[11px]">
                            {Math.round(item.pValue * 100)}%
                          </td>
                        ))}
                        <td colSpan={2}></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            )}

            {/* ================================================================== */}
            {/* TAB 3: ANALISIS BUTIR SOAL (PSIKOMETRIK)                          */}
            {/* ================================================================== */}
            {activeTab === 'psychometric' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Profil Indeks Kesukaran (P) & Daya Beda (D) per Butir Soal
                        </h3>
                        <p className="text-xs text-slate-500">
                          Perbandingan proporsi menjawab benar (P) dan indeks diskriminasi atas-bawah
                          (D)
                        </p>
                      </div>
                    </div>
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={difficultyChartData}
                          margin={{ top: 10, right: 15, left: -15, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                          <YAxis domain={[-0.5, 1]} tick={{ fontSize: 11 }} />
                          <Tooltip
                            contentStyle={{
                              borderRadius: '8px',
                              border: '1px solid #cbd5e1',
                              fontSize: '12px',
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: '12px' }} />
                          <Bar
                            dataKey="kesukaran"
                            name="Tingkat Kesukaran (P)"
                            fill="#0f766e"
                            radius={[4, 4, 0, 0]}
                          />
                          <Bar
                            dataKey="dayaBeda"
                            name="Daya Beda (D)"
                            fill="#10b981"
                            radius={[4, 4, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Panduan Kriteria Psikometrik */}
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between text-xs">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                        <HelpCircle className="w-4 h-4 text-teal-600" />
                        Acuan Interpretasi Psikometrik
                      </h3>
                      <div className="space-y-3 text-slate-600">
                        <div>
                          <div className="font-semibold text-slate-800 mb-1">
                            1. Tingkat Kesukaran (P)
                          </div>
                          <ul className="space-y-0.5 pl-3 list-disc">
                            <li>&gt; 0.85 : Terlalu Mudah</li>
                            <li>0.71 – 0.85 : Mudah</li>
                            <li>0.31 – 0.70 : Sedang (Ideal)</li>
                            <li>0.15 – 0.30 : Sukar</li>
                            <li>&lt; 0.15 : Terlalu Sukar</li>
                          </ul>
                        </div>
                        <div>
                          <div className="font-semibold text-slate-800 mb-1">
                            2. Daya Beda (D) & Korelasi (r_pbis)
                          </div>
                          <ul className="space-y-0.5 pl-3 list-disc">
                            <li>&ge; 0.40 : Sangat Baik</li>
                            <li>0.30 – 0.39 : Baik</li>
                            <li>0.20 – 0.29 : Cukup (Perlu perbaikan)</li>
                            <li>0.00 – 0.19 : Jelek (Revisi)</li>
                            <li>&lt; 0.00 : Negatif (Dibuang)</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 p-3 rounded-lg bg-teal-50 border border-teal-100 text-teal-950">
                      <div className="font-semibold">
                        Reliabilitas Tes (KR-20): {activePackage.stats.kr20.toFixed(3)}
                      </div>
                      <div className="text-[11px] mt-0.5">
                        Koefisien reliabilitas instrumen tergolong{' '}
                        <strong>{activePackage.stats.tafsiranKR20.label}</strong>.
                      </div>
                    </div>
                  </div>
                </div>

                {/* Tabel Detail Analisis Butir Soal */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
                  <div className="p-5 border-b border-slate-200">
                    <h3 className="text-base font-bold text-slate-900">
                      Tabel Analisis Butir Soal & Sebaran Pengecoh (Distractor Analysis)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Tanda <span className="font-bold text-teal-700">*</span> menunjukkan kunci
                      jawaban benar. Angka pada tiap opsi menunjukkan jumlah pemilih beserta
                      persentasenya.
                    </p>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead className="bg-slate-100 text-slate-700 uppercase font-semibold border-b border-slate-200">
                        <tr>
                          <th className="py-3 px-3 text-center w-12">No</th>
                          <th className="py-3 px-2 text-center w-14">Kunci</th>
                          <th className="py-3 px-3 text-center">Tingkat Kesukaran (P)</th>
                          <th className="py-3 px-3 text-center">Daya Beda (D)</th>
                          <th className="py-3 px-3 text-center">Korelasi (r_pbis)</th>
                          <th className="py-3 px-3">Sebaran Jawaban Siswa (Opsi)</th>
                          <th className="py-3 px-3 text-center">Status Pengecoh</th>
                          <th className="py-3 px-3 text-center">Keputusan Soal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {activePackage.stats.itemAnalysis.map((item) => (
                          <tr key={item.nomor} className="hover:bg-slate-50/80">
                            <td className="py-3 px-3 text-center font-bold text-slate-800">
                              {item.nomor}
                            </td>
                            <td className="py-3 px-2 text-center">
                              <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-teal-700 text-white font-bold">
                                {item.kunci}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <div className="font-mono font-bold text-slate-900">
                                {item.pValue.toFixed(2)}
                              </div>
                              <span
                                className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-medium border ${item.tafsiranP.color}`}
                              >
                                {item.tafsiranP.label}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <div className="font-mono font-bold text-slate-900">
                                {item.dIndex.toFixed(2)}
                              </div>
                              <div className={`text-[11px] mt-0.5 ${item.tafsiranD.color}`}>
                                {item.tafsiranD.label}
                              </div>
                            </td>
                            <td className="py-3 px-3 text-center font-mono font-semibold text-slate-700">
                              {item.rPbis.toFixed(3)}
                            </td>
                            <td className="py-3 px-3">
                              <div className="flex flex-wrap gap-1.5">
                                {item.optionStats.map((opt) => (
                                  <div
                                    key={opt.option}
                                    className={`px-2 py-1 rounded border text-[11px] font-mono ${
                                      opt.isKey
                                        ? 'bg-teal-50 border-teal-300 text-teal-900 font-bold'
                                        : opt.isEffectiveDistractor
                                        ? 'bg-slate-50 border-slate-200 text-slate-700'
                                        : 'bg-rose-50/60 border-rose-200 text-rose-700'
                                    }`}
                                  >
                                    {opt.option}
                                    {opt.isKey ? '*' : ''}: {opt.count} (
                                    {Math.round(opt.prop * 100)}%)
                                  </div>
                                ))}
                                {item.omitCount > 0 && (
                                  <div className="px-2 py-1 rounded border border-amber-200 bg-amber-50 text-amber-800 text-[11px] font-mono">
                                    Kosong: {item.omitCount}
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span
                                className={`text-[11px] font-medium ${
                                  item.distractorStatus === 'Berfungsi Baik'
                                    ? 'text-emerald-700'
                                    : 'text-amber-700'
                                }`}
                              >
                                {item.distractorStatus}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span
                                className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${item.keputusanBadge}`}
                              >
                                {item.keputusan}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ================================================================== */}
            {/* TAB 4: LAPORAN & CETAK (DAFTAR NILAI & REKAPITULASI)               */}
            {/* ================================================================== */}
            {activeTab === 'report' && (
              <div className="space-y-4">
                <div className="no-print bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Pratinjau Dokumen Laporan Hasil Evaluasi & Analisis
                    </h2>
                    <p className="text-xs text-slate-500">
                      Sesuaikan tempat dan tanggal tanda tangan di samping sebelum mencetak atau
                      menyimpan ke PDF.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1 text-xs">
                      <span className="text-slate-500 font-medium">TTD:</span>
                      <input
                        type="text"
                        value={activePackage.metadata.tempatTtd}
                        onChange={(e) => handleUpdateMetadata('tempatTtd', e.target.value)}
                        placeholder="Tempat"
                        className="w-24 bg-white border border-slate-200 rounded px-1.5 py-0.5 outline-none focus:border-teal-600"
                      />
                      <span>,</span>
                      <input
                        type="text"
                        value={activePackage.metadata.tanggalTtd}
                        onChange={(e) => handleUpdateMetadata('tanggalTtd', e.target.value)}
                        placeholder="Tanggal TTD"
                        className="w-28 bg-white border border-slate-200 rounded px-1.5 py-0.5 outline-none focus:border-teal-600"
                      />
                      <input
                        type="date"
                        title="Pilih tanggal penandatanganan"
                        onChange={(e) => {
                          const formatted = formatIndonesianDate(e.target.value);
                          if (formatted) handleUpdateMetadata('tanggalTtd', formatted);
                        }}
                        className="w-6 cursor-pointer outline-none bg-transparent"
                      />
                    </div>
                    <button
                      onClick={handleExportCSV}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
                    >
                      <Download className="w-4 h-4 text-emerald-600" />
                      Unduh Excel (.csv)
                    </button>
                    <button
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg shadow-sm transition cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      Cetak / Simpan PDF
                    </button>
                  </div>
                </div>

                {/* KERTAS DOKUMEN LAPORAN FORMAL */}
                <div className="print-container bg-white p-6 sm:p-10 rounded-xl border border-slate-200 shadow-sm max-w-5xl mx-auto text-slate-900">
                  <div className="text-center border-b-2 border-slate-800 pb-4 mb-5">
                    <h1 className="text-lg font-bold uppercase tracking-wide">
                      LAPORAN HASIL ANALISIS BUTIR SOAL & DAFTAR NILAI
                    </h1>
                    <h2 className="text-base font-bold uppercase text-slate-800">
                      {activePackage.metadata.namaSekolah}
                    </h2>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Kelas / Semester: {activePackage.metadata.kelasSemester} • Tahun Pelajaran{' '}
                      {activePackage.metadata.tahunPelajaran || '2025/2026'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1.5 text-xs mb-6">
                    <div className="flex">
                      <span className="w-40 font-semibold">Mata Pelajaran</span>
                      <span className="mr-2">:</span>
                      <span className="font-bold">{activePackage.metadata.mataPelajaran}</span>
                    </div>
                    <div className="flex">
                      <span className="w-40 font-semibold">Nama Tes</span>
                      <span className="mr-2">:</span>
                      <span>{activePackage.metadata.namaTes}</span>
                    </div>
                    <div className="flex">
                      <span className="w-40 font-semibold">Tanggal Pelaksanaan</span>
                      <span className="mr-2">:</span>
                      <span>{activePackage.metadata.tanggalTes}</span>
                    </div>
                    <div className="flex">
                      <span className="w-40 font-semibold">KKM / Skala Nilai</span>
                      <span className="mr-2">:</span>
                      <span>
                        {activePackage.config.kkm} / {activePackage.config.skalaNilai}
                      </span>
                    </div>
                    <div className="flex sm:col-span-2">
                      <span className="w-40 font-semibold shrink-0">Kunci Jawaban PG</span>
                      <span className="mr-2">:</span>
                      <span className="font-mono tracking-wider font-semibold">
                        {activePackage.config.kunciJawaban} ({activePackage.stats.numItemsPG} Soal)
                      </span>
                    </div>
                    <div className="flex sm:col-span-2">
                      <span className="w-40 font-semibold shrink-0">Kompetensi Dasar</span>
                      <span className="mr-2">:</span>
                      <span>{activePackage.metadata.kompetensiDasar}</span>
                    </div>
                  </div>

                  <div className="overflow-x-auto mb-6">
                    <table className="w-full text-xs border-collapse border border-slate-400">
                      <thead>
                        <tr className="bg-slate-100 text-slate-900 font-bold">
                          <th className="border border-slate-400 py-2 px-2 text-center w-9">No</th>
                          <th className="border border-slate-400 py-2 px-3 text-left">
                            Nama Peserta Didik
                          </th>
                          <th className="border border-slate-400 py-2 px-1.5 text-center w-10">
                            L/P
                          </th>
                          <th className="border border-slate-400 py-2 px-2 text-left">
                            Pola Koreksi Jawaban (Huruf = Benar, - = Salah)
                          </th>
                          <th className="border border-slate-400 py-2 px-2 text-center w-12">
                            Benar
                          </th>
                          <th className="border border-slate-400 py-2 px-2 text-center w-12">
                            Salah
                          </th>
                          {activePackage.config.jumlahUraian > 0 && (
                            <th className="border border-slate-400 py-2 px-2 text-center w-14">
                              Uraian
                            </th>
                          )}
                          <th className="border border-slate-400 py-2 px-2 text-center w-14">
                            Nilai
                          </th>
                          <th className="border border-slate-400 py-2 px-2 text-center w-24">
                            Keterangan
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {activePackage.stats.processedStudents.map((s, idx) => (
                          <tr key={s.id}>
                            <td className="border border-slate-400 py-1.5 px-2 text-center">
                              {idx + 1}
                            </td>
                            <td className="border border-slate-400 py-1.5 px-3 font-medium">
                              {s.nama}
                            </td>
                            <td className="border border-slate-400 py-1.5 px-1.5 text-center">
                              {s.jk}
                            </td>
                            <td className="border border-slate-400 py-1.5 px-2 font-mono tracking-wider text-[11px]">
                              {s.polaKoreksi}
                            </td>
                            <td className="border border-slate-400 py-1.5 px-2 text-center">
                              {s.benarPG}
                            </td>
                            <td className="border border-slate-400 py-1.5 px-2 text-center">
                              {s.salahPG}
                            </td>
                            {activePackage.config.jumlahUraian > 0 && (
                              <td className="border border-slate-400 py-1.5 px-2 text-center">
                                {s.skorUraianTotal}
                              </td>
                            )}
                            <td className="border border-slate-400 py-1.5 px-2 text-center font-bold">
                              {s.nilaiAkhir.toFixed(1)}
                            </td>
                            <td className="border border-slate-400 py-1.5 px-2 text-center font-semibold">
                              {s.isTuntas ? 'TUNTAS' : 'TIDAK TUNTAS'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs mb-8">
                    <div className="border border-slate-400 p-3.5 rounded-xs">
                      <h3 className="font-bold uppercase border-b border-slate-300 pb-1.5 mb-2">
                        Rekapitulasi Hasil & Ketuntasan Belajar
                      </h3>
                      <div className="space-y-1">
                        <div className="flex justify-between">
                          <span>Jumlah Peserta Tes</span>
                          <span className="font-semibold">
                            {activePackage.stats.nStudents} Siswa
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Jumlah Tuntas (Nilai &ge; {activePackage.config.kkm})</span>
                          <span className="font-semibold">
                            {activePackage.stats.jumlahTuntas} Siswa (
                            {activePackage.stats.persentaseTuntas.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Jumlah Belum Tuntas (Remedial)</span>
                          <span className="font-semibold">
                            {activePackage.stats.jumlahTidakTuntas} Siswa (
                            {(100 - activePackage.stats.persentaseTuntas).toFixed(1)}%)
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Siswa di Atas / Sama Rata-Rata</span>
                          <span className="font-semibold">
                            {activePackage.stats.diAtasRataRata} Siswa
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Siswa di Bawah Rata-Rata</span>
                          <span className="font-semibold">
                            {activePackage.stats.diBawahRataRata} Siswa
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="border border-slate-400 p-3.5 rounded-xs">
                      <h3 className="font-bold uppercase border-b border-slate-300 pb-1.5 mb-2">
                        Statistik Nilai & Kualitas Instrumen Tes
                      </h3>
                      <div className="space-y-1">
                        <div className="flex justify-between">
                          <span>Nilai Terendah / Tertinggi</span>
                          <span className="font-semibold">
                            {activePackage.stats.minNilai.toFixed(1)} /{' '}
                            {activePackage.stats.maxNilai.toFixed(1)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Nilai Rata-Rata (Mean)</span>
                          <span className="font-semibold">
                            {activePackage.stats.meanNilai.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Simpangan Baku (Std. Dev)</span>
                          <span className="font-semibold">
                            {activePackage.stats.stdDevPop.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Reliabilitas Tes (KR-20)</span>
                          <span className="font-semibold">
                            {activePackage.stats.kr20.toFixed(3)} (
                            {activePackage.stats.tafsiranKR20.label})
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Ringkasan Butir Soal</span>
                          <span className="font-semibold">
                            {activePackage.stats.summaryQuality.baik} Baik,{' '}
                            {activePackage.stats.summaryQuality.revisi} Revisi,{' '}
                            {activePackage.stats.summaryQuality.ditolak} Ditolak
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-8 text-xs pt-2">
                    <div className="text-center">
                      <p>Mengetahui,</p>
                      <p className="font-semibold">Kepala {activePackage.metadata.namaSekolah}</p>
                      <div className="h-16"></div>
                      <p className="font-bold underline">{activePackage.metadata.kepalaSekolah}</p>
                      <p>NIP. {activePackage.metadata.nipKepalaSekolah}</p>
                    </div>

                    <div className="text-center">
                      <p>
                        {activePackage.metadata.tempatTtd}, {activePackage.metadata.tanggalTtd}
                      </p>
                      <p className="font-semibold">Guru Kelas / Mata Pelajaran</p>
                      <div className="h-16"></div>
                      <p className="font-bold underline">{activePackage.metadata.namaPengajar}</p>
                      <p>NIP. {activePackage.metadata.nipPengajar}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </main>
        )}

        {/* ==================================================================== */}
        {/* MODAL 1: TAMBAH MATA PELAJARAN BARU                                  */}
        {/* ==================================================================== */}
        {showNewMapelModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-slate-900">
                  Tambah Paket Analisis Mata Pelajaran Baru
                </h3>
                <button
                  onClick={() => setShowNewMapelModal(false)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateNewPackage} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Nama Mata Pelajaran <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: MATEMATIKA, BAHASA INDONESIA, IPAS..."
                    value={newMapelForm.mataPelajaran}
                    onChange={(e) =>
                      setNewMapelForm({ ...newMapelForm, mataPelajaran: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none text-sm font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <ClassSemesterSelector
                      kelasTingkat={newMapelForm.kelasTingkat}
                      semester={newMapelForm.semester}
                      kelasSemesterLabel={newMapelForm.kelasSemester}
                      onChange={({ kelasTingkat, semester, kelasSemester }) =>
                        setNewMapelForm({
                          ...newMapelForm,
                          kelasTingkat,
                          semester,
                          kelasSemester,
                        })
                      }
                      compact
                    />
                  </div>
                  <div className="col-span-2">
                    <AcademicYearInput
                      value={newMapelForm.tahunPelajaran}
                      onChange={(val) =>
                        setNewMapelForm({ ...newMapelForm, tahunPelajaran: val })
                      }
                      listId="modal-tahun-ajaran-list"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Nama Tes</label>
                    <input
                      type="text"
                      placeholder="PSAT / PTS / UH 1"
                      value={newMapelForm.namaTes}
                      onChange={(e) => setNewMapelForm({ ...newMapelForm, namaTes: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-teal-600"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Tanggal Tes</label>
                    <input
                      type="date"
                      value={newMapelForm.tanggalTes}
                      onChange={(e) =>
                        setNewMapelForm({ ...newMapelForm, tanggalTes: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-teal-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Kunci Jawaban Pilihan Ganda
                  </label>
                  <input
                    type="text"
                    value={newMapelForm.kunciJawaban}
                    onChange={(e) =>
                      setNewMapelForm({
                        ...newMapelForm,
                        kunciJawaban: e.target.value.toUpperCase().replace(/[^A-E]/g, ''),
                      })
                    }
                    className="w-full px-3 py-2 font-mono uppercase tracking-widest border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Jumlah Opsi</label>
                    <select
                      value={newMapelForm.jumlahOpsi}
                      onChange={(e) =>
                        setNewMapelForm({ ...newMapelForm, jumlahOpsi: Number(e.target.value) })
                      }
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white outline-none"
                    >
                      <option value={2}>2 (A - B)</option>
                      <option value={3}>3 (A - C)</option>
                      <option value={4}>4 (A - D)</option>
                      <option value={5}>5 (A - E)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Skor Benar</label>
                    <input
                      type="number"
                      value={newMapelForm.skorBenar}
                      onChange={(e) =>
                        setNewMapelForm({ ...newMapelForm, skorBenar: Number(e.target.value) })
                      }
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-lg outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">KKM</label>
                    <input
                      type="number"
                      value={newMapelForm.kkm}
                      onChange={(e) =>
                        setNewMapelForm({ ...newMapelForm, kkm: Number(e.target.value) })
                      }
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-lg outline-none"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-teal-50/70 border border-teal-200">
                  <label className="block font-semibold text-teal-900 mb-1">
                    Salin Daftar Nama Siswa & Identitas Sekolah dari:
                  </label>
                  <select
                    value={newMapelForm.copyFromPackageId}
                    onChange={(e) =>
                      setNewMapelForm({ ...newMapelForm, copyFromPackageId: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-teal-300 rounded-lg bg-white text-slate-800 outline-none"
                  >
                    <option value="">-- Mulai dengan daftar siswa kosong --</option>
                    {packagesWithStats.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.metadata.mataPelajaran} ({p.students.length} siswa -{' '}
                        {p.metadata.kelasSemester})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowNewMapelModal(false)}
                    className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                  >
                    Simpan & Buka Analisis
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* MODAL 2: KONFIRMASI HAPUS PAKET MATA PELAJARAN                       */}
        {/* ==================================================================== */}
        {deleteConfirmPkg && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
              <h3 className="text-base font-bold text-slate-900 mb-2">
                Hapus Paket Analisis Mata Pelajaran?
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed mb-5">
                Anda akan menghapus paket analisis{' '}
                <strong className="text-slate-900">{deleteConfirmPkg.metadata.mataPelajaran}</strong>{' '}
                ({deleteConfirmPkg.metadata.namaTes} - Kelas{' '}
                {deleteConfirmPkg.metadata.kelasSemester}). Tindakan ini tidak dapat dibatalkan.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setDeleteConfirmPkg(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  onClick={handleConfirmDeletePackage}
                  className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg cursor-pointer"
                >
                  Ya, Hapus Paket
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* MODAL 3: IMPORT DATA SISWA DARI FILE EXCEL (.XLSX/.CSV) & TEMPEL     */}
        {/* ==================================================================== */}
        {showImportExcelModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Import Data Siswa & Jawaban dari Excel
                  </h3>
                  <p className="text-xs text-slate-500">
                    Paket aktif: <strong>{activePackage?.metadata.mataPelajaran}</strong>
                  </p>
                </div>
                <button
                  onClick={() => setShowImportExcelModal(false)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Langkah 1: Unduh Template Excel */}
              <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="text-xs text-emerald-950">
                  <div className="font-bold">Belum punya format Excel-nya?</div>
                  <p className="text-[11px] text-emerald-800 mt-0.5">
                    Unduh template resmi (.xls) berisi kolom No, Nama Siswa, L/P, Jawaban PG, dan
                    Uraian.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadExcelTemplate}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shrink-0 transition cursor-pointer shadow-2xs"
                >
                  <FileDown className="w-4 h-4" />
                  Unduh Template (.xls)
                </button>
              </div>

              {/* Pilihan Mode Import: Ganti Semua atau Tambahkan */}
              <div className="mb-4 text-xs">
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Mode Penggabungan Data:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setImportMode('replace')}
                    className={`py-2 px-3 rounded-lg border font-semibold text-left transition cursor-pointer ${
                      importMode === 'replace'
                        ? 'bg-teal-50 border-teal-600 text-teal-900'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <div>Ganti Semua Data</div>
                    <div className="text-[10px] font-normal opacity-80">
                      Timpa daftar siswa saat ini
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode('append')}
                    className={`py-2 px-3 rounded-lg border font-semibold text-left transition cursor-pointer ${
                      importMode === 'append'
                        ? 'bg-teal-50 border-teal-600 text-teal-900'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <div>Tambahkan ke Bawah</div>
                    <div className="text-[10px] font-normal opacity-80">
                      Pertahankan siswa yang sudah ada
                    </div>
                  </button>
                </div>
              </div>

              {/* Switcher Tab Upload File Excel vs Copy-Paste */}
              <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl mb-4 gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => setImportModalTab('file')}
                  className={`py-2 font-bold rounded-lg transition cursor-pointer ${
                    importModalTab === 'file'
                      ? 'bg-white text-teal-800 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Unggah File Excel (.xls / .csv)
                </button>
                <button
                  type="button"
                  onClick={() => setImportModalTab('paste')}
                  className={`py-2 font-bold rounded-lg transition cursor-pointer ${
                    importModalTab === 'paste'
                      ? 'bg-white text-teal-800 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Copy–Paste dari Excel
                </button>
              </div>

              {importModalTab === 'file' ? (
                <div className="space-y-4">
                  <input
                    ref={excelStudentInputRef}
                    type="file"
                    accept=".xls,.csv,.txt,.xml"
                    onChange={handleImportExcelFile}
                    className="hidden"
                  />
                  <div
                    onClick={() => excelStudentInputRef.current?.click()}
                    className="border-2 border-dashed border-teal-300 hover:border-teal-600 bg-teal-50/30 hover:bg-teal-50/70 rounded-2xl p-8 text-center cursor-pointer transition"
                  >
                    <FileSpreadsheet className="w-10 h-10 text-teal-700 mx-auto mb-2" />
                    <p className="text-sm font-bold text-slate-800">
                      Klik di sini untuk memilih file Excel (.xls / .csv)
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Mendukung file hasil pengisian Template Excel resmi maupun file CSV dari Excel
                    </p>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setShowImportExcelModal(false)}
                      className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                    >
                      Tutup
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-xs text-slate-600 mb-3 leading-relaxed">
                    Salin (Copy) kolom dari Excel dengan urutan:{' '}
                    <code className="bg-slate-100 px-1.5 py-0.5 rounded font-semibold">
                      Nama Siswa [Tab] L/P [Tab] Jawaban PG
                    </code>{' '}
                    lalu tempel di kotak bawah ini.
                  </p>
                  <textarea
                    rows={6}
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    placeholder={`Contoh:\nAhmad Husayni\tL\tABABABABABABAABABABA\nAulia Reyhana Zema\tP\tAABBBBABBBABBABABABA`}
                    className="w-full p-3 text-xs font-mono border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-600 outline-none mb-4"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setShowImportExcelModal(false)}
                      className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      onClick={handleImportPasteExcel}
                      className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                    >
                      Proses & Muat Data
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* FOOTER IDENTITAS TIM IT SDN ROHAM RAYA */}
      <footer className="no-print bg-white border-t border-slate-200 py-3.5 px-4 text-center text-xs text-slate-500 mt-8">
        Sistem Analisis Butir Soal & Hasil Ulangan ({APP_VERSION}) •{' '}
        <span className="font-semibold text-teal-800">Dibuat oleh Tim IT SDN Roham Raya</span>
      </footer>
    </div>
  );
}
