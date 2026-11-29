import { supabase, supabaseUnauth } from '../supabaseClient';

// Datasheet / Kamus Bawaan: Pemetaan Kata Kunci Otomatis ke Kategori
export const DEFAULT_AI_KEYWORDS = {
  // BUKU WIFI
  'Iuran Bulanan WiFi': ['wifi', 'wi-fi', 'iuran wifi', 'bulanan wifi', 'tagihan wifi', 'bayar wifi', 'internet wifi', 'internet'],
  'Voucheran Hotspot': ['voucher', 'voucheran', 'hotspot', 'kupon wifi', 'kolektif voucher'],
  'Biaya Pasang Baru': ['pasang baru', 'psb', 'biaya pasang', 'tarik kabel baru', 'pasang wifi'],
  'Penjualan Alat / Router': ['jual alat', 'jual router', 'jual modem', 'beli router'],
  'Pemasukan Lain WiFi': ['pemasukan wifi', 'bonus wifi', 'komisi wifi'],
  'Beli Bandwidth / Upstream': ['bandwidth', 'upstream', 'indihome', 'biznet', 'iconnet', 'astinet'],
  'Kabel FO & Konektor': ['kabel fo', 'kabel', 'konektor', 'patchcord', 'ont', 'modem', 'router ont', 'tang crimping', 'roset'],
  'Operasional Lapangan': ['operasional lapangan', 'tiang', 'sewa tiang', 'bensin lapangan'],
  'Listrik / Sewa Tiang': ['sewa tiang', 'listrik tiang', 'pln tiang'],

  // BUKU SERVIS
  'Ongkos Servis Laptop / PC': ['servis laptop', 'service laptop', 'benerin laptop', 'servis pc', 'service pc', 'ongkos pc', 'install windows'],
  'Ongkos Servis HP': ['servis hp', 'service hp', 'benerin hp', 'ganti lcd hp', 'servis handphone', 'lcd hp', 'baterai hp'],
  'Jual Sparepart / Aksesoris': ['jual sparepart', 'jual aksesoris', 'charger laptop', 'casing', 'kabel data'],
  'Instalasi Windows / Software': ['install windows', 'instal windows', 'install ulang', 'software', 'aktivasi'],
  'Beli Sparepart (LCD, Baterai, dll)': ['beli sparepart', 'lcd', 'baterai', 'sparepart', 'touchscreen', 'keyboard laptop', 'ic power'],
  'Alat Servis (Solder, Pasta, Timah)': ['solder', 'timah', 'pasta', 'flux', 'blower', 'alat servis', 'obeng'],
  'Ongkos Kirim Sparepart': ['ongkir', 'ongkos kirim', 'jnt', 'jne', 'sicepat'],

  // BUKU KAS PRIBADI
  'makan & minum': ['makan', 'minum', 'warung', 'bakso', 'soto', 'nasi', 'ayam', 'mie', 'dtop', 'sarapan', 'jajan', 'kopi', 'teh', 'es', 'snack', 'resto', 'madura', 'geprek', 'lawuh'],
  'Makanan': ['makan', 'warung', 'bakso', 'soto', 'nasi', 'ayam', 'mie', 'dtop', 'sarapan', 'jajan', 'snack', 'resto', 'madura', 'geprek', 'lawuh', 'pecel', 'padang'],
  'Minuman': ['minum', 'kopi', 'teh', 'es', 'jus', 'boba', 'bearbrand', 'susu', 'air', 'aqua', 'leminerale', 'kopitiam'],
  'Transportasi': ['bensin', 'bbm', 'pertalite', 'pertamax', 'solar', 'parkir', 'ojek', 'grab', 'gojek', 'tol', 'bus', 'angkot', 'tambal ban'],
  'Belanja': ['belanja', 'supermarket', 'indomaret', 'alfamart', 'pasar', 'sabun', 'shampo', 'odol', 'minyak goreng', 'beras'],
  'tagihan': ['listrik', 'pln', 'token', 'pdam', 'air pam', 'pulsa', 'kuota', 'paket data', 'bpjs', 'angsuran'],
  'pajak': ['pajak', 'pbb', 'stnk', 'pajak motor', 'pajak mobil'],
  'Gaji': ['gaji', 'gajian', 'salary', 'upah', 'insentif', 'honor', 'uang gaji'],
  'Uang Masuk': ['uang masuk', 'transfer masuk', 'transferan', 'dapat uang', 'terima uang', 'rejeki', 'dikasih'],
  'Investasi': ['investasi', 'dividen', 'profit', 'bunga', 'reksadana', 'crypto', 'saham'],
  'Pendapatan Lain': ['pendapatan lain', 'omset', 'laba', 'untung', 'bonus'],
  'Anak-anak': ['adek', 'anak', 'susu adek', 'susu anak', 'pampers', 'mainan', 'bocil', 'anak-anak'],
  'Kesehatan': ['obat', 'dokter', 'klinik', 'apotek', 'puskesmas', 'vitamin', 'paracetamol', 'panadol', 'sakit'],
  'Pendidikan': ['sekolah', 'spp', 'buku', 'kursus', 'les', 'ujian', 'daftar ulang'],
  'Pakaian': ['baju', 'celana', 'pakaian', 'sepatu', 'sandal', 'jaket', 'kaos'],
  'Sosial': ['infaq', 'sedekah', 'zakat', 'sumbangan', 'kondangan', 'amplop'],
  'Peliharaan': ['kucing', 'anjing', 'pakan kucing', 'whiskas', 'pasir kucing', 'dokter hewan'],
  'Perbaikan': ['servis motor', 'ganti oli', 'bengkel', 'perbaikan rumah', 'renovasi', 'genteng', 'tukang'],
  'nabung': ['nabung', 'simpan', 'tabungan', 'celengan'],
  'qrin': ['qris', 'qrin', 'scan']
};

const KEYWORDS_STORAGE_KEY = 'bukukas_custom_ai_keywords';
const KEYWORDS_SETTING_ID = 'bukukas_ai_keywords';

const listeners = new Set();

export const subscribeToKeywords = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const notifyKeywordListeners = (keywords) => {
  listeners.forEach((listener) => {
    try {
      listener(keywords);
    } catch (err) {
      console.error('Error notifying keyword listener:', err);
    }
  });
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('bukukas:keywords_changed', { detail: keywords }));
  }
};

export const getStoredKeywords = () => {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(KEYWORDS_STORAGE_KEY) : null;
    if (!raw) return { ...DEFAULT_AI_KEYWORDS };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_AI_KEYWORDS, ...parsed };
  } catch {
    return { ...DEFAULT_AI_KEYWORDS };
  }
};

let syncChannel = null;

const getSyncChannel = () => {
  if (!supabase) return null;
  if (!syncChannel) {
    syncChannel = supabase.channel('bukukas_categories_sync');
    syncChannel
      .on('broadcast', { event: 'keywords_changed' }, (payload) => {
        if (payload?.payload) {
          const newKws = payload.payload;
          if (typeof window !== 'undefined') {
            localStorage.setItem(KEYWORDS_STORAGE_KEY, JSON.stringify(newKws));
          }
          notifyKeywordListeners(newKws);
        }
      })
      .subscribe();
  }
  return syncChannel;
};

export const saveKeywords = async (keywordsMap) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(KEYWORDS_STORAGE_KEY, JSON.stringify(keywordsMap));
  }
  notifyKeywordListeners(keywordsMap);

  // Broadcast WebSocket instan antar HP dan PC
  try {
    const ch = getSyncChannel();
    if (ch) {
      ch.send({
        type: 'broadcast',
        event: 'keywords_changed',
        payload: keywordsMap
      });
    }
  } catch (e) {
    console.warn('Broadcast keywords error:', e);
  }

  // Simpan permanen ke Supabase
  const client = supabaseUnauth || supabase;
  if (client) {
    try {
      await client.from('settings').upsert({
        id: KEYWORDS_SETTING_ID,
        data: keywordsMap,
        updated_at: new Date().toISOString()
      });
    } catch (err) {
      console.error('Gagal simpan keywords ke Supabase:', err);
    }
  }
};

export const fetchRemoteKeywords = async () => {
  const client = supabaseUnauth || supabase;
  if (!client) return getStoredKeywords();

  try {
    const { data, error } = await client
      .from('settings')
      .select('data')
      .eq('id', KEYWORDS_SETTING_ID)
      .single();

    if (!error && data?.data) {
      const merged = { ...DEFAULT_AI_KEYWORDS, ...data.data };
      if (typeof window !== 'undefined') {
        localStorage.setItem(KEYWORDS_STORAGE_KEY, JSON.stringify(merged));
      }
      notifyKeywordListeners(merged);
      return merged;
    }
  } catch (err) {
    console.warn('Gagal ambil keywords remote:', err);
  }
  return getStoredKeywords();
};

// Tambah kata kunci ke kategori tertentu
export const addKeywordToCategory = async (categoryName, keyword) => {
  const kws = getStoredKeywords();
  const kwClean = keyword.toLowerCase().trim();
  if (!kwClean) return kws;

  const currentList = kws[categoryName] || [];
  if (!currentList.map(k => k.toLowerCase()).includes(kwClean)) {
    kws[categoryName] = [...currentList, kwClean];
    await saveKeywords(kws);
  }
  return kws;
};

// Hapus kata kunci dari kategori tertentu
export const removeKeywordFromCategory = async (categoryName, keyword) => {
  const kws = getStoredKeywords();
  const kwClean = keyword.toLowerCase().trim();
  if (kws[categoryName]) {
    kws[categoryName] = kws[categoryName].filter(k => k.toLowerCase() !== kwClean);
    await saveKeywords(kws);
  }
  return kws;
};

// Atur seluruh kata kunci untuk kategori tertentu (misal dari input koma: "dtop, warteg, bakso")
export const setKeywordsForCategory = async (categoryName, keywordsArray) => {
  const kws = getStoredKeywords();
  const cleanList = Array.from(new Set(
    keywordsArray
      .map(k => k.toLowerCase().trim())
      .filter(Boolean)
  ));
  kws[categoryName] = cleanList;
  await saveKeywords(kws);
  return kws;
};

// Reset kata kunci ke bawaan
export const resetKeywordsToDefault = async () => {
  await saveKeywords(DEFAULT_AI_KEYWORDS);
  return DEFAULT_AI_KEYWORDS;
};

// Inisialisasi realtime saat aplikasi dibuka
export const initKeywordsRealtime = () => {
  getSyncChannel();
  fetchRemoteKeywords();
};
