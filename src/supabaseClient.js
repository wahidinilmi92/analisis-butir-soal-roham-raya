import { createClient } from '@supabase/supabase-js';

// ============================================================================
// KONFIGURASI KLIEN SUPABASE (SDN ROHAM RAYA)
// ============================================================================
// URL dasar proyek Supabase (TANPA akhiran /rest/v1/)
const FALLBACK_SUPABASE_URL = 'https://jletswqeqchdpqhivmvs.supabase.co';
const FALLBACK_SUPABASE_ANON_KEY = 'sb_publishable_n3BEGcLKITzmP-XejZ06jg_KjlPd9sY';

const rawUrl = import.meta.env.VITE_SUPABASE_URL || FALLBACK_SUPABASE_URL;
// Pastikan tidak ada akhiran /rest/v1/ atau garis miring berlebih di akhir URL
const supabaseUrl = rawUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || FALLBACK_SUPABASE_ANON_KEY;

export const isSupabaseConfigured =
  Boolean(supabaseUrl) &&
  Boolean(supabaseAnonKey) &&
  supabaseUrl.startsWith('https://');

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});