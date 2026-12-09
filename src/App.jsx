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
  GraduationCap,
  ClipboardList,
  Edit3,
  Cloud,
  RefreshCw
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
import { supabase, isSupabaseConfigured } from './supabaseClient';

// ============================================================================
// KONSTANTA & DATA AWAL (MULTI-GURU + SDN ROHAM RAYA + SINKRONISASI SUPABASE)
// ============================================================================
const APP_VERSION = 'V.1.2';
const STORAGE_KEY_PREFIX = 'analisis_butir_soal_guru_v4_';
const GRADEBOOK_KEY_PREFIX = 'rekap_nilai_mapel_guru_v1_';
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

function getGradebookStorageKey(teacherId) {
  return `${GRADEBOOK_KEY_PREFIX}${teacherId}`;
}

// ============================================================================
// HELPER SINKRONISASI CLOUD SUPABASE (AMAN DENGAN FALLBACK LOKAL)
// ============================================================================
function mapTeacherToCloudRow(teacher) {
  return {
    id: teacher.id,
    username: teacher.username,
    nama_guru: teacher.namaGuru,
    nip: teacher.nip || '',
    nama_sekolah: teacher.namaSekolah || 'SDN ROHAM RAYA',
    kepala_sekolah: teacher.kepalaSekolah || '',
    nip_kepala_sekolah: teacher.nipKepalaSekolah || '',
    tempat_ttd: teacher.tempatTtd || 'Roham Raya',
    password: teacher.password || '123',
    role: teacher.role || 'Guru Mata Pelajaran',
    updated_at: new Date().toISOString(),
  };
}

function mapCloudRowToTeacher(row) {
  return {
    id: row.id,
    username: row.username,
    namaGuru: row.nama_guru,
    nip: row.nip || '',
    namaSekolah: row.nama_sekolah || 'SDN ROHAM RAYA',
    kepalaSekolah: row.kepala_sekolah || '',
    nipKepalaSekolah: row.nip_kepala_sekolah || '',
    tempatTtd: row.tempat_ttd || 'Roham Raya',
    password: row.password || '123',
    role: row.role || 'Guru Mata Pelajaran',
  };
}

async function fetchTeachersFromSupabase() {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase
      .from('guru_akun')
      .select('*')
      .order('nama_guru', { ascending: true });
    if (error) throw error;
    if (!Array.isArray(data) || data.length === 0) return [];
    return data.map(mapCloudRowToTeacher);
  } catch (err) {
    console.warn('Supabase guru_akun fetch fallback ke lokal:', err?.message || err);
    return null;
  }
}

async function upsertTeacherToSupabase(teacher) {
  if (!isSupabaseConfigured || !teacher) return false;
  try {
    const { error } = await supabase
      .from('guru_akun')
      .upsert(mapTeacherToCloudRow(teacher), { onConflict: 'id' });
    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('Gagal sinkronisasi akun guru ke Supabase:', err?.message || err);
    return false;
  }
}

async function deleteTeacherFromSupabase(teacherId) {
  if (!isSupabaseConfigured || !teacherId) return;
  try {
    await supabase.from('paket_analisis').delete().eq('teacher_id', teacherId);
    await supabase.from('rekap_nilai_guru').delete().eq('teacher_id', teacherId);
    await supabase.from('guru_akun').delete().eq('id', teacherId);
  } catch (err) {
    console.warn('Gagal menghapus akun guru dari Supabase:', err?.message || err);
  }
}

async function fetchTeacherCloudData(teacherId) {
  if (!isSupabaseConfigured || !teacherId) return null;
  try {
    const [pkgRes, gbRes] = await Promise.all([
      supabase
        .from('paket_analisis')
        .select('id, data_paket, updated_at')
        .eq('teacher_id', teacherId),
      supabase
        .from('rekap_nilai_guru')
        .select('data_rekap, updated_at')
        .eq('teacher_id', teacherId)
        .maybeSingle(),
    ]);

    if (pkgRes.error) throw pkgRes.error;
    if (gbRes.error) throw gbRes.error;

    const cloudPackages = Array.isArray(pkgRes.data)
      ? pkgRes.data
          .map((row) => ({
            ...row.data_paket,
            id: row.data_paket?.id || row.id,
            teacherId,
            updatedAt: row.data_paket?.updatedAt || row.updated_at,
          }))
          .filter((p) => p && p.metadata)
      : null;

    const cloudGradebooks =
      gbRes.data && gbRes.data.data_rekap && typeof gbRes.data.data_rekap === 'object'
        ? gbRes.data.data_rekap
        : null;

    return { cloudPackages, cloudGradebooks };
  } catch (err) {
    console.warn('Gagal mengambil data cloud guru:', err?.message || err);
    return null;
  }
}

async function syncPackagesToSupabase(teacherId, pkgs) {
  if (!isSupabaseConfigured || !teacherId) return false;
  try {
    const cleanPkgs = (pkgs || []).map(({ stats: _ignored, ...rest }) => ({
      ...rest,
      teacherId,
      updatedAt: rest.updatedAt || new Date().toISOString(),
    }));

    if (cleanPkgs.length > 0) {
      const rows = cleanPkgs.map((pkg) => ({
        id: pkg.id,
        teacher_id: teacherId,
        data_paket: pkg,
        updated_at: pkg.updatedAt,
      }));
      const { error } = await supabase
        .from('paket_analisis')
        .upsert(rows, { onConflict: 'id' });
      if (error) throw error;
    }

    const { data: existingRows, error: fetchErr } = await supabase
      .from('paket_analisis')
      .select('id')
      .eq('teacher_id', teacherId);

    if (!fetchErr && Array.isArray(existingRows)) {
      const activeIds = new Set(cleanPkgs.map((p) => p.id));
      const staleIds = existingRows.map((r) => r.id).filter((id) => !activeIds.has(id));
      if (staleIds.length > 0) {
        await supabase.from('paket_analisis').delete().in('id', staleIds);
      }
    }

    return true;
  } catch (err) {
    console.warn('Gagal sinkronisasi paket analisis ke Supabase:', err?.message || err);
    return false;
  }
}

async function syncGradebooksToSupabase(teacherId, gradebooksObj) {
  if (!isSupabaseConfigured || !teacherId) return false;
  try {
    const { error } = await supabase.from('rekap_nilai_guru').upsert(
      {
        teacher_id: teacherId,
        data_rekap: gradebooksObj || {},
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'teacher_id' }
    );
    if (error) throw error;
    return true;
  } catch (err) {
    console.warn('Gagal sinkronisasi rekap nilai ke Supabase:', err?.message || err);
    return false;
  }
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

function ensureArrayLength(arr, len, fillVal = 0) {
  const safeArr = Array.isArray(arr) ? [...arr] : [];
  if (safeArr.length >= len) return safeArr.slice(0, len);
  while (safeArr.length < len) {
    safeArr.push(fillVal);
  }
  return safeArr;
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
      bobotUraian: [],
    },
    students: [
      { id: 1, nama: 'Ahmad Husayni', jk: 'L', jawabanPG: 'ABABABABABABAABABABA', skorUraian: [] },
      { id: 2, nama: 'Ahmad Naufal Ramadhan', jk: 'L', jawabanPG: 'BABABABABABABABABABA', skorUraian: [] },
      { id: 3, nama: 'Aulia Reyhana Zema', jk: 'P', jawabanPG: 'AABBBBABBBABBABABABA', skorUraian: [] },
      { id: 4, nama: 'Auren Qanita Mahya', jk: 'P', jawabanPG: 'AAABBBBABBAABABABABA', skorUraian: [] },
      { id: 5, nama: 'Elvan Altezza', jk: 'L', jawabanPG: 'ABABABAABBABAABAAABA', skorUraian: [] },
      { id: 6, nama: 'Hana Humaira', jk: 'P', jawabanPG: 'AAAABBAABAAABABBBABA', skorUraian: [] },
      { id: 7, nama: 'Karla Julyani', jk: 'P', jawabanPG: 'AAABBBABBAAABABBBABA', skorUraian: [] },
      { id: 8, nama: 'Mariya', jk: 'P', jawabanPG: 'BABBBBABBBABBABABAAA', skorUraian: [] },
      { id: 9, nama: 'Muhamaad Faiz', jk: 'L', jawabanPG: 'AAAAAAAAAAAAAAAAAAAA', skorUraian: [] },
      { id: 10, nama: 'Muknis Al Mukarim', jk: 'L', jawabanPG: 'BBABBBABBABBBBBABBBA', skorUraian: [] },
      { id: 11, nama: 'Nor Azizah', jk: 'P', jawabanPG: 'ABABBBABABBABABBABBA', skorUraian: [] },
      { id: 12, nama: 'Siti Nur Latipah', jk: 'P', jawabanPG: 'AAABBBABBAABBBBABABA', skorUraian: [] },
      { id: 13, nama: 'Sheza Khirani Putri', jk: 'P', jawabanPG: 'AAABBBAABAABBABABABA', skorUraian: [] },
      { id: 14, nama: 'Muhammad Yusuf', jk: 'L', jawabanPG: 'BBBABBBBBBABBAABBBAB', skorUraian: [] },
      { id: 15, nama: 'Gusti Umar Hasan', jk: 'L', jawabanPG: 'ABABABABABBABABABABA', skorUraian: [] },
    ],
  },
];

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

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
// KOMPONEN HALAMAN LOGIN & REGISTRASI AKUN GURU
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
  const [showPassword, setShowPassword] = useState(false);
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
      setAuthError(
        'Akun guru tidak ditemukan. Periksa username/NIP atau buat akun baru pada tab Daftar Guru.'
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
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between">
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-10">
        <div className="max-w-5xl w-full bg-white rounded-3xl shadow-xl border border-slate-200/80 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* PANEL KIRI: IDENTITAS SEKOLAH & FITUR SISTEM */}
          <div className="lg:col-span-5 bg-gradient-to-br from-teal-900 via-teal-800 to-emerald-900 text-white p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-white/5 pointer-events-none" />
            <div className="absolute -left-12 -bottom-12 w-56 h-56 rounded-full bg-emerald-400/10 pointer-events-none" />

            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-emerald-200 text-[11px] font-semibold mb-6">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Portal Evaluasi Pembelajaran • {APP_VERSION}</span>
              </div>

              <div className="flex items-center gap-3.5 mb-5">
                <div className="w-12 h-12 rounded-2xl bg-white text-teal-900 flex items-center justify-center shadow-md shrink-0">
                  <Calculator className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold tracking-tight leading-snug">
                    SDN ROHAM RAYA
                  </h2>
                  <p className="text-xs text-teal-200">
                    Berprestasi, Berkarakter &amp; Berbudaya
                  </p>
                </div>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight mb-3">
                Analisis Butir Soal &amp; Rekap Nilai Siswa
              </h1>
              <p className="text-xs sm:text-sm text-teal-100/90 leading-relaxed mb-6">
                Sistem terpadu untuk analisis psikometrik soal PG &amp; Uraian (Tingkat Kesukaran,
                Daya Beda, Reliabilitas KR-20) sekaligus rekapitulasi nilai PH, PSTS, dan PSAS.
              </p>

              <div className="space-y-3 text-xs text-teal-50">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                  <span>Import daftar nama siswa otomatis dari file Excel (.csv)</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                  <span>Rekap Nilai Harian (PH), PSTS, PSAS &amp; Nilai Akhir terintegrasi</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                  <span>Tersinkronisasi otomatis lintas perangkat via Cloud Supabase</span>
                </div>
              </div>
            </div>

            <div className="relative z-10 mt-8 pt-5 border-t border-white/15 flex items-center justify-between text-[11px] text-teal-200">
              <span>Tim IT SDN Roham Raya</span>
              <span className="px-2 py-0.5 rounded bg-white/10 font-mono font-semibold text-white">
                {APP_VERSION}
              </span>
            </div>
          </div>

          {/* PANEL KANAN: FORMULIR LOGIN / REGISTRASI / ADMIN */}
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center bg-white">
            <div className="max-w-md w-full mx-auto">
              <div className="mb-6">
                <h3 className="text-xl font-extrabold text-slate-900">
                  {authTab === 'login'
                    ? 'Masuk ke Akun Guru'
                    : authTab === 'register'
                    ? 'Pendaftaran Akun Guru Baru'
                    : 'Akses Administrator Sekolah'}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {authTab === 'login'
                    ? 'Silakan masukkan username atau NIP beserta kata sandi Anda.'
                    : authTab === 'register'
                    ? 'Buat akun mandiri untuk menyimpan analisis soal dan daftar nilai.'
                    : 'Kelola akun guru dan lakukan reset kata sandi.'}
                </p>
              </div>

              {/* Switcher Tab */}
              <div className="grid grid-cols-3 bg-slate-100 p-1 rounded-xl mb-6 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login');
                    setAuthError('');
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                    authTab === 'login'
                      ? 'bg-white text-teal-800 shadow-xs'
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
                  className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                    authTab === 'register'
                      ? 'bg-white text-teal-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Daftar Guru
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('admin');
                    setAuthError('');
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                    authTab === 'admin'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <UserCog className="w-3.5 h-3.5" />
                  Admin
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
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Username / NIP / Nama Guru
                    </label>
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="Masukkan username atau NIP Anda"
                      className="w-full px-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-600 focus:border-teal-600 outline-none transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Kata Sandi / PIN
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Masukkan kata sandi atau PIN"
                        className="w-full pl-4 pr-11 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-600 focus:border-teal-600 outline-none transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="text-slate-400 hover:text-slate-600 absolute right-3.5 top-1/2 -translate-y-1/2 cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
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
                        Nama Lengkap &amp; Gelar <span className="text-rose-600">*</span>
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
                    className="w-full py-2.5 px-4 mt-1 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    Daftar &amp; Masuk Akun Guru
                  </button>
                </form>
              )}

              {authTab === 'admin' && (
                <form onSubmit={handleAdminSubmit} className="space-y-4">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                    Khusus <strong>Administrator / Tim IT Sekolah</strong> untuk mengelola akun
                    guru, mengecek kata sandi, serta melakukan reset password.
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
                    className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    Masuk Panel Admin Sekolah
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      <footer className="bg-white border-t border-slate-200 py-3.5 px-4 text-center text-xs text-slate-500">
        Sistem Analisis Butir Soal &amp; Hasil Ulangan ({APP_VERSION}) •{' '}
        <span className="font-semibold text-teal-800">Dibuat oleh Tim IT SDN Roham Raya</span>
      </footer>
    </div>
  );
}

// ============================================================================
// PANEL KHUSUS ADMIN SEKOLAH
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
                <h1 className="text-base sm:text-lg font-bold tracking-tight">
                  Panel Administrator Akun Guru ({APP_VERSION})
                </h1>
                <p className="text-xs text-slate-300">
                  Manajemen Akun, Pemeriksaan &amp; Reset Kata Sandi Guru • SDN Roham Raya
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">Total Akun Guru Terdaftar</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{teachers.length} Akun</p>
            </div>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">Status Keamanan Data</p>
              <p className="text-sm font-bold text-teal-700 mt-2 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Terisolasi &amp; Tersinkron Cloud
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

          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Daftar Akun Guru &amp; Kontrol Kata Sandi
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Klik ikon mata untuk mengecek kata sandi guru yang lupa, atau klik Reset Sandi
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
                    <th className="py-3 px-4">Nama Lengkap &amp; NIP</th>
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
        Sistem Analisis Butir Soal &amp; Hasil Ulangan ({APP_VERSION}) •{' '}
        <span className="font-semibold text-teal-800">Dibuat oleh Tim IT SDN Roham Raya</span>
      </footer>
    </div>
  );
}

// ============================================================================
// FUNGSI HELPER STATISTIK & PSIKOMETRIK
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

function computePackageAnalysis(pkg) {
  const { config, students } = pkg;
  const kunci = (config.kunciJawaban || '').toUpperCase().trim();
  const numItemsPG = kunci.length;
  const numUraian = Math.max(0, Number(config.jumlahUraian) || 0);

  const maxSkorPG = numItemsPG * Number(config.skorBenar);
  const maxSkorUraian = Array.from({ length: numUraian }).reduce(
    (acc, _, idx) => acc + (Number(config.bobotUraian?.[idx]) ?? 10),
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
      const maxU = Number(config.bobotUraian?.[u]) ?? 10;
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
// KOMPONEN REKAP NILAI HARIAN (PH), PSTS, PSAS & NILAI AKHIR PER MAPEL
// ============================================================================
function GradebookView({
  packagesWithStats,
  gradebooks,
  setGradebooks,
  selectedPkgId,
  setSelectedPkgId,
  onBackToDashboard,
  showToast,
}) {
  const [searchStudent, setSearchStudent] = useState('');

  const activePkg = useMemo(() => {
    return (
      packagesWithStats.find((p) => p.id === selectedPkgId) || packagesWithStats[0] || null
    );
  }, [packagesWithStats, selectedPkgId]);

  useEffect(() => {
    if (!activePkg) return;
    setGradebooks((prev) => {
      const existing = prev[activePkg.id];

      if (!existing) {
        const isPSAS = /psas|pas|psat|pat|akhir/i.test(activePkg.metadata.namaTes || '');
        const isPSTS = /psts|pts|tengah/i.test(activePkg.metadata.namaTes || '');

        const initialRecords = activePkg.stats.processedStudents.map((s, idx) => {
          const autoScore = Number(s.nilaiAkhir.toFixed(1));
          return {
            id: s.id || idx + 1,
            nama: s.nama,
            jk: s.jk,
            phScores: [0, 0, 0],
            psts: isPSTS && autoScore > 0 ? autoScore : 0,
            psas: isPSAS && autoScore > 0 ? autoScore : 0,
            manualNilaiAkhir: null,
          };
        });

        return {
          ...prev,
          [activePkg.id]: {
            phLabels: ['PH 1', 'PH 2', 'PH 3'],
            records: initialRecords,
          },
        };
      }

      const existingNames = new Set(existing.records.map((r) => r.nama.toLowerCase()));
      const newStudents = activePkg.stats.processedStudents.filter(
        (s) => !existingNames.has(s.nama.toLowerCase())
      );

      if (newStudents.length === 0) return prev;

      const phCount = existing.phLabels.length;
      const appended = newStudents.map((s, idx) => ({
        id: s.id || Date.now() + idx,
        nama: s.nama,
        jk: s.jk,
        phScores: Array(phCount).fill(0),
        psts: 0,
        psas: 0,
        manualNilaiAkhir: null,
      }));

      return {
        ...prev,
        [activePkg.id]: {
          ...existing,
          records: [...existing.records, ...appended],
        },
      };
    });
  }, [activePkg?.id, activePkg?.stats.processedStudents.length]);

  if (!activePkg) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <p className="text-sm font-semibold text-slate-700 mb-3">
            Belum ada paket mata pelajaran untuk direkap nilainya.
          </p>
          <button
            onClick={onBackToDashboard}
            className="px-4 py-2 text-xs font-bold text-white bg-teal-700 rounded-lg cursor-pointer"
          >
            Kembali ke Dashboard
          </button>
        </div>
      </main>
    );
  }

  const currentGB = gradebooks[activePkg.id] || {
    phLabels: ['PH 1', 'PH 2', 'PH 3'],
    records: [],
  };

  const updateCurrentGB = (updaterFn) => {
    setGradebooks((prev) => {
      const base = prev[activePkg.id] || currentGB;
      return {
        ...prev,
        [activePkg.id]: updaterFn(base),
      };
    });
  };

  const handleAddPHColumn = () => {
    updateCurrentGB((gb) => {
      const nextNum = gb.phLabels.length + 1;
      return {
        ...gb,
        phLabels: [...gb.phLabels, `PH ${nextNum}`],
        records: gb.records.map((r) => ({
          ...r,
          phScores: [...r.phScores, 0],
        })),
      };
    });
    showToast('Kolom Penilaian Harian (PH) baru ditambahkan.');
  };

  const handleRemovePHColumn = (colIdx) => {
    if (currentGB.phLabels.length <= 1) {
      showToast('Minimal harus terdapat 1 kolom Penilaian Harian (PH).', 'error');
      return;
    }
    updateCurrentGB((gb) => ({
      ...gb,
      phLabels: gb.phLabels.filter((_, i) => i !== colIdx),
      records: gb.records.map((r) => ({
        ...r,
        phScores: r.phScores.filter((_, i) => i !== colIdx),
      })),
    }));
    showToast('Kolom Penilaian Harian dihapus.');
  };

  const handleRenamePHLabel = (colIdx, newLabel) => {
    updateCurrentGB((gb) => ({
      ...gb,
      phLabels: gb.phLabels.map((lbl, i) => (i === colIdx ? newLabel : lbl)),
    }));
  };

  const handleUpdatePHScore = (recordId, phIdx, val) => {
    const num = val === '' ? 0 : Math.min(100, Math.max(0, Number(val)));
    updateCurrentGB((gb) => ({
      ...gb,
      records: gb.records.map((r) => {
        if (r.id !== recordId) return r;
        const nextPH = [...r.phScores];
        nextPH[phIdx] = num;
        return { ...r, phScores: nextPH };
      }),
    }));
  };

  const handleUpdateField = (recordId, field, val) => {
    updateCurrentGB((gb) => ({
      ...gb,
      records: gb.records.map((r) => {
        if (r.id !== recordId) return r;
        if (field === 'manualNilaiAkhir') {
          if (val === '' || val === null) {
            return { ...r, manualNilaiAkhir: null };
          }
          return { ...r, manualNilaiAkhir: Math.min(100, Math.max(0, Number(val))) };
        }
        const num = val === '' ? 0 : Math.min(100, Math.max(0, Number(val)));
        return { ...r, [field]: num };
      }),
    }));
  };

  const handleSyncFromAnalysis = (targetField) => {
    const mapByName = new Map(
      activePkg.stats.processedStudents.map((s) => [
        s.nama.toLowerCase(),
        Number(s.nilaiAkhir.toFixed(1)),
      ])
    );
    updateCurrentGB((gb) => ({
      ...gb,
      records: gb.records.map((r) => {
        const syncedVal = mapByName.get(r.nama.toLowerCase());
        if (syncedVal === undefined) return r;
        return { ...r, [targetField]: syncedVal };
      }),
    }));
    showToast(
      `Nilai hasil analisis "${activePkg.metadata.mataPelajaran}" berhasil disalin ke kolom ${targetField.toUpperCase()}.`
    );
  };

  const computedRecords = useMemo(() => {
    return currentGB.records.map((r) => {
      const phLen = currentGB.phLabels.length || 1;
      const sumPH = r.phScores.reduce((acc, v) => acc + (Number(v) || 0), 0);
      const avgPH = sumPH / phLen;
      const psts = Number(r.psts) || 0;
      const psas = Number(r.psas) || 0;

      const totalKomponen = avgPH + psts + psas;
      const rataRataPenilaian = totalKomponen / 3;

      const isEdited = r.manualNilaiAkhir !== null && r.manualNilaiAkhir !== undefined;
      const nilaiAkhir = isEdited ? Number(r.manualNilaiAkhir) : rataRataPenilaian;
      const isTuntas = nilaiAkhir >= Number(activePkg.config.kkm || 65);

      return {
        ...r,
        avgPH,
        psts,
        psas,
        totalKomponen,
        rataRataPenilaian,
        nilaiAkhir,
        isEdited,
        isTuntas,
      };
    });
  }, [currentGB, activePkg.config.kkm]);

  const filteredRecords = useMemo(() => {
    const q = searchStudent.trim().toLowerCase();
    if (!q) return computedRecords;
    return computedRecords.filter((r) => r.nama.toLowerCase().includes(q));
  }, [computedRecords, searchStudent]);

  // Ekspor Rekap Nilai ke Excel (.csv)
  const handleExportGradebookExcel = () => {
    const headers = [
      'No',
      'Nama Peserta Didik',
      'L/P',
      ...currentGB.phLabels,
      'Rata-Rata PH',
      'PSTS',
      'PSAS',
      'Total (R.PH+PSTS+PSAS)',
      'Rata-Rata Penilaian',
      'Nilai Akhir (Rapor)',
      'Keterangan',
    ];

    const dataRows = computedRecords.map((r, idx) => [
      idx + 1,
      `"${r.nama}"`,
      r.jk,
      ...r.phScores,
      r.avgPH.toFixed(1),
      r.psts,
      r.psas,
      r.totalKomponen.toFixed(1),
      r.rataRataPenilaian.toFixed(1),
      r.nilaiAkhir.toFixed(1),
      r.isTuntas ? 'TUNTAS' : 'BELUM TUNTAS',
    ]);

    const csvRows = [
      [`"REKAPITULASI NILAI MATA PELAJARAN: ${activePkg.metadata.mataPelajaran}"`],
      [
        `"${activePkg.metadata.namaSekolah} | ${activePkg.metadata.kelasSemester} | TP ${
          activePkg.metadata.tahunPelajaran || '2025/2026'
        } | KKM: ${activePkg.config.kkm}"`,
      ],
      [],
      headers,
      ...dataRows,
    ];

    const csvContent =
      '\uFEFF' + csvRows.map((row) => row.join(';')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Rekap_Nilai_${activePkg.metadata.mataPelajaran.replace(/\s+/g, '_')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('File Rekap Nilai (.csv siap buka di Excel) berhasil diunduh.');
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="no-print bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
              Menu Otomatis Pasca Analisis Soal
            </span>
            <span className="text-xs text-slate-400">• KKM: {activePkg.config.kkm}</span>
          </div>
          <h2 className="text-lg font-extrabold text-slate-900">
            Input &amp; Rekap Nilai Siswa per Mata Pelajaran
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola Nilai Harian (PH), PSTS, PSAS, rata-rata otomatis, serta Nilai Akhir yang dapat
            diedit langsung oleh guru.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">
              Pilih Mata Pelajaran:
            </label>
            <div className="relative">
              <select
                value={activePkg.id}
                onChange={(e) => setSelectedPkgId(e.target.value)}
                className="appearance-none pl-3 pr-9 py-2 text-xs font-bold text-teal-900 bg-teal-50 border border-teal-300 rounded-xl outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer"
              >
                {packagesWithStats.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.metadata.mataPelajaran} ({p.metadata.kelasSemester})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-teal-700 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-end">
            <button
              type="button"
              onClick={handleExportGradebookExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              Unduh Excel (.csv)
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition cursor-pointer shadow-2xs"
            >
              <Printer className="w-3.5 h-3.5" />
              Cetak Rekap
            </button>
          </div>
        </div>
      </div>

      {/* PANEL SINKRONISASI NILAI DARI HASIL ANALISIS BUTIR SOAL */}
      <div className="no-print bg-gradient-to-r from-slate-900 to-teal-950 text-white p-4 sm:p-5 rounded-2xl flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-white/10 text-emerald-300 shrink-0 mt-0.5">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold">
              Sinkronisasi Nilai Hasil Analisis Butir Soal ({activePkg.metadata.mataPelajaran})
            </h3>
            <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
              Anda dapat langsung menyalin nilai akhir hasil koreksi soal dari paket{' '}
              <strong className="text-white">
                {activePkg.metadata.mataPelajaran} ({activePkg.metadata.namaTes})
              </strong>{' '}
              ke kolom PSTS atau PSAS di bawah ini dengan satu klik.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleSyncFromAnalysis('psts')}
            className="px-3 py-2 text-xs font-bold bg-white/15 hover:bg-white/25 text-white border border-white/20 rounded-xl transition cursor-pointer"
          >
            Salin ke PSTS
          </button>
          <button
            type="button"
            onClick={() => handleSyncFromAnalysis('psas')}
            className="px-3 py-2 text-xs font-bold bg-emerald-400 hover:bg-emerald-300 text-teal-950 rounded-xl transition cursor-pointer"
          >
            Salin ke PSAS
          </button>
        </div>
      </div>

      {/* TABEL REKAPITULASI NILAI SISWA */}
      <div className="print-container bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Daftar Nilai {activePkg.metadata.mataPelajaran} — {activePkg.metadata.kelasSemester}
            </h3>
            <p className="text-xs text-slate-500">
              Total = Rata-Rata PH + PSTS + PSAS • Rata-Rata = Total ÷ 3 • Kolom{' '}
              <strong className="text-teal-700">Nilai Akhir</strong> dapat diedit langsung oleh guru.
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari siswa..."
                value={searchStudent}
                onChange={(e) => setSearchStudent(e.target.value)}
                className="pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-600 outline-none w-44"
              />
            </div>
            <button
              type="button"
              onClick={handleAddPHColumn}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Nilai Harian (PH)
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-100 text-slate-700 uppercase font-bold border-b border-slate-200">
              <tr>
                <th className="py-3 px-2.5 text-center w-10 sticky left-0 bg-slate-100 z-10">No</th>
                <th className="py-3 px-3 min-w-[175px] sticky left-10 bg-slate-100 z-10 border-r border-slate-200">
                  Nama Peserta Didik
                </th>
                <th className="py-3 px-2 text-center w-12">L/P</th>

                {currentGB.phLabels.map((lbl, cIdx) => (
                  <th
                    key={cIdx}
                    className="py-2 px-1.5 text-center min-w-[76px] bg-sky-50/80 border-x border-slate-200/70"
                  >
                    <div className="flex items-center justify-center gap-1">
                      <input
                        type="text"
                        value={lbl}
                        onChange={(e) => handleRenamePHLabel(cIdx, e.target.value)}
                        title="Klik untuk mengubah nama kolom PH"
                        className="w-12 text-center bg-transparent hover:bg-white focus:bg-white rounded px-1 py-0.5 text-[11px] font-bold text-sky-900 outline-none"
                      />
                      {currentGB.phLabels.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemovePHColumn(cIdx)}
                          title="Hapus kolom PH ini"
                          className="no-print text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </th>
                ))}

                <th className="py-3 px-2.5 text-center bg-sky-100/80 text-sky-900 min-w-[78px]">
                  Rata2 PH
                </th>
                <th className="py-3 px-2 text-center bg-amber-50/80 text-amber-900 min-w-[74px]">
                  PSTS
                </th>
                <th className="py-3 px-2 text-center bg-amber-50/80 text-amber-900 min-w-[74px]">
                  PSAS
                </th>
                <th className="py-3 px-2.5 text-center bg-slate-200/70 text-slate-900 min-w-[74px]">
                  Total
                </th>
                <th className="py-3 px-2.5 text-center bg-slate-200/70 text-slate-900 min-w-[82px]">
                  Rata-Rata
                </th>
                <th className="py-3 px-2.5 text-center bg-teal-100/90 text-teal-950 min-w-[105px]">
                  <div className="flex items-center justify-center gap-1">
                    <span>Nilai Akhir</span>
                    <Edit3 className="w-3 h-3 text-teal-700" />
                  </div>
                </th>
                <th className="py-3 px-2.5 text-center min-w-[85px]">Ketuntasan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecords.map((rec, idx) => (
                <tr key={rec.id} className="hover:bg-slate-50/80">
                  <td className="py-2 px-2.5 text-center text-slate-500 font-medium sticky left-0 bg-white z-10">
                    {idx + 1}
                  </td>
                  <td className="py-2 px-3 font-semibold text-slate-800 sticky left-10 bg-white z-10 border-r border-slate-200">
                    {rec.nama}
                  </td>
                  <td className="py-2 px-2 text-center text-slate-600">{rec.jk}</td>

                  {rec.phScores.map((score, pIdx) => (
                    <td
                      key={pIdx}
                      className="py-1.5 px-1.5 text-center bg-sky-50/20 border-x border-slate-100"
                    >
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={score === 0 ? '' : score}
                        placeholder="0"
                        onChange={(e) => handleUpdatePHScore(rec.id, pIdx, e.target.value)}
                        className="w-14 text-center py-1 px-1 text-xs border border-slate-300 rounded bg-white focus:border-sky-600 focus:ring-1 focus:ring-sky-600 outline-none font-mono"
                      />
                    </td>
                  ))}

                  <td className="py-2 px-2.5 text-center font-bold text-sky-800 bg-sky-50/60 font-mono">
                    {rec.avgPH.toFixed(1)}
                  </td>

                  <td className="py-1.5 px-1.5 text-center bg-amber-50/20">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={rec.psts === 0 ? '' : rec.psts}
                      placeholder="0"
                      onChange={(e) => handleUpdateField(rec.id, 'psts', e.target.value)}
                      className="w-14 text-center py-1 px-1 text-xs border border-slate-300 rounded bg-white focus:border-amber-600 focus:ring-1 focus:ring-amber-600 outline-none font-mono"
                    />
                  </td>

                  <td className="py-1.5 px-1.5 text-center bg-amber-50/20">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={rec.psas === 0 ? '' : rec.psas}
                      placeholder="0"
                      onChange={(e) => handleUpdateField(rec.id, 'psas', e.target.value)}
                      className="w-14 text-center py-1 px-1 text-xs border border-slate-300 rounded bg-white focus:border-amber-600 focus:ring-1 focus:ring-amber-600 outline-none font-mono"
                    />
                  </td>

                  <td className="py-2 px-2.5 text-center font-semibold text-slate-700 bg-slate-50 font-mono">
                    {rec.totalKomponen.toFixed(1)}
                  </td>

                  <td className="py-2 px-2.5 text-center font-bold text-slate-800 bg-slate-50 font-mono">
                    {rec.rataRataPenilaian.toFixed(1)}
                  </td>

                  <td className="py-1.5 px-2 text-center bg-teal-50/50">
                    <div className="flex items-center justify-center gap-1">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={
                          rec.isEdited
                            ? rec.manualNilaiAkhir
                            : Number(rec.rataRataPenilaian.toFixed(1))
                        }
                        onChange={(e) =>
                          handleUpdateField(rec.id, 'manualNilaiAkhir', e.target.value)
                        }
                        title="Nilai Akhir (Ketik langsung untuk menyesuaikan nilai rapor)"
                        className={`w-16 text-center py-1 px-1 text-xs font-bold rounded border outline-none font-mono ${
                          rec.isEdited
                            ? 'bg-amber-50 border-amber-400 text-amber-900'
                            : 'bg-white border-teal-300 text-teal-900 focus:border-teal-600'
                        }`}
                      />
                      {rec.isEdited && (
                        <button
                          type="button"
                          onClick={() => handleUpdateField(rec.id, 'manualNilaiAkhir', null)}
                          title="Kembalikan ke rata-rata otomatis"
                          className="no-print text-amber-700 hover:text-slate-900 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </td>

                  <td className="py-2 px-2.5 text-center">
                    {rec.isTuntas ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        TUNTAS
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                        BELUM
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            {computedRecords.length > 0 && (
              <tfoot className="bg-slate-100 border-t-2 border-slate-300 font-bold text-slate-800">
                <tr>
                  <td
                    colSpan={3}
                    className="py-2.5 px-3 text-right sticky left-0 bg-slate-100 z-10 border-r border-slate-200"
                  >
                    Rata-Rata Kelas:
                  </td>
                  {currentGB.phLabels.map((_, cIdx) => {
                    const avgCol =
                      computedRecords.reduce((acc, r) => acc + (Number(r.phScores[cIdx]) || 0), 0) /
                      computedRecords.length;
                    return (
                      <td key={cIdx} className="py-2.5 px-2 text-center font-mono text-sky-900">
                        {avgCol.toFixed(1)}
                      </td>
                    );
                  })}
                  <td className="py-2.5 px-2 text-center font-mono text-sky-900 bg-sky-100/70">
                    {(
                      computedRecords.reduce((acc, r) => acc + r.avgPH, 0) / computedRecords.length
                    ).toFixed(1)}
                  </td>
                  <td className="py-2.5 px-2 text-center font-mono text-amber-900">
                    {(
                      computedRecords.reduce((acc, r) => acc + r.psts, 0) / computedRecords.length
                    ).toFixed(1)}
                  </td>
                  <td className="py-2.5 px-2 text-center font-mono text-amber-900">
                    {(
                      computedRecords.reduce((acc, r) => acc + r.psas, 0) / computedRecords.length
                    ).toFixed(1)}
                  </td>
                  <td className="py-2.5 px-2 text-center font-mono">
                    {(
                      computedRecords.reduce((acc, r) => acc + r.totalKomponen, 0) /
                      computedRecords.length
                    ).toFixed(1)}
                  </td>
                  <td className="py-2.5 px-2 text-center font-mono">
                    {(
                      computedRecords.reduce((acc, r) => acc + r.rataRataPenilaian, 0) /
                      computedRecords.length
                    ).toFixed(1)}
                  </td>
                  <td className="py-2.5 px-2 text-center font-mono text-teal-900 bg-teal-100/80">
                    {(
                      computedRecords.reduce((acc, r) => acc + r.nilaiAkhir, 0) /
                      computedRecords.length
                    ).toFixed(1)}
                  </td>
                  <td className="py-2.5 px-2 text-center text-[11px] text-teal-800">
                    {computedRecords.filter((r) => r.isTuntas).length}/{computedRecords.length}{' '}
                    Tuntas
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </main>
  );
}

// ============================================================================
// KOMPONEN UTAMA APLIKASI
// ============================================================================
export default function App() {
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

  // State paket mata pelajaran milik guru aktif
  const [packages, setPackages] = useState([]);

  // State rekap nilai PH, PSTS, PSAS per mata pelajaran milik guru aktif
  const [gradebooks, setGradebooks] = useState({});

  // Status Sinkronisasi Cloud Supabase
  const [cloudSyncStatus, setCloudSyncStatus] = useState(() =>
    isSupabaseConfigured ? 'Terhubung Cloud' : 'Mode Lokal'
  );
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const skipNextCloudPushRef = useRef(false);

  // View Mode: 'dashboard' | 'workspace' | 'gradebook'
  const [viewMode, setViewMode] = useState('dashboard');
  const [activePackageId, setActivePackageId] = useState(DEFAULT_PACKAGE_ID);
  const [activeTab, setActiveTab] = useState('input');
  const [lastSavedTime, setLastSavedTime] = useState('Tersimpan Otomatis');

  // Filter & Pencarian Dashboard
  const [dashSearch, setDashSearch] = useState('');
  const [filterKelas, setFilterKelas] = useState('ALL');
  const [filterSemester, setFilterSemester] = useState('ALL');
  const [filterTahun, setFilterTahun] = useState('ALL');

  // Pencarian Siswa di Workspace
  const [studentSearch, setStudentSearch] = useState('');

  // Modals & Refs
  const [showNewMapelModal, setShowNewMapelModal] = useState(false);
  const [showImportExcelModal, setShowImportExcelModal] = useState(false);
  const [deleteConfirmPkg, setDeleteConfirmPkg] = useState(null);
  const [pasteText, setPasteText] = useState('');
  const [notification, setNotification] = useState(null);
  const fileInputRef = useRef(null);
  const excelStudentInputRef = useRef(null);

  const currentTeacher = useMemo(() => {
    if (!authState.currentTeacherId) return null;
    return authState.teachers.find((t) => t.id === authState.currentTeacherId) || null;
  }, [authState]);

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

      if (teacher.id === DEFAULT_TEACHER_MAYA_ID) {
        localStorage.setItem(perTeacherKey, JSON.stringify(INITIAL_PACKAGES));
        return INITIAL_PACKAGES;
      }
    } catch (e) {
      console.error('Gagal memuat data paket guru:', e);
    }
    return [];
  };

  const loadGradebooksForTeacher = (teacher) => {
    if (!teacher) return {};
    try {
      const savedGB = localStorage.getItem(getGradebookStorageKey(teacher.id));
      if (savedGB) {
        const parsed = JSON.parse(savedGB);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (e) {
      console.error('Gagal memuat data rekap nilai guru:', e);
    }
    return {};
  };

  // Sinkronisasi daftar akun guru dari Supabase saat aplikasi dibuka
  useEffect(() => {
    let active = true;
    (async () => {
      if (!isSupabaseConfigured) return;
      const cloudTeachers = await fetchTeachersFromSupabase();
      if (!active || !cloudTeachers) return;

      setAuthState((prev) => {
        if (cloudTeachers.length === 0) {
          prev.teachers.forEach((t) => {
            upsertTeacherToSupabase(t);
          });
          return prev;
        }
        const mergedMap = new Map();
        prev.teachers.forEach((t) => mergedMap.set(t.id, t));
        cloudTeachers.forEach((t) => mergedMap.set(t.id, t));
        return {
          ...prev,
          teachers: Array.from(mergedMap.values()),
        };
      });
    })();
    return () => {
      active = false;
    };
  }, []);

  // Muat data lokal instan, lalu tarik pembaruan terbaru dari Supabase saat akun guru aktif
  const pullCloudDataForTeacher = async (teacher, localFallbackPkgs, localFallbackGB) => {
    if (!teacher || !isSupabaseConfigured) return;
    setIsSyncingCloud(true);
    setCloudSyncStatus('Menarik Cloud...');
    const cloudResult = await fetchTeacherCloudData(teacher.id);
    if (!cloudResult) {
      setCloudSyncStatus('Lokal (Offline)');
      setIsSyncingCloud(false);
      return;
    }

    const { cloudPackages, cloudGradebooks } = cloudResult;

    if (cloudPackages && cloudPackages.length > 0) {
      skipNextCloudPushRef.current = true;
      setPackages(cloudPackages);
      localStorage.setItem(getTeacherStorageKey(teacher.id), JSON.stringify(cloudPackages));
      setActivePackageId((prevId) =>
        cloudPackages.some((p) => p.id === prevId) ? prevId : cloudPackages[0].id
      );
    } else if (localFallbackPkgs && localFallbackPkgs.length > 0) {
      await syncPackagesToSupabase(teacher.id, localFallbackPkgs);
    }

    if (cloudGradebooks && Object.keys(cloudGradebooks).length > 0) {
      skipNextCloudPushRef.current = true;
      setGradebooks(cloudGradebooks);
      localStorage.setItem(getGradebookStorageKey(teacher.id), JSON.stringify(cloudGradebooks));
    } else if (localFallbackGB && Object.keys(localFallbackGB).length > 0) {
      await syncGradebooksToSupabase(teacher.id, localFallbackGB);
    }

    setCloudSyncStatus('Tersinkron Cloud');
    setIsSyncingCloud(false);
  };

  useEffect(() => {
    if (!currentTeacher) {
      setPackages([]);
      setGradebooks({});
      return;
    }
    const loadedPkgs = loadPackagesForTeacher(currentTeacher);
    const loadedGB = loadGradebooksForTeacher(currentTeacher);
    skipNextCloudPushRef.current = true;
    setPackages(loadedPkgs);
    setGradebooks(loadedGB);
    if (loadedPkgs.length > 0) {
      setActivePackageId(loadedPkgs[0].id);
    }
    pullCloudDataForTeacher(currentTeacher, loadedPkgs, loadedGB);
  }, [currentTeacher?.id]);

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

  useEffect(() => {
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authState));
    } catch (e) {
      console.error('Gagal menyimpan sesi akun guru:', e);
    }
  }, [authState]);

  useEffect(() => {
    if (!currentTeacher) return;
    try {
      localStorage.setItem(getTeacherStorageKey(currentTeacher.id), JSON.stringify(packages));
      const now = new Date();
      const timeStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      setLastSavedTime(`Tersimpan (${timeStr})`);
    } catch (e) {
      console.error('Gagal menyimpan paket guru:', e);
    }

    if (!isSupabaseConfigured) return;
    if (skipNextCloudPushRef.current) {
      skipNextCloudPushRef.current = false;
      return;
    }

    const timer = setTimeout(async () => {
      setIsSyncingCloud(true);
      setCloudSyncStatus('Menyimpan Cloud...');
      const ok = await syncPackagesToSupabase(currentTeacher.id, packages);
      setCloudSyncStatus(ok ? 'Tersinkron Cloud' : 'Lokal (Offline)');
      setIsSyncingCloud(false);
    }, 500);

    return () => clearTimeout(timer);
  }, [packages, currentTeacher?.id]);

  useEffect(() => {
    if (!currentTeacher) return;
    try {
      localStorage.setItem(getGradebookStorageKey(currentTeacher.id), JSON.stringify(gradebooks));
    } catch (e) {
      console.error('Gagal menyimpan rekap nilai guru:', e);
    }

    if (!isSupabaseConfigured) return;
    const timer = setTimeout(async () => {
      setIsSyncingCloud(true);
      setCloudSyncStatus('Menyimpan Cloud...');
      const ok = await syncGradebooksToSupabase(currentTeacher.id, gradebooks);
      setCloudSyncStatus(ok ? 'Tersinkron Cloud' : 'Lokal (Offline)');
      setIsSyncingCloud(false);
    }, 500);

    return () => clearTimeout(timer);
  }, [gradebooks, currentTeacher?.id]);

  const showToast = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3500);
  };

  const handleLoginSuccess = (teacher) => {
    const owned = loadPackagesForTeacher(teacher);
    const ownedGB = loadGradebooksForTeacher(teacher);
    setPackages(owned);
    setGradebooks(ownedGB);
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
    setAuthState((prev) => {
      const updatedTeachers = prev.teachers.map((t) =>
        t.id === teacherId ? { ...t, password: newPassword } : t
      );
      const target = updatedTeachers.find((t) => t.id === teacherId);
      if (target) upsertTeacherToSupabase(target);
      return {
        ...prev,
        teachers: updatedTeachers,
      };
    });
    showToast('Kata sandi akun guru berhasil diperbarui.');
  };

  const handleDeleteTeacherAccount = (teacherId) => {
    localStorage.removeItem(getTeacherStorageKey(teacherId));
    localStorage.removeItem(getGradebookStorageKey(teacherId));
    deleteTeacherFromSupabase(teacherId);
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
        bobotUraian: [],
      },
      students: [
        { id: 1, nama: 'Peserta Didik 1', jk: 'L', jawabanPG: '', skorUraian: [] },
        { id: 2, nama: 'Peserta Didik 2', jk: 'P', jawabanPG: '', skorUraian: [] },
      ],
    };

    localStorage.setItem(getTeacherStorageKey(newTeacher.id), JSON.stringify([starterPkg]));
    skipNextCloudPushRef.current = true;
    setPackages([starterPkg]);
    setGradebooks({});
    setActivePackageId(starterPkg.id);
    setAuthState((prev) => ({
      teachers: [...prev.teachers, newTeacher],
      currentTeacherId: newTeacher.id,
      isAdminSession: false,
    }));
    setViewMode('dashboard');
    upsertTeacherToSupabase(newTeacher);
    syncPackagesToSupabase(newTeacher.id, [starterPkg]);
    showToast(`Akun ${newTeacher.namaGuru} berhasil dibuat dan aktif!`);
  };

  const handleLogout = () => {
    setAuthState((prev) => ({
      ...prev,
      currentTeacherId: null,
      isAdminSession: false,
    }));
    setPackages([]);
    setGradebooks({});
    setViewMode('dashboard');
    showToast('Anda telah keluar dari akun.');
  };

  const packagesWithStats = useMemo(() => {
    return packages.map((pkg) => {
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
  }, [packages]);

  const completedPackages = useMemo(() => {
    return packagesWithStats.filter((p) =>
      p.students.some(
        (s) =>
          (s.jawabanPG || '').trim().length > 0 ||
          (Array.isArray(s.skorUraian) && s.skorUraian.some((u) => Number(u) > 0))
      )
    );
  }, [packagesWithStats]);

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

  const uniqueTahunOptions = useMemo(() => {
    const set = new Set([
      ...ACADEMIC_YEAR_OPTIONS,
      ...packagesWithStats.map((p) => p.metadata.tahunPelajaran).filter(Boolean),
    ]);
    return Array.from(set);
  }, [packagesWithStats]);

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

  const activePackage = useMemo(() => {
    return (
      packagesWithStats.find((p) => p.id === activePackageId) || packagesWithStats[0] || null
    );
  }, [packagesWithStats, activePackageId]);

  // ==========================================================================
  // HANDLERS DASHBOARD (CREATE, DUPLICATE, DELETE, BACKUP/RESTORE, GRADEBOOK)
  // ==========================================================================
  const handleOpenWorkspace = (pkgId, tab = 'input') => {
    setActivePackageId(pkgId);
    setActiveTab(tab);
    setStudentSearch('');
    setViewMode('workspace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenGradebook = (pkgId = null) => {
    const targetId = pkgId || completedPackages[0]?.id || packagesWithStats[0]?.id;
    if (targetId) {
      setActivePackageId(targetId);
    }
    setViewMode('gradebook');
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
          skorUraian: [],
        }))
      : [
          {
            id: 1,
            nama: 'Peserta Didik 1',
            jk: 'L',
            jawabanPG: '',
            skorUraian: [],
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
        bobotUraian: [],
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
    const countUraian = Number(sourcePkg.config.jumlahUraian) || 0;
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
        bobotUraian: ensureArrayLength(sourcePkg.config.bobotUraian, countUraian, 10),
      },
      students: sourcePkg.students.map((s, idx) => ({
        id: idx + 1,
        nama: s.nama,
        jk: s.jk,
        jawabanPG: '',
        skorUraian: Array(countUraian).fill(0),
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
    if (activePackageId === deleteConfirmPkg.id && nextList.length > 0) {
      setActivePackageId(nextList[0].id);
    }
    showToast(`Paket "${deleteConfirmPkg.metadata.mataPelajaran}" telah dihapus.`);
    setDeleteConfirmPkg(null);
  };

  const handleExportJSONBackup = () => {
    const payload = {
      app: 'Sistem Analisis Butir Soal Multi-Guru',
      version: APP_VERSION,
      exportedAt: new Date().toISOString(),
      teacher: currentTeacher
        ? {
            id: currentTeacher.id,
            username: currentTeacher.username,
            namaGuru: currentTeacher.namaGuru,
          }
        : null,
      packages: packagesWithStats.map(({ stats, ...rest }) => rest),
      gradebooks,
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
  // TEMPLATE EXCEL (CSV) HANYA NOMOR, NAMA SISWA, DAN JENIS KELAMIN
  // ==========================================================================
  const handleDownloadExcelTemplate = () => {
    const rows = [
      ['Nomor', 'Nama Siswa', 'Jenis Kelamin'],
      [1, 'Ahmad Husayni', 'L'],
      [2, 'Aulia Reyhana Zema', 'P'],
      [3, 'Muhammad Yusuf', 'L'],
    ];

    const csvContent = '\uFEFF' + rows.map((r) => r.join(';')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Template_Daftar_Siswa.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Template Excel/CSV (Nomor, Nama Siswa, Jenis Kelamin) berhasil diunduh.');
  };

  // Import file CSV / TSV / TXT dari Excel berisi Nomor, Nama Siswa, Jenis Kelamin
  const handleImportExcelFile = (e) => {
    const file = e.target.files?.[0];
    if (!file || !activePackage) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const text = String(evt.target.result || '');
        const lines = text
          .replace(/^\uFEFF/, '')
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);

        const countUraian = Number(activePackage.config.jumlahUraian) || 0;
        const importedStudents = [];

        lines.forEach((line) => {
          const delimiter = line.includes(';')
            ? ';'
            : line.includes('\t')
            ? '\t'
            : ',';
          const row = line.split(delimiter).map((c) => c.replace(/^"|"$/g, '').trim());
          if (row.length < 2) return;

          const col0 = row[0] || '';
          const col1 = row[1] || '';
          const col2 = (row[2] || '').toUpperCase();

          if (
            /^(no|nomor)$/i.test(col0) ||
            /^(nama|nama siswa|nama peserta didik)$/i.test(col1)
          ) {
            return;
          }

          let nama = '';
          let jkRaw = '';

          if (col0 !== '' && !isNaN(Number(col0)) && col1 !== '') {
            nama = col1;
            jkRaw = col2;
          } else if (col0 !== '') {
            nama = col0;
            jkRaw = col1.toUpperCase();
          }

          if (!nama) return;

          let jk = 'L';
          if (jkRaw.startsWith('P') || jkRaw.includes('PEREMPUAN') || jkRaw.includes('WANITA')) {
            jk = 'P';
          }

          importedStudents.push({
            id: importedStudents.length + 1,
            nama,
            jk,
            jawabanPG: '',
            skorUraian: Array(countUraian).fill(0),
          });
        });

        if (importedStudents.length === 0) {
          showToast(
            'Tidak ada data siswa yang terbaca. Pastikan file berisi kolom Nomor, Nama Siswa, dan Jenis Kelamin.',
            'error'
          );
          return;
        }

        updateActivePackage((pkg) => ({
          ...pkg,
          students: importedStudents,
        }));
        setShowImportExcelModal(false);
        showToast(`Berhasil mengimpor ${importedStudents.length} nama siswa!`);
      } catch {
        showToast('Gagal membaca file. Pastikan menggunakan file .csv dari Excel.', 'error');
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
    updateActivePackage((pkg) => {
      if (field === 'jumlahUraian') {
        const count = Math.max(0, Math.min(50, Math.floor(Number(value) || 0)));
        const nextBobot = ensureArrayLength(pkg.config.bobotUraian, count, 10);
        const nextStudents = pkg.students.map((s) => ({
          ...s,
          skorUraian: ensureArrayLength(s.skorUraian, count, 0),
        }));
        return {
          ...pkg,
          config: {
            ...pkg.config,
            jumlahUraian: count,
            bobotUraian: nextBobot,
          },
          students: nextStudents,
        };
      }
      return {
        ...pkg,
        config: { ...pkg.config, [field]: value },
      };
    });
  };

  const handleAddStudent = () => {
    updateActivePackage((pkg) => {
      const nextId =
        pkg.students.length > 0 ? Math.max(...pkg.students.map((s) => s.id)) + 1 : 1;
      const countUraian = Number(pkg.config.jumlahUraian) || 0;
      return {
        ...pkg,
        students: [
          ...pkg.students,
          {
            id: nextId,
            nama: `Peserta Didik ${nextId}`,
            jk: 'L',
            jawabanPG: '',
            skorUraian: Array(countUraian).fill(0),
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
    updateActivePackage((pkg) => {
      const countUraian = Number(pkg.config.jumlahUraian) || 0;
      return {
        ...pkg,
        students: pkg.students.map((s) => {
          if (s.id !== studentId) return s;
          const nextUraian = ensureArrayLength(s.skorUraian, countUraian, 0);
          nextUraian[uraianIdx] = numVal;
          return { ...s, skorUraian: nextUraian };
        }),
      };
    });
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

    const countUraian = Number(activePackage.config.jumlahUraian) || 0;
    const parsed = [];

    lines.forEach((line) => {
      const parts = line.includes('\t')
        ? line.split('\t')
        : line.includes(';')
        ? line.split(';')
        : line.split(',');

      const c0 = (parts[0] || '').trim();
      const c1 = (parts[1] || '').trim();
      const c2 = (parts[2] || '').trim();

      if (/^(no|nomor)$/i.test(c0) || /^(nama|nama siswa)$/i.test(c1)) return;

      let nama = '';
      let jkRaw = '';
      let jawaban = '';

      if (c0 !== '' && !isNaN(Number(c0)) && c1 !== '') {
        nama = c1;
        jkRaw = c2.toUpperCase();
      } else {
        nama = c0;
        if (c1.toUpperCase() === 'L' || c1.toUpperCase() === 'P') {
          jkRaw = c1.toUpperCase();
          jawaban = c2.toUpperCase().replace(/[^A-E?-]/g, '');
        } else {
          jawaban = c1.toUpperCase().replace(/[^A-E?-]/g, '');
        }
      }

      if (!nama) return;

      parsed.push({
        id: parsed.length + 1,
        nama,
        jk: jkRaw.startsWith('P') ? 'P' : 'L',
        jawabanPG: jawaban,
        skorUraian: Array(countUraian).fill(0),
      });
    });

    if (parsed.length === 0) {
      showToast('Data siswa tidak valid.', 'error');
      return;
    }

    updateActivePackage((pkg) => ({
      ...pkg,
      students: parsed,
    }));
    setShowImportExcelModal(false);
    setPasteText('');
    showToast(`Berhasil memuat ${parsed.length} data siswa.`);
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

  const filteredStudents = useMemo(() => {
    if (!activePackage) return [];
    const list = activePackage.stats.processedStudents;
    if (!studentSearch.trim()) return list;
    const q = studentSearch.toLowerCase();
    return list.filter((s) => s.nama.toLowerCase().includes(q));
  }, [activePackage, studentSearch]);

  const difficultyChartData = useMemo(() => {
    if (!activePackage) return [];
    return activePackage.stats.itemAnalysis.map((item) => ({
      name: `No.${item.nomor}`,
      kesukaran: Number(item.pValue.toFixed(2)),
      dayaBeda: Number(item.dIndex.toFixed(2)),
    }));
  }, [activePackage]);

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
                {viewMode !== 'dashboard' ? (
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
                        : viewMode === 'gradebook'
                        ? 'Rekap Nilai Siswa per Mata Pelajaran'
                        : `Analisis: ${activePackage?.metadata.mataPelajaran}`}
                    </h1>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                      {APP_VERSION}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <Check className="w-3 h-3" />
                      {lastSavedTime}
                    </span>
                    <button
                      type="button"
                      onClick={() => pullCloudDataForTeacher(currentTeacher, packages, gradebooks)}
                      title="Sinkronkan ulang data dari Cloud Supabase"
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                        isSupabaseConfigured
                          ? 'bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      <Cloud className={`w-3 h-3 ${isSyncingCloud ? 'animate-pulse' : ''}`} />
                      <span>{cloudSyncStatus}</span>
                      {isSupabaseConfigured && (
                        <RefreshCw className={`w-2.5 h-2.5 ${isSyncingCloud ? 'animate-spin' : ''}`} />
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 flex items-center gap-1.5 flex-wrap mt-0.5">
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
              ) : viewMode === 'gradebook' ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={handleLogout}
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
                    onClick={() => handleOpenGradebook(activePackage?.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition cursor-pointer"
                  >
                    <ClipboardList className="w-3.5 h-3.5" />
                    Rekap PH/PSTS/PSAS
                  </button>

                  <button
                    onClick={() => setShowImportExcelModal(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-teal-600" />
                    Import Excel Siswa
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

            {/* BANNER MENU OTOMATIS: INPUT DATA NILAI SISWA PER MATA PELAJARAN (PH, PSTS, PSAS) */}
            {completedPackages.length > 0 && (
              <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-teal-900 text-white rounded-2xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-sm">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-white/15 text-emerald-300 flex items-center justify-center shrink-0">
                    <ClipboardList className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm sm:text-base font-extrabold">
                        Menu Rekapitulasi &amp; Input Data Nilai Siswa per Mata Pelajaran
                      </h2>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-400 text-teal-950">
                        Aktif Otomatis
                      </span>
                    </div>
                    <p className="text-xs text-indigo-100 mt-1 leading-relaxed">
                      Anda telah menyelesaikan analisis butir soal untuk{' '}
                      <strong className="text-white">{completedPackages.length} mata pelajaran</strong>.
                      Buka menu ini untuk menginput <strong>Nilai Harian (PH dinamis)</strong>,{' '}
                      <strong>Rata-Rata PH</strong>, <strong>PSTS</strong>, <strong>PSAS</strong>,{' '}
                      <strong>Total &amp; Rata-Rata</strong>, serta <strong>Nilai Akhir</strong>{' '}
                      yang dapat diedit guru.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleOpenGradebook()}
                  className="px-4 py-2.5 text-xs font-extrabold text-indigo-950 bg-white hover:bg-indigo-50 rounded-xl shrink-0 transition cursor-pointer shadow-sm flex items-center justify-center gap-2"
                >
                  <ClipboardList className="w-4 h-4 text-indigo-700" />
                  Buka Input Data Nilai Siswa
                </button>
              </div>
            )}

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

            {/* GRID KARTU MATA PELAJARAN */}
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
                  const isCompletedInput = pkg.students.some(
                    (s) =>
                      (s.jawabanPG || '').length > 0 ||
                      (Array.isArray(s.skorUraian) && s.skorUraian.some((u) => Number(u) > 0))
                  );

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

                        {isCompletedInput && (
                          <button
                            onClick={() => handleOpenGradebook(pkg.id)}
                            title="Input Nilai PH, PSTS & PSAS mata pelajaran ini"
                            className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-bold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition cursor-pointer"
                          >
                            <ClipboardList className="w-3.5 h-3.5" />
                            Nilai
                          </button>
                        )}

                        <button
                          onClick={() => handleDuplicateTemplate(pkg)}
                          title="Duplikat daftar siswa untuk mata pelajaran lain"
                          className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5 text-teal-700" />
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
        {/* VIEW 2: REKAPITULASI NILAI HARIAN (PH), PSTS, PSAS & NILAI AKHIR      */}
        {/* ==================================================================== */}
        {viewMode === 'gradebook' && (
          <GradebookView
            packagesWithStats={packagesWithStats}
            gradebooks={gradebooks}
            setGradebooks={setGradebooks}
            selectedPkgId={activePackageId}
            setSelectedPkgId={setActivePackageId}
            onBackToDashboard={() => setViewMode('dashboard')}
            showToast={showToast}
          />
        )}

        {/* ==================================================================== */}
        {/* VIEW 3: WORKSPACE ANALISIS MATA PELAJARAN (4 TAB)                    */}
        {/* ==================================================================== */}
        {viewMode === 'workspace' && activePackage && (
          <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {/* KPI SUMMARY CARDS */}
            <div className="no-print grid grid-cols-2 lg:grid-cols-5 gap-3.5 mb-6">
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
                  <span>Peserta &amp; Butir Soal</span>
                  <BookOpen className="w-4 h-4 text-teal-600" />
                </div>
                <div className="text-xl font-bold text-slate-900">
                  {activePackage.stats.nStudents}{' '}
                  <span className="text-xs font-normal text-slate-500">Siswa</span> •{' '}
                  {activePackage.stats.numItemsPG}{' '}
                  <span className="text-xs font-normal text-slate-500">PG</span>
                  {activePackage.stats.numUraian > 0 && (
                    <span className="text-xs font-semibold text-amber-700">
                      {' '}
                      +{activePackage.stats.numUraian}U
                    </span>
                  )}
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
                      Identitas Satuan Pendidikan &amp; Mata Pelajaran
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
                        Kunci Jawaban &amp; Parameter Penilaian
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
                              Jumlah Uraian
                            </label>
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min="0"
                                max="50"
                                value={activePackage.config.jumlahUraian}
                                onChange={(e) =>
                                  handleUpdateConfig('jumlahUraian', e.target.value)
                                }
                                title="Ketik langsung jumlah soal uraian (0, 5, 10, 15, dst.)"
                                className="w-full px-2.5 py-1.5 border border-amber-400 bg-amber-50/40 rounded-lg font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-teal-600"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateConfig(
                                    'jumlahUraian',
                                    (Number(activePackage.config.jumlahUraian) || 0) + 1
                                  )
                                }
                                title="Tambah 1 soal uraian"
                                className="px-2 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold rounded-lg cursor-pointer shrink-0"
                              >
                                +1
                              </button>
                            </div>
                          </div>
                        </div>

                        {activePackage.config.jumlahUraian > 0 && (
                          <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-lg">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-semibold text-amber-800">
                                Skor Maksimal Tiap Soal Uraian ({activePackage.config.jumlahUraian}{' '}
                                Soal):
                              </span>
                            </div>
                            <div className="grid grid-cols-5 gap-2 max-h-36 overflow-y-auto pr-1">
                              {Array.from({ length: activePackage.config.jumlahUraian }).map(
                                (_, idx) => (
                                  <div key={idx}>
                                    <label className="block text-[10px] text-amber-700 mb-0.5 font-semibold">
                                      Uraian #{idx + 1}
                                    </label>
                                    <input
                                      type="number"
                                      min="1"
                                      value={activePackage.config.bobotUraian?.[idx] ?? 10}
                                      onChange={(e) => {
                                        const count = Number(activePackage.config.jumlahUraian) || 0;
                                        const nextBobot = ensureArrayLength(
                                          activePackage.config.bobotUraian,
                                          count,
                                          10
                                        );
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
                  <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        Daftar Jawaban &amp; Perolehan Nilai Peserta Didik
                      </h3>
                      <p className="text-xs text-slate-500">
                        Ketik langsung rangkaian huruf jawaban PG siswa (A–E). Panjang ideal:{' '}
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
                        type="button"
                        onClick={handleDownloadExcelTemplate}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Template Excel
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowImportExcelModal(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-teal-600" />
                        Import Excel
                      </button>
                      <button
                        type="button"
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
                                <th
                                  key={idx}
                                  className="py-3 px-2 text-center min-w-[62px] bg-amber-50/70"
                                >
                                  <div>U{idx + 1}</div>
                                  <div className="text-[9px] font-normal text-amber-800">
                                    (Max {activePackage.config.bobotUraian?.[idx] ?? 10})
                                  </div>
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
                                      max={activePackage.config.bobotUraian?.[uIdx] ?? 10}
                                      value={student.skorUraian?.[uIdx] ?? 0}
                                      onChange={(e) =>
                                        handleUpdateUraianScore(student.id, uIdx, e.target.value)
                                      }
                                      className="w-14 text-center text-xs border border-slate-300 rounded py-1 outline-none focus:border-teal-600"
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
                          Profil Indeks Kesukaran (P) &amp; Daya Beda (D) per Butir Soal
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
                            2. Daya Beda (D) &amp; Korelasi (r_pbis)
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

                <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
                  <div className="p-5 border-b border-slate-200">
                    <h3 className="text-base font-bold text-slate-900">
                      Tabel Analisis Butir Soal &amp; Sebaran Pengecoh (Distractor Analysis)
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
                      Pratinjau Dokumen Laporan Hasil Evaluasi &amp; Analisis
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
                      LAPORAN HASIL ANALISIS BUTIR SOAL &amp; DAFTAR NILAI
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
                        Rekapitulasi Hasil &amp; Ketuntasan Belajar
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
                        Statistik Nilai &amp; Kualitas Instrumen Tes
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
                    Salin Daftar Nama Siswa &amp; Identitas Sekolah dari:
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
                    Simpan &amp; Buka Analisis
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
        {/* MODAL 3: IMPORT DAFTAR SISWA DARI EXCEL (NOMOR, NAMA, L/P)           */}
        {/* ==================================================================== */}
        {showImportExcelModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-slate-900">
                  Import Data Siswa dari Excel
                </h3>
                <button
                  onClick={() => setShowImportExcelModal(false)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 mb-4 space-y-2.5">
                <p className="text-xs text-teal-950 leading-relaxed">
                  Format Template Excel (CSV) hanya terdiri dari 3 kolom:{' '}
                  <strong>Nomor</strong>, <strong>Nama Siswa</strong>, dan{' '}
                  <strong>Jenis Kelamin (L/P)</strong>.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadExcelTemplate}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-teal-900 bg-white hover:bg-teal-100 border border-teal-300 rounded-lg transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    1. Unduh Template Excel (.csv)
                  </button>

                  <input
                    ref={excelStudentInputRef}
                    type="file"
                    accept=".csv,.txt,.tsv"
                    onChange={handleImportExcelFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => excelStudentInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    2. Pilih File CSV Excel
                  </button>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-3">
                <p className="text-xs font-semibold text-slate-700 mb-1.5">
                  Atau salin (Copy) kolom dari Excel lalu tempel di bawah ini:
                </p>
                <textarea
                  rows={5}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder={`Contoh:\n1\tAhmad Husayni\tL\n2\tAulia Reyhana Zema\tP`}
                  className="w-full p-3 text-xs font-mono border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-600 outline-none mb-3"
                />
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setShowImportExcelModal(false)}
                    className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  >
                    Tutup
                  </button>
                  <button
                    onClick={handleImportPasteExcel}
                    className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                  >
                    Muat Teks yang Ditempel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* FOOTER IDENTITAS TIM IT SDN ROHAM RAYA */}
      <footer className="no-print bg-white border-t border-slate-200 py-3.5 px-4 text-center text-xs text-slate-500 mt-8">
        Sistem Analisis Butir Soal &amp; Hasil Ulangan ({APP_VERSION}) •{' '}
        <span className="font-semibold text-teal-800">Dibuat oleh Tim IT SDN Roham Raya</span>
      </footer>
    </div>
  );
}
