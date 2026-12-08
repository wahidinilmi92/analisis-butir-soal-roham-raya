import React, { useState, useMemo, useEffect } from 'react';
import {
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
  AlertCircle,
  LogIn,
  LogOut,
  UserPlus,
  KeyRound,
  UserCog,
  Tag,
  FileSpreadsheet,
  SlidersHorizontal,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

// ============================================================================
// KONSTANTA & VERSI APLIKASI (V.1.2)
// ============================================================================
const APP_VERSION = 'V.1.2';
const STORAGE_KEY_PREFIX = 'analisis_butir_soal_guru_v4_';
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

function normalizeSkorUraianArray(arr, jumlahUraian, bobotUraian) {
  const count = Math.max(0, Number(jumlahUraian) || 0);
  const res = [];
  for (let i = 0; i < count; i++) {
    const maxBobot = Number(bobotUraian?.[i] ?? 10) || 10;
    const raw = Number(arr?.[i] ?? 0);
    const clamped = Number.isNaN(raw) ? 0 : Math.max(0, Math.min(maxBobot, raw));
    res.push(clamped);
  }
  return res;
}

function normalizeBobotUraianArray(arr, jumlahUraian) {
  const count = Math.max(0, Number(jumlahUraian) || 0);
  const res = [];
  for (let i = 0; i < count; i++) {
    const val = Number(arr?.[i] ?? 10);
    res.push(Number.isNaN(val) || val <= 0 ? 10 : val);
  }
  return res;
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
      jumlahUraian: 3,
      bobotUraian: [10, 10, 10],
    },
    students: [
      { id: 1, nama: 'Ahmad Husayni', jk: 'L', jawabanPG: 'ABABABABABABAABABABA', skorUraian: [8, 7, 6] },
      { id: 2, nama: 'Ahmad Naufal Ramadhan', jk: 'L', jawabanPG: 'BABABABABABABABABABA', skorUraian: [9, 8, 7] },
      { id: 3, nama: 'Aulia Reyhana Zema', jk: 'P', jawabanPG: 'AABBBBABBBABBABABABA', skorUraian: [10, 9, 8] },
      { id: 4, nama: 'Auren Qanita Mahya', jk: 'P', jawabanPG: 'AAABBBBABBAABABABABA', skorUraian: [7, 6, 5] },
      { id: 5, nama: 'Elvan Altezza', jk: 'L', jawabanPG: 'ABABABAABBABAABAAABA', skorUraian: [6, 5, 4] },
      { id: 6, nama: 'Hana Humaira', jk: 'P', jawabanPG: 'AAAABBAABAAABABBBABA', skorUraian: [8, 8, 7] },
      { id: 7, nama: 'Karla Julyani', jk: 'P', jawabanPG: 'AAABBBABBAAABABBBABA', skorUraian: [9, 7, 8] },
      { id: 8, nama: 'Mariya', jk: 'P', jawabanPG: 'BABBBBABBBABBABABAAA', skorUraian: [7, 8, 6] },
      { id: 9, nama: 'Muhamaad Faiz', jk: 'L', jawabanPG: 'AAAAAAAAAAAAAAAAAAAA', skorUraian: [5, 4, 5] },
      { id: 10, nama: 'Muknis Al Mukarim', jk: 'L', jawabanPG: 'BBABBBABBABBBBBABBBA', skorUraian: [6, 6, 5] },
      { id: 11, nama: 'Nor Azizah', jk: 'P', jawabanPG: 'ABABBBABABBABABBABBA', skorUraian: [8, 7, 7] },
      { id: 12, nama: 'Siti Nur Latipah', jk: 'P', jawabanPG: 'AAABBBABBAABBBBABABA', skorUraian: [9, 9, 8] },
      { id: 13, nama: 'Sheza Khirani Putri', jk: 'P', jawabanPG: 'AAABBBAABAABBABABABA', skorUraian: [8, 7, 6] },
      { id: 14, nama: 'Muhammad Yusuf', jk: 'L', jawabanPG: 'BBBABBBBBBABBAABBBAB', skorUraian: [5, 5, 4] },
      { id: 15, nama: 'Gusti Umar Hasan', jk: 'L', jawabanPG: 'ABABABABABBABABABABA', skorUraian: [7, 6, 6] },
    ],
  },
];

// ============================================================================
// KOMPONEN ILUSTRASI BANNER SEKOLAH & PEMILIH KELAS/TAHUN
// ============================================================================
function SchoolHeroIllustration() {
  return (
    <div className="relative w-full h-full min-h-[320px] bg-gradient-to-b from-[#0066e6] via-[#1289f8] to-[#5ec2ff] flex flex-col justify-between overflow-hidden select-none text-white p-6">
      <div className="relative z-10 text-center flex flex-col items-center">
        <div className="w-20 h-20 mb-2 rounded-2xl bg-white/15 backdrop-blur-xs border border-white/30 flex items-center justify-center shadow-md">
          <BookOpen className="w-10 h-10 text-yellow-300" />
        </div>
        <div className="w-full max-w-[200px] h-1 bg-yellow-300 rounded-full mb-2.5" />
        <h2 className="text-2xl font-black tracking-tight text-white">SDN Roham Raya</h2>
        <p className="text-xs font-semibold italic text-white/95 mt-0.5">
          Berprestasi, Berkarakter, dan Berbudaya
        </p>
      </div>
      <div className="relative z-10 bg-slate-950/25 backdrop-blur-xs border border-white/20 rounded-2xl p-3.5 text-xs text-white/95 space-y-1">
        <p className="font-bold">Fitur Analisis Lengkap:</p>
        <p>• Template siswa khusus No, Nama & JK</p>
        <p>• Input & analisis butir soal PG + Uraian/Essay</p>
      </div>
    </div>
  );
}

function ClassSemesterSelector({ kelasTingkat, semester, kelasSemesterLabel, onChange, compact = false }) {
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
// KOMPONEN HALAMAN LOGIN & REGISTRASI AKUN GURU (LENGKAP)
// ============================================================================
function LoginScreen({ teachers, onLoginSuccess, onRegisterTeacher, onAdminLoginSuccess }) {
  const [authTab, setAuthTab] = useState('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [adminUser, setAdminUser] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [authError, setAuthError] = useState('');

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
      setAuthError('Akun guru tidak ditemukan. Silakan daftar baru atau cek kembali username/NIP.');
      return;
    }
    if (matched.password && password !== matched.password) {
      setAuthError('Kata sandi / PIN tidak sesuai.');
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
    if (teachers.some((t) => t.username.toLowerCase() === user)) {
      setAuthError(`Username "${user}" sudah digunakan.`);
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
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-sky-50/60 to-teal-50/50 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-4xl w-full bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
        <div className="md:col-span-5">
          <SchoolHeroIllustration />
        </div>

        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="inline-flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center">
                  <Calculator className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                  Sistem Evaluasi Guru
                </span>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold bg-teal-50 text-teal-800 border border-teal-200">
                <Tag className="w-3 h-3 text-teal-600" />
                {APP_VERSION}
              </span>
            </div>

            <div className="mb-5">
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                Analisis Butir Soal & Hasil Ulangan
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Akun bawaan guru: username <strong className="text-slate-700">maya</strong>, sandi{' '}
                <strong className="text-slate-700">123</strong>
              </p>
            </div>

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
                    placeholder="Contoh: maya"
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
                      placeholder="Masukkan kata sandi"
                      className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-600 outline-none"
                    />
                    <KeyRound className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer"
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
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">NIP</label>
                    <input
                      type="text"
                      value={regForm.nip}
                      onChange={(e) => setRegForm({ ...regForm, nip: e.target.value })}
                      placeholder="Opsional"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Kata Sandi</label>
                    <input
                      type="password"
                      value={regForm.password}
                      onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                      placeholder="Default: 123"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  Buat Akun Guru & Mulai
                </button>
              </form>
            )}

            {authTab === 'admin' && (
              <form onSubmit={handleAdminSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Username Admin
                  </label>
                  <input
                    type="text"
                    required
                    value={adminUser}
                    onChange={(e) => setAdminUser(e.target.value)}
                    placeholder="admin"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-800 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kata Sandi Admin
                  </label>
                  <input
                    type="password"
                    required
                    value={adminPass}
                    onChange={(e) => setAdminPass(e.target.value)}
                    placeholder="admin123"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-800 outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold transition cursor-pointer"
                >
                  Masuk Panel Admin
                </button>
              </form>
            )}
          </div>

          <div className="mt-6 pt-3 border-t border-slate-100 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Penyimpanan lokal browser</span>
            <span>Versi {APP_VERSION}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// KOMPONEN UTAMA APLIKASI ANALISIS BUTIR SOAL (PG + URAIAN)
// ============================================================================
export default function App() {
  const [teachers, setTeachers] = useState(INITIAL_TEACHERS);
  const [currentSession, setCurrentSession] = useState(() => {
    try {
      const saved = localStorage.getItem(AUTH_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return null;
  });

  const [packages, setPackages] = useState(() => {
    try {
      const raw = localStorage.getItem(getTeacherStorageKey(DEFAULT_TEACHER_MAYA_ID));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {}
    return INITIAL_PACKAGES;
  });

  const [activePackageId, setActivePackageId] = useState(DEFAULT_PACKAGE_ID);
  const [activeTab, setActiveTab] = useState('input');
  const [searchStudent, setSearchStudent] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  // Form tambah siswa satuan
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentJk, setNewStudentJk] = useState('L');

  useEffect(() => {
    try {
      if (currentSession) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(currentSession));
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch (_) {}
  }, [currentSession]);

  useEffect(() => {
    if (!currentSession?.teacherId) return;
    try {
      localStorage.setItem(getTeacherStorageKey(currentSession.teacherId), JSON.stringify(packages));
    } catch (_) {}
  }, [packages, currentSession]);

  const notify = (msg) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? '' : prev));
    }, 3500);
  };

  const activePackage = useMemo(() => {
    return packages.find((p) => p.id === activePackageId) || packages[0];
  }, [packages, activePackageId]);

  const updateActivePackage = (updater) => {
    setPackages((prev) =>
      prev.map((pkg) => {
        if (pkg.id !== (activePackage?.id || activePackageId)) return pkg;
        const nextPkg = typeof updater === 'function' ? updater(pkg) : { ...pkg, ...updater };
        return { ...nextPkg, updatedAt: new Date().toISOString() };
      })
    );
  };

  const metadata = activePackage.metadata;
  const config = activePackage.config;
  const students = activePackage.students;

  const jumlahSoalPG = Math.max(1, (config.kunciJawaban || '').length);
  const jumlahUraian = Math.max(0, Number(config.jumlahUraian) || 0);
  const bobotUraian = useMemo(
    () => normalizeBobotUraianArray(config.bobotUraian, jumlahUraian),
    [config.bobotUraian, jumlahUraian]
  );

  // --------------------------------------------------------------------------
  // 1. TEMPLATE EXCEL (.CSV) KHUSUS NO, NAMA SISWA, JENIS KELAMIN SAJA
  // --------------------------------------------------------------------------
  const handleDownloadStudentTemplateCSV = () => {
    const rows = [
      ['No', 'Nama Siswa', 'Jenis Kelamin'],
      [1, 'Contoh Nama Siswa Putra', 'L'],
      [2, 'Contoh Nama Siswa Putri', 'P'],
    ];
    const csvContent = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Template_Daftar_Siswa_${(metadata.kelasSemester || 'Kelas').replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Template daftar siswa (No, Nama Siswa, Jenis Kelamin) berhasil diunduh.');
  };

  const handleImportStudentTemplateCSV = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = String(evt.target?.result || '');
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      if (lines.length <= 1) {
        notify('File kosong atau tidak memiliki baris data siswa.');
        return;
      }

      const delimiter = lines[0].includes(';') && !lines[0].includes(',') ? ';' : ',';
      const parsedStudents = [];

      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i]
          .split(delimiter)
          .map((c) => c.replace(/^"|"$/g, '').trim());
        // Kolom 0: No, Kolom 1: Nama Siswa, Kolom 2: Jenis Kelamin
        const nama = (cols[1] || cols[0] || '').trim();
        if (!nama || /^contoh nama siswa/i.test(nama)) continue;

        const rawJk = (cols[2] || 'L').toUpperCase();
        const jk = rawJk.startsWith('P') || rawJk.includes('WANITA') || rawJk.includes('PEREMPUAN') ? 'P' : 'L';

        parsedStudents.push({
          id: Date.now() + i,
          nama,
          jk,
          jawabanPG: ''.padEnd(jumlahSoalPG, '-'),
          skorUraian: normalizeSkorUraianArray([], jumlahUraian, bobotUraian),
        });
      }

      if (parsedStudents.length === 0) {
        notify('Tidak ada nama siswa valid yang ditemukan pada file.');
        return;
      }

      updateActivePackage((pkg) => ({
        ...pkg,
        students: parsedStudents,
      }));
      notify(`Berhasil mengimpor ${parsedStudents.length} siswa (No, Nama Siswa, Jenis Kelamin).`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // --------------------------------------------------------------------------
  // 2. PENGATURAN SOAL PG & URAIAN + INPUT NILAI URAIAN
  // --------------------------------------------------------------------------
  const handleChangeJumlahUraian = (nextCount) => {
    const count = Math.max(0, Math.min(20, Number(nextCount) || 0));
    const nextBobot = normalizeBobotUraianArray(config.bobotUraian, count);
    updateActivePackage((pkg) => ({
      ...pkg,
      config: {
        ...pkg.config,
        jumlahUraian: count,
        bobotUraian: nextBobot,
      },
      students: pkg.students.map((st) => ({
        ...st,
        skorUraian: normalizeSkorUraianArray(st.skorUraian, count, nextBobot),
      })),
    }));
  };

  const handleChangeBobotUraian = (idx, value) => {
    const parsed = Math.max(1, Number(value) || 1);
    const nextBobot = [...bobotUraian];
    nextBobot[idx] = parsed;
    updateActivePackage((pkg) => ({
      ...pkg,
      config: {
        ...pkg.config,
        bobotUraian: nextBobot,
      },
      students: pkg.students.map((st) => ({
        ...st,
        skorUraian: normalizeSkorUraianArray(st.skorUraian, jumlahUraian, nextBobot),
      })),
    }));
  };

  const handleUpdateStudentSkorUraian = (studentId, soalIdx, rawVal) => {
    const maxBobot = bobotUraian[soalIdx] || 10;
    const num = rawVal === '' ? 0 : Number(rawVal);
    const clamped = Number.isNaN(num) ? 0 : Math.max(0, Math.min(maxBobot, num));

    updateActivePackage((pkg) => ({
      ...pkg,
      students: pkg.students.map((st) => {
        if (st.id !== studentId) return st;
        const arr = normalizeSkorUraianArray(st.skorUraian, jumlahUraian, bobotUraian);
        arr[soalIdx] = clamped;
        return { ...st, skorUraian: arr };
      }),
    }));
  };

  const handleUpdateStudentJawabanPG = (studentId, soalIdx, charVal) => {
    const cleanChar = String(charVal || '-')
      .toUpperCase()
      .slice(-1) || '-';
    updateActivePackage((pkg) => ({
      ...pkg,
      students: pkg.students.map((st) => {
        if (st.id !== studentId) return st;
        const chars = String(st.jawabanPG || '')
          .padEnd(jumlahSoalPG, '-')
          .split('');
        chars[soalIdx] = cleanChar;
        return { ...st, jawabanPG: chars.join('') };
      }),
    }));
  };

  const handleAddStudent = (e) => {
    e.preventDefault();
    const cleanName = newStudentName.trim();
    if (!cleanName) return;
    updateActivePackage((pkg) => ({
      ...pkg,
      students: [
        ...pkg.students,
        {
          id: Date.now(),
          nama: cleanName,
          jk: newStudentJk,
          jawabanPG: ''.padEnd(jumlahSoalPG, '-'),
          skorUraian: normalizeSkorUraianArray([], jumlahUraian, bobotUraian),
        },
      ],
    }));
    setNewStudentName('');
    notify(`Siswa "${cleanName}" ditambahkan.`);
  };

  const handleDeleteStudent = (studentId) => {
    updateActivePackage((pkg) => ({
      ...pkg,
      students: pkg.students.filter((s) => s.id !== studentId),
    }));
  };

  // --------------------------------------------------------------------------
  // 3. PERHITUNGAN NILAI SISWA & ANALISIS BUTIR SOAL (PG + URAIAN)
  // --------------------------------------------------------------------------
  const totalBobotPG = jumlahSoalPG * (Number(config.skorBenar) || 1);
  const totalBobotUraian = bobotUraian.reduce((acc, b) => acc + b, 0);
  const totalSkorMaksimal = totalBobotPG + totalBobotUraian;
  const skalaNilai = Number(config.skalaNilai) || 100;
  const kkm = Number(config.kkm) || 60;

  const computedStudents = useMemo(() => {
    const kunci = (config.kunciJawaban || '').toUpperCase();
    const skorBenar = Number(config.skorBenar) || 0;
    const skorSalah = Number(config.skorSalah) || 0;

    return students.map((st) => {
      const jaw = String(st.jawabanPG || '').padEnd(jumlahSoalPG, '-').toUpperCase();
      let benarPG = 0;
      let salahPG = 0;
      let kosongPG = 0;
      const perSoalPG = [];

      for (let i = 0; i < jumlahSoalPG; i++) {
        const k = kunci[i] || '';
        const j = jaw[i] || '-';
        if (j === '-' || j === ' ' || j === '') {
          kosongPG++;
          perSoalPG.push(0);
        } else if (k && j === k) {
          benarPG++;
          perSoalPG.push(1);
        } else {
          salahPG++;
          perSoalPG.push(0);
        }
      }

      const skorPG = benarPG * skorBenar + salahPG * skorSalah;
      const uraianArr = normalizeSkorUraianArray(st.skorUraian, jumlahUraian, bobotUraian);
      const totalSkorUraianSiswa = uraianArr.reduce((a, b) => a + b, 0);
      const totalSkorMentah = skorPG + totalSkorUraianSiswa;

      const nilaiAkhir =
        totalSkorMaksimal > 0
          ? Number(((totalSkorMentah / totalSkorMaksimal) * skalaNilai).toFixed(2))
          : 0;

      return {
        ...st,
        benarPG,
        salahPG,
        kosongPG,
        perSoalPG,
        skorPG,
        uraianArr,
        totalSkorUraianSiswa,
        totalSkorMentah,
        nilaiAkhir,
        tuntas: nilaiAkhir >= kkm,
      };
    });
  }, [students, config, jumlahSoalPG, jumlahUraian, bobotUraian, totalSkorMaksimal, skalaNilai, kkm]);

  // Urutkan untuk kelompok atas & bawah (27% atau minimal 1 siswa)
  const itemAnalysis = useMemo(() => {
    const n = computedStudents.length;
    const sorted = [...computedStudents].sort((a, b) => b.nilaiAkhir - a.nilaiAkhir);
    const groupSize = Math.max(1, Math.floor(n * 0.27));
    const upperGroup = sorted.slice(0, groupSize);
    const lowerGroup = sorted.slice(Math.max(0, n - groupSize));

    const pgAnalysis = Array.from({ length: jumlahSoalPG }, (_, idx) => {
      const correctCount = computedStudents.filter((s) => s.perSoalPG[idx] === 1).length;
      const p = n > 0 ? correctCount / n : 0;
      const upperCorrect = upperGroup.filter((s) => s.perSoalPG[idx] === 1).length / groupSize;
      const lowerCorrect = lowerGroup.filter((s) => s.perSoalPG[idx] === 1).length / groupSize;
      const d = Number((upperCorrect - lowerCorrect).toFixed(2));

      let kategoriKesukaran = 'Sedang';
      if (p > 0.7) kategoriKesukaran = 'Mudah';
      else if (p < 0.3) kategoriKesukaran = 'Sukar';

      return {
        no: idx + 1,
        tipe: 'PG',
        kunci: (config.kunciJawaban || '')[idx] || '-',
        benar: correctCount,
        p: Number(p.toFixed(2)),
        d,
        kategoriKesukaran,
      };
    });

    const uraianAnalysis = Array.from({ length: jumlahUraian }, (_, idx) => {
      const maxSkor = bobotUraian[idx] || 10;
      const sumSkor = computedStudents.reduce((acc, s) => acc + (s.uraianArr[idx] || 0), 0);
      const rataSkor = n > 0 ? sumSkor / n : 0;
      // Indeks kesukaran soal uraian: rata-rata skor / skor maksimum butir
      const p = maxSkor > 0 ? rataSkor / maxSkor : 0;

      const upperAvg =
        upperGroup.reduce((acc, s) => acc + (s.uraianArr[idx] || 0), 0) /
        (groupSize * maxSkor || 1);
      const lowerAvg =
        lowerGroup.reduce((acc, s) => acc + (s.uraianArr[idx] || 0), 0) /
        (groupSize * maxSkor || 1);
      const d = Number((upperAvg - lowerAvg).toFixed(2));

      let kategoriKesukaran = 'Sedang';
      if (p > 0.7) kategoriKesukaran = 'Mudah';
      else if (p < 0.3) kategoriKesukaran = 'Sukar';

      return {
        no: idx + 1,
        tipe: 'Uraian',
        maxSkor,
        rataSkor: Number(rataSkor.toFixed(2)),
        p: Number(p.toFixed(2)),
        d,
        kategoriKesukaran,
      };
    });

    return { pgAnalysis, uraianAnalysis };
  }, [computedStudents, jumlahSoalPG, jumlahUraian, bobotUraian, config.kunciJawaban]);

  const classStats = useMemo(() => {
    const n = computedStudents.length;
    if (n === 0) {
      return { rataRata: 0, tertinggi: 0, terendah: 0, tuntasCount: 0, persentaseTuntas: 0 };
    }
    const vals = computedStudents.map((s) => s.nilaiAkhir);
    const sum = vals.reduce((a, b) => a + b, 0);
    const tuntasCount = computedStudents.filter((s) => s.tuntas).length;
    return {
      rataRata: Number((sum / n).toFixed(2)),
      tertinggi: Math.max(...vals),
      terendah: Math.min(...vals),
      tuntasCount,
      persentaseTuntas: Math.round((tuntasCount / n) * 100),
    };
  }, [computedStudents]);

  const filteredStudents = useMemo(() => {
    const q = searchStudent.trim().toLowerCase();
    if (!q) return computedStudents;
    return computedStudents.filter(
      (s) =>
        s.nama.toLowerCase().includes(q) ||
        String(s.jk).toLowerCase().includes(q)
    );
  }, [computedStudents, searchStudent]);

  if (!currentSession) {
    return (
      <LoginScreen
        teachers={teachers}
        onLoginSuccess={(teacher) => {
          setCurrentSession({
            role: 'teacher',
            teacherId: teacher.id,
            nama: teacher.namaGuru,
          });
        }}
        onRegisterTeacher={(newTeacher) => {
          setTeachers((prev) => [...prev, newTeacher]);
          setCurrentSession({
            role: 'teacher',
            teacherId: newTeacher.id,
            nama: newTeacher.namaGuru,
          });
          notify(`Akun ${newTeacher.namaGuru} berhasil dibuat.`);
        }}
        onAdminLoginSuccess={() => {
          setCurrentSession({
            role: 'admin',
            teacherId: DEFAULT_TEACHER_MAYA_ID,
            nama: ADMIN_CREDENTIALS.nama,
          });
        }}
      />
    );
  }

  const chartDataUraian = itemAnalysis.uraianAnalysis.map((u) => ({
    name: `Uraian ${u.no}`,
    'Rata-rata Skor': u.rataSkor,
    'Bobot Maks': u.maxSkor,
  }));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-14">
      {/* HEADER NAVIGASI */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
              <Calculator className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
                  {metadata.mataPelajaran} — {metadata.kelasSemester}
                </h1>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 shrink-0">
                  {APP_VERSION}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 truncate">
                {metadata.namaSekolah} • TP {metadata.tahunPelajaran} • Guru: {currentSession.nama}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Cetak
            </button>
            <button
              type="button"
              onClick={() => setCurrentSession(null)}
              className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </div>

        {/* TAB NAVIGASI */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto border-t border-slate-100">
          {[
            { id: 'input', label: '1. Data Siswa & Nilai (PG + Uraian)', icon: Users },
            { id: 'pengaturan', label: '2. Pengaturan Soal & Bobot Uraian', icon: SlidersHorizontal },
            { id: 'analisis', label: '3. Analisis Butir Soal & Rekap', icon: BarChart3 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2.5 text-xs font-bold flex items-center gap-2 border-b-2 whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'border-teal-700 text-teal-800 bg-teal-50/50'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* NOTIFIKASI STATUS */}
      {statusMessage && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-4 print:hidden">
          <div className="bg-teal-900 text-white px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-xs">
            <CheckCircle2 className="w-4 h-4 text-teal-300 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 mt-6 space-y-6">
        {/* RINGKASAN STATISTIK KELAS */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Jumlah Siswa</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{computedStudents.length}</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Rata-rata Kelas</p>
            <p className="text-2xl font-black text-teal-700 mt-1">{classStats.rataRata}</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">
              Ketuntasan (KKM {kkm})
            </p>
            <p className="text-2xl font-black text-emerald-700 mt-1">
              {classStats.persentaseTuntas}%{' '}
              <span className="text-xs font-semibold text-slate-500">
                ({classStats.tuntasCount}/{computedStudents.length})
              </span>
            </p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-slate-200">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">
              Butir PG / Uraian
            </p>
            <p className="text-2xl font-black text-slate-900 mt-1">
              {jumlahSoalPG} <span className="text-sm font-semibold text-slate-500">/ {jumlahUraian}</span>
            </p>
          </div>
        </section>

        {/* ================================================================== */}
        {/* TAB 1: DATA SISWA (TEMPLATE NO, NAMA, JK) + INPUT PG & NILAI URAIAN */}
        {/* ================================================================== */}
        {activeTab === 'input' && (
          <div className="space-y-6">
            {/* PANEL TEMPLATE EXCEL/CSV KHUSUS NO, NAMA SISWA, JENIS KELAMIN */}
            <section className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-teal-700" />
                    Template Daftar Siswa (Hanya No, Nama Siswa & Jenis Kelamin)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    File template CSV/Excel hanya memuat kolom <strong>No</strong>,{' '}
                    <strong>Nama Siswa</strong>, dan <strong>Jenis Kelamin</strong> (L/P). Jawaban PG &
                    nilai uraian diinput langsung pada tabel di bawah.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadStudentTemplateCSV}
                    className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Unduh Template Siswa
                  </button>

                  <label className="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Impor Data Siswa
                    <input
                      type="file"
                      accept=".csv,.txt"
                      onChange={handleImportStudentTemplateCSV}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* FORM TAMBAH SISWA SATUAN */}
              <form
                onSubmit={handleAddStudent}
                className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5"
              >
                <input
                  type="text"
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  placeholder="Nama siswa baru..."
                  className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-600 outline-none"
                />
                <select
                  value={newStudentJk}
                  onChange={(e) => setNewStudentJk(e.target.value)}
                  className="px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-teal-600 outline-none"
                >
                  <option value="L">Laki-laki (L)</option>
                  <option value="P">Perempuan (P)</option>
                </select>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Siswa
                </button>
              </form>
            </section>

            {/* FORM INPUT NILAI URAIAN & JAWABAN PG SISWA */}
            <section className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Input Jawaban PG & Skor Uraian / Essay per Siswa
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Skor Uraian dibatasi otomatis sesuai bobot tiap butir soal uraian (
                    {jumlahUraian > 0
                      ? bobotUraian.map((b, i) => `U${i + 1}: maks ${b}`).join(', ')
                      : '0 soal uraian — atur di tab Pengaturan Soal'}
                    ).
                  </p>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchStudent}
                    onChange={(e) => setSearchStudent(e.target.value)}
                    placeholder="Cari nama siswa..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-600 outline-none"
                  />
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                      <th className="p-2.5 text-center font-bold w-12">No</th>
                      <th className="p-2.5 text-left font-bold min-w-[180px]">Nama Siswa</th>
                      <th className="p-2.5 text-center font-bold w-14">JK</th>
                      <th className="p-2.5 text-center font-bold min-w-[130px]">
                        Jawaban PG ({jumlahSoalPG} Soal)
                      </th>
                      {Array.from({ length: jumlahUraian }, (_, idx) => (
                        <th
                          key={`th-u-${idx}`}
                          className="p-2.5 text-center font-bold bg-amber-50 text-amber-950 border-l border-amber-200 min-w-[78px]"
                        >
                          Uraian {idx + 1}
                          <span className="block text-[10px] font-normal text-amber-700">
                            Maks {bobotUraian[idx]}
                          </span>
                        </th>
                      ))}
                      <th className="p-2.5 text-center font-bold bg-slate-100 border-l border-slate-200">
                        Skor PG
                      </th>
                      <th className="p-2.5 text-center font-bold bg-amber-50/70 text-amber-950 border-l border-amber-200">
                        Skor Uraian
                      </th>
                      <th className="p-2.5 text-center font-bold bg-teal-50 text-teal-900 border-l border-teal-200">
                        Nilai Akhir
                      </th>
                      <th className="p-2.5 text-center font-bold w-12 print:hidden">Hapus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStudents.map((st, idx) => (
                      <tr key={st.id} className="hover:bg-slate-50/80">
                        <td className="p-2 text-center font-semibold text-slate-500">{idx + 1}</td>
                        <td className="p-2 font-semibold text-slate-900">{st.nama}</td>
                        <td className="p-2 text-center">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-bold ${
                              st.jk === 'P'
                                ? 'bg-pink-50 text-pink-700'
                                : 'bg-sky-50 text-sky-700'
                            }`}
                          >
                            {st.jk}
                          </span>
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            maxLength={jumlahSoalPG}
                            value={st.jawabanPG || ''}
                            onChange={(e) => {
                              const upper = e.target.value
                                .toUpperCase()
                                .replace(/[^A-E-]/g, '')
                                .slice(0, jumlahSoalPG);
                              updateActivePackage((pkg) => ({
                                ...pkg,
                                students: pkg.students.map((item) =>
                                  item.id === st.id ? { ...item, jawabanPG: upper } : item
                                ),
                              }));
                            }}
                            placeholder={`Ketik ${jumlahSoalPG} huruf`}
                            className="w-full px-2 py-1 text-center font-mono tracking-wider uppercase border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none"
                          />
                        </td>

                        {/* INPUT NILAI URAIAN PER BUTIR SOAL */}
                        {Array.from({ length: jumlahUraian }, (_, uIdx) => (
                          <td
                            key={`cell-u-${st.id}-${uIdx}`}
                            className="p-1.5 text-center bg-amber-50/30 border-l border-amber-100"
                          >
                            <input
                              type="number"
                              min={0}
                              max={bobotUraian[uIdx]}
                              step="0.5"
                              value={st.uraianArr[uIdx] ?? 0}
                              onChange={(e) =>
                                handleUpdateStudentSkorUraian(st.id, uIdx, e.target.value)
                              }
                              aria-label={`Skor Uraian ${uIdx + 1} ${st.nama}`}
                              className="w-16 px-1.5 py-1 text-center font-bold text-amber-950 bg-white border border-amber-300 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none"
                            />
                          </td>
                        ))}

                        <td className="p-2 text-center font-semibold text-slate-700 border-l border-slate-100">
                          {st.skorPG}
                        </td>
                        <td className="p-2 text-center font-bold text-amber-800 bg-amber-50/40 border-l border-amber-100">
                          {st.totalSkorUraianSiswa}
                        </td>
                        <td className="p-2 text-center border-l border-teal-100 bg-teal-50/40">
                          <span
                            className={`font-extrabold ${
                              st.tuntas ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {st.nilaiAkhir}
                          </span>
                        </td>
                        <td className="p-2 text-center print:hidden">
                          <button
                            type="button"
                            onClick={() => handleDeleteStudent(st.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                            title="Hapus siswa"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ================================================================== */}
        {/* TAB 2: PENGATURAN SOAL PG, URAIAN/ESSAY & IDENTITAS                   */}
        {/* ================================================================== */}
        {activeTab === 'pengaturan' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
              <h2 className="text-sm font-extrabold text-slate-900">
                Identitas Mata Pelajaran & Kelas
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Nama Sekolah
                  </label>
                  <input
                    type="text"
                    value={metadata.namaSekolah}
                    onChange={(e) =>
                      updateActivePackage((pkg) => ({
                        ...pkg,
                        metadata: { ...pkg.metadata, namaSekolah: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Mata Pelajaran
                  </label>
                  <input
                    type="text"
                    value={metadata.mataPelajaran}
                    onChange={(e) =>
                      updateActivePackage((pkg) => ({
                        ...pkg,
                        metadata: { ...pkg.metadata, mataPelajaran: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <ClassSemesterSelector
                kelasTingkat={metadata.kelasTingkat}
                semester={metadata.semester}
                kelasSemesterLabel={metadata.kelasSemester}
                onChange={({ kelasTingkat, semester, kelasSemester }) =>
                  updateActivePackage((pkg) => ({
                    ...pkg,
                    metadata: { ...pkg.metadata, kelasTingkat, semester, kelasSemester },
                  }))
                }
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <AcademicYearInput
                  listId="tp-list-pengaturan"
                  value={metadata.tahunPelajaran}
                  onChange={(val) =>
                    updateActivePackage((pkg) => ({
                      ...pkg,
                      metadata: { ...pkg.metadata, tahunPelajaran: val },
                    }))
                  }
                />
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    KKM / Kriteria Ketuntasan
                  </label>
                  <input
                    type="number"
                    value={config.kkm}
                    onChange={(e) =>
                      updateActivePackage((pkg) => ({
                        ...pkg,
                        config: { ...pkg.config, kkm: Number(e.target.value) || 0 },
                      }))
                    }
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </section>

            <section className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
              <h2 className="text-sm font-extrabold text-slate-900">
                Pengaturan Soal Pilihan Ganda & Uraian (Essay)
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Kunci Jawaban PG
                  </label>
                  <input
                    type="text"
                    value={config.kunciJawaban}
                    onChange={(e) =>
                      updateActivePackage((pkg) => ({
                        ...pkg,
                        config: {
                          ...pkg.config,
                          kunciJawaban: e.target.value.toUpperCase().replace(/[^A-E]/g, ''),
                        },
                      }))
                    }
                    className="w-full px-3 py-1.5 text-sm font-mono uppercase border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Skor Benar PG
                  </label>
                  <input
                    type="number"
                    value={config.skorBenar}
                    onChange={(e) =>
                      updateActivePackage((pkg) => ({
                        ...pkg,
                        config: { ...pkg.config, skorBenar: Number(e.target.value) || 0 },
                      }))
                    }
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-amber-900 font-semibold mb-1">
                    Jumlah Soal Uraian
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={jumlahUraian}
                    onChange={(e) => handleChangeJumlahUraian(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm font-bold border border-amber-300 bg-amber-50/40 rounded-lg"
                  />
                </div>
              </div>

              {jumlahUraian > 0 && (
                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2.5">
                  <p className="text-xs font-bold text-amber-950">
                    Bobot Skor Maksimal per Butir Soal Uraian (Total Bobot Uraian: {totalBobotUraian}
                    )
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {bobotUraian.map((bobot, idx) => (
                      <div key={`bobot-${idx}`}>
                        <label className="block text-[11px] font-semibold text-amber-900 mb-1">
                          Soal Uraian {idx + 1}
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={bobot}
                          onChange={(e) => handleChangeBobotUraian(idx, e.target.value)}
                          className="w-full px-2.5 py-1 text-xs font-bold bg-white border border-amber-300 rounded-lg"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {/* ================================================================== */}
        {/* TAB 3: ANALISIS BUTIR SOAL PG & URAIAN + GRAFIK                     */}
        {/* ================================================================== */}
        {activeTab === 'analisis' && (
          <div className="space-y-6">
            {/* ANALISIS BUTIR SOAL URAIAN / ESSAY */}
            <section className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Analisis Butir Soal Uraian / Essay
                  </h2>
                  <p className="text-xs text-slate-500">
                    Menghitung rata-rata skor per butir, indeks kesukaran (p = rata-rata / bobot
                    maks), dan daya beda (d) kelompok atas vs bawah.
                  </p>
                </div>
              </div>

              {jumlahUraian === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                  Belum ada soal uraian yang diatur. Buka tab{' '}
                  <strong>2. Pengaturan Soal & Bobot Uraian</strong> untuk menambah jumlah soal
                  uraian.
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-amber-50 text-amber-950 border-b border-amber-200">
                          <th className="p-2.5 text-center font-bold">No Uraian</th>
                          <th className="p-2.5 text-center font-bold">Bobot Maks</th>
                          <th className="p-2.5 text-center font-bold">Rata-rata Skor</th>
                          <th className="p-2.5 text-center font-bold">Indeks Kesukaran (p)</th>
                          <th className="p-2.5 text-center font-bold">Daya Beda (d)</th>
                          <th className="p-2.5 text-center font-bold">Kriteria Kesukaran</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {itemAnalysis.uraianAnalysis.map((u) => (
                          <tr key={`ana-u-${u.no}`} className="hover:bg-slate-50">
                            <td className="p-2.5 text-center font-bold">Uraian {u.no}</td>
                            <td className="p-2.5 text-center">{u.maxSkor}</td>
                            <td className="p-2.5 text-center font-bold text-amber-900">
                              {u.rataSkor}
                            </td>
                            <td className="p-2.5 text-center font-mono">{u.p}</td>
                            <td className="p-2.5 text-center font-mono">{u.d}</td>
                            <td className="p-2.5 text-center">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                  u.kategoriKesukaran === 'Mudah'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : u.kategoriKesukaran === 'Sukar'
                                    ? 'bg-rose-50 text-rose-700'
                                    : 'bg-sky-50 text-sky-700'
                                }`}
                              >
                                {u.kategoriKesukaran}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="h-64 w-full pt-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartDataUraian}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Bar dataKey="Rata-rata Skor" fill="#0f766e" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="Bobot Maks" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </>
              )}
            </section>

            {/* ANALISIS BUTIR SOAL PILIHAN GANDA */}
            <section className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
              <h2 className="text-sm font-extrabold text-slate-900">
                Analisis Butir Soal Pilihan Ganda (PG)
              </h2>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                      <th className="p-2 text-center font-bold">No Soal</th>
                      <th className="p-2 text-center font-bold">Kunci</th>
                      <th className="p-2 text-center font-bold">Jml Benar</th>
                      <th className="p-2 text-center font-bold">Proporsi (p)</th>
                      <th className="p-2 text-center font-bold">Daya Beda (d)</th>
                      <th className="p-2 text-center font-bold">Kategori</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {itemAnalysis.pgAnalysis.map((item) => (
                      <tr key={`ana-pg-${item.no}`} className="hover:bg-slate-50">
                        <td className="p-2 text-center font-bold">{item.no}</td>
                        <td className="p-2 text-center font-mono font-bold text-teal-800">
                          {item.kunci}
                        </td>
                        <td className="p-2 text-center">{item.benar}</td>
                        <td className="p-2 text-center font-mono">{item.p}</td>
                        <td className="p-2 text-center font-mono">{item.d}</td>
                        <td className="p-2 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              item.kategoriKesukaran === 'Mudah'
                                ? 'bg-emerald-50 text-emerald-700'
                                : item.kategoriKesukaran === 'Sukar'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-sky-50 text-sky-700'
                            }`}
                          >
                            {item.kategoriKesukaran}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
