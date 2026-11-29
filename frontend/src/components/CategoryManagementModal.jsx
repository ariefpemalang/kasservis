import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  getStoredCategories, 
  addCategory, 
  deleteCategory, 
  resetCategoriesToDefault,
  fetchRemoteCategories,
  subscribeToCategories 
} from '../utils/categories';
import {
  getStoredKeywords,
  addKeywordToCategory,
  removeKeywordFromCategory,
  setKeywordsForCategory,
  resetKeywordsToDefault,
  subscribeToKeywords,
  fetchRemoteKeywords
} from '../utils/aiKeywords';
import { 
  X, 
  Plus, 
  Trash2, 
  Tag, 
  ArrowDownLeft, 
  ArrowUpRight, 
  Wifi, 
  Wrench, 
  User,
  Sparkles,
  HelpCircle,
  Check,
  RotateCcw
} from 'lucide-react';

export default function CategoryManagementModal({ isOpen, onClose, onCategoriesChanged }) {
  const { isOwner } = useAuth();
  const [activeTab, setActiveTab] = useState('CATEGORIES'); // 'CATEGORIES' | 'AI_KEYWORDS'
  
  // Data Kategori
  const [categories, setCategories] = useState(getStoredCategories());
  const [selectedBook, setSelectedBook] = useState('PRIBADI');
  const [selectedType, setSelectedType] = useState('EXPENSE');
  const [newCatName, setNewCatName] = useState('');
  
  // Data Kamus Kata Kunci AI
  const [keywords, setKeywords] = useState(getStoredKeywords());
  const [selectedCatForKeywords, setSelectedCatForKeywords] = useState('');
  const [singleKwInput, setSingleKwInput] = useState('');
  const [bulkKwInput, setBulkKwInput] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCategories(getStoredCategories());
      setKeywords(getStoredKeywords());
      
      fetchRemoteCategories().then((cats) => {
        if (cats) setCategories({ ...cats });
      });
      fetchRemoteKeywords().then((kws) => {
        if (kws) setKeywords({ ...kws });
      });
    }

    const unsubCats = subscribeToCategories((newCats) => {
      setCategories({ ...newCats });
    });
    const unsubKws = subscribeToKeywords((newKws) => {
      setKeywords({ ...newKws });
    });

    return () => {
      unsubCats();
      unsubKws();
    };
  }, [isOpen]);

  // Set default selected category for keywords
  useEffect(() => {
    const list = categories[selectedBook]?.[selectedType] || [];
    if (list.length > 0 && (!selectedCatForKeywords || !list.includes(selectedCatForKeywords))) {
      setSelectedCatForKeywords(list[0]);
    }
  }, [selectedBook, selectedType, categories, selectedCatForKeywords]);

  if (!isOpen || !isOwner) return null;

  // 1. Logika Kategori
  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    setSaving(true);
    try {
      const updated = await addCategory(selectedBook, selectedType, newCatName.trim());
      setCategories({ ...updated });
      setNewCatName('');
      if (onCategoriesChanged) onCategoriesChanged();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Hapus kategori "${cat}"?`)) return;
    setSaving(true);
    try {
      const updated = await deleteCategory(selectedBook, selectedType, cat);
      setCategories({ ...updated });
      if (onCategoriesChanged) onCategoriesChanged();
    } finally {
      setSaving(false);
    }
  };

  const handleResetCategories = async () => {
    if (!window.confirm('Kembalikan semua kategori ke pengaturan bawaan?')) return;
    setSaving(true);
    try {
      const def = await resetCategoriesToDefault();
      setCategories({ ...def });
      if (onCategoriesChanged) onCategoriesChanged();
    } finally {
      setSaving(false);
    }
  };

  // 2. Logika Kata Kunci AI (Datasheet)
  const handleAddSingleKeyword = async (e) => {
    e.preventDefault();
    if (!selectedCatForKeywords || !singleKwInput.trim()) return;

    setSaving(true);
    try {
      const updated = await addKeywordToCategory(selectedCatForKeywords, singleKwInput.trim());
      setKeywords({ ...updated });
      setSingleKwInput('');
      flashSuccess('Kata kunci berhasil ditambahkan!');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveKeyword = async (cat, kw) => {
    setSaving(true);
    try {
      const updated = await removeKeywordFromCategory(cat, kw);
      setKeywords({ ...updated });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveBulkKeywords = async (e) => {
    e.preventDefault();
    if (!selectedCatForKeywords || !bulkKwInput.trim()) return;

    const rawList = bulkKwInput.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);
    if (rawList.length === 0) return;

    setSaving(true);
    try {
      const current = keywords[selectedCatForKeywords] || [];
      const combined = Array.from(new Set([...current, ...rawList]));
      const updated = await setKeywordsForCategory(selectedCatForKeywords, combined);
      setKeywords({ ...updated });
      setBulkKwInput('');
      flashSuccess(`${rawList.length} kata kunci berhasil ditambahkan!`);
    } finally {
      setSaving(false);
    }
  };

  const handleResetKeywords = async () => {
    if (!window.confirm('Kembalikan semua kata kunci AI ke kamus bawaan?')) return;
    setSaving(true);
    try {
      const def = await resetKeywordsToDefault();
      setKeywords({ ...def });
      flashSuccess('Kamus kata kunci AI dikembalikan ke bawaan!');
    } finally {
      setSaving(false);
    }
  };

  const flashSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 2500);
  };

  const currentCategoryList = categories[selectedBook]?.[selectedType] || [];
  const activeCatKeywords = selectedCatForKeywords ? (keywords[selectedCatForKeywords] || []) : [];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in">
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] border border-slate-200">
        
        {/* Header Modal */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-emerald-500/20 text-emerald-400 rounded-lg">
              {activeTab === 'CATEGORIES' ? <Tag className="w-5 h-5" /> : <Sparkles className="w-5 h-5 text-amber-400" />}
            </div>
            <div>
              <h3 className="font-bold text-sm">
                {activeTab === 'CATEGORIES' ? 'Kelola Kategori Transaksi' : 'Kamus Kata Kunci AI (Datasheet)'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {activeTab === 'CATEGORIES' ? 'Atur nama-nama kategori buku kas' : 'Atur kata otomatis pemicu kategori'}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 hover:bg-white/20 text-slate-400 hover:text-white rounded-full transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigasi Utama */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-3 pt-2 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('CATEGORIES')}
            className={`py-2 px-3.5 text-xs font-bold rounded-t-xl transition flex items-center gap-1.5 border-t border-x ${
              activeTab === 'CATEGORIES' 
                ? 'bg-white text-slate-900 border-slate-200 shadow-xs' 
                : 'text-slate-500 border-transparent hover:text-slate-800'
            }`}
          >
            <Tag className="w-4 h-4 text-emerald-600" />
            <span>Kategori Transaksi</span>
          </button>
          
          <button
            type="button"
            onClick={() => setActiveTab('AI_KEYWORDS')}
            className={`py-2 px-3.5 text-xs font-bold rounded-t-xl transition flex items-center gap-1.5 border-t border-x ${
              activeTab === 'AI_KEYWORDS' 
                ? 'bg-white text-slate-900 border-slate-200 shadow-xs' 
                : 'text-slate-500 border-transparent hover:text-slate-800'
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Kamus Kata Kunci AI</span>
            <span className="px-1.5 py-0.2 bg-amber-100 text-amber-700 text-[10px] rounded-full font-extrabold">
              AI
            </span>
          </button>
        </div>

        {/* Notifikasi Sukses Cepat */}
        {successMsg && (
          <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-2 text-xs text-emerald-800 font-medium flex items-center gap-1.5 animate-in slide-in-from-top-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* PILIH BUKU KAS & TIPE (SAMA UNTUK KEDUA TAB) */}
        <div className="p-3 bg-slate-50 border-b border-slate-200 space-y-2">
          {/* Pilih Buku Kas */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setSelectedBook('WIFI')}
              className={`py-1.5 px-2 text-xs font-semibold rounded-xl border flex items-center justify-center gap-1.5 transition ${
                selectedBook === 'WIFI' ? 'border-blue-500 bg-white text-blue-700 shadow-xs font-bold' : 'border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Wifi className="w-3.5 h-3.5 text-blue-600" />
              WiFi
            </button>
            <button
              type="button"
              onClick={() => setSelectedBook('SERVIS')}
              className={`py-1.5 px-2 text-xs font-semibold rounded-xl border flex items-center justify-center gap-1.5 transition ${
                selectedBook === 'SERVIS' ? 'border-amber-500 bg-white text-amber-700 shadow-xs font-bold' : 'border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Wrench className="w-3.5 h-3.5 text-amber-600" />
              Servis
            </button>
            <button
              type="button"
              onClick={() => setSelectedBook('PRIBADI')}
              className={`py-1.5 px-2 text-xs font-semibold rounded-xl border flex items-center justify-center gap-1.5 transition ${
                selectedBook === 'PRIBADI' ? 'border-purple-500 bg-white text-purple-700 shadow-xs font-bold' : 'border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <User className="w-3.5 h-3.5 text-purple-600" />
              Pribadi
            </button>
          </div>

          {/* Toggle Pemasukan (Hijau) / Pengeluaran (Merah) */}
          <div className="grid grid-cols-2 gap-2 bg-slate-200/70 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setSelectedType('INCOME')}
              className={`py-1.5 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 ${
                selectedType === 'INCOME' ? 'bg-emerald-600 text-white shadow' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              Pemasukan (Hijau)
            </button>
            <button
              type="button"
              onClick={() => setSelectedType('EXPENSE')}
              className={`py-1.5 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 ${
                selectedType === 'EXPENSE' ? 'bg-rose-600 text-white shadow' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              Pengeluaran (Merah)
            </button>
          </div>
        </div>

        {/* ISI KONTEN TAB 1: KELOLA KATEGORI */}
        {activeTab === 'CATEGORIES' && (
          <div className="p-4 overflow-y-auto space-y-4 flex-1">
            
            {/* Form Tambah Kategori Baru */}
            <form onSubmit={handleAddCategory} className="flex gap-2">
              <input
                type="text"
                placeholder={`Tambah kategori ${selectedType === 'INCOME' ? 'pemasukan' : 'pengeluaran'}...`}
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
              <button
                type="submit"
                disabled={saving || !newCatName.trim()}
                className={`py-2 px-4 rounded-xl text-white font-bold text-xs flex items-center gap-1 shadow transition disabled:opacity-50 ${
                  selectedType === 'INCOME' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                <Plus className="w-4 h-4" />
                <span>Tambah</span>
              </button>
            </form>

            {/* Daftar Kategori Saat Ini */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Daftar Kategori {selectedBook} ({currentCategoryList.length})
                </span>
                <button
                  type="button"
                  onClick={handleResetCategories}
                  disabled={saving}
                  className="text-[10px] text-slate-400 hover:text-slate-600 underline flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Kategori Bawaan
                </button>
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-xs">
                {currentCategoryList.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400">
                    Belum ada kategori. Tambahkan di atas.
                  </div>
                ) : (
                  currentCategoryList.map((cat, idx) => {
                    const kwCount = (keywords[cat] || []).length;
                    return (
                      <div key={idx} className="p-2.5 flex items-center justify-between bg-white text-xs hover:bg-slate-50 transition">
                        <div className="flex items-center gap-2">
                          <span 
                            className={`w-2.5 h-2.5 rounded-full ${selectedType === 'INCOME' ? 'bg-emerald-500' : 'bg-rose-500'}`}
                          />
                          <span className="font-semibold text-slate-800">{cat}</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {/* Tombol Cepat Atur Kata Kunci AI */}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCatForKeywords(cat);
                              setActiveTab('AI_KEYWORDS');
                            }}
                            className={`px-2 py-1 rounded-lg text-[11px] font-semibold border flex items-center gap-1 transition ${
                              kwCount > 0 
                                ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100' 
                                : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                            }`}
                            title={`Atur kata kunci AI untuk ${cat}`}
                          >
                            <Sparkles className="w-3 h-3 text-amber-500" />
                            <span>{kwCount > 0 ? `${kwCount} Kata AI` : '+ Kata AI'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat)}
                            disabled={saving}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            title="Hapus Kategori"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

          </div>
        )}

        {/* ISI KONTEN TAB 2: KAMUS KATA KUNCI AI (DATASHEET) */}
        {activeTab === 'AI_KEYWORDS' && (
          <div className="p-4 overflow-y-auto space-y-4 flex-1">
            
            {/* Info Panduan Singkat */}
            <div className="p-2.5 bg-amber-50/80 border border-amber-200/80 rounded-2xl flex items-start gap-2 text-xs text-amber-900">
              <HelpCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed text-[11px]">
                Ketikkan kata-kata pemicu (contoh: <b>dtop</b>, <b>warteg</b>, <b>geprek</b>) agar saat Anda mengetik di Bilah AI, kategori otomatis mengarah ke sini.
              </p>
            </div>

            {/* Pilih Kategori yang Ingin Diedit Kata Kuncinya */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                Kategori yang Diatur:
              </label>
              <select
                value={selectedCatForKeywords}
                onChange={(e) => setSelectedCatForKeywords(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {currentCategoryList.map((cat, i) => (
                  <option key={i} value={cat}>
                    {cat} ({(keywords[cat] || []).length} kata pemicu)
                  </option>
                ))}
              </select>
            </div>

            {/* Input Tambah 1 Kata Kunci Cepat */}
            <form onSubmit={handleAddSingleKeyword} className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-500">
                Tambah 1 Kata Pemicu:
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Contoh: dtop, sate, geprek..."
                  value={singleKwInput}
                  onChange={(e) => setSingleKwInput(e.target.value)}
                  className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <button
                  type="submit"
                  disabled={saving || !singleKwInput.trim()}
                  className="py-2 px-3.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl flex items-center gap-1 shadow-sm transition disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[3]" />
                  <span>Tambah</span>
                </button>
              </div>
            </form>

            {/* Input Tambah Banyak Sekaligus (Pisahkan Koma) */}
            <form onSubmit={handleSaveBulkKeywords} className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-500">
                Atau Tambah Sekaligus Banyak (Pisahkan dengan koma):
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Contoh: dtop, warteg, bakso, geprek, pecel"
                  value={bulkKwInput}
                  onChange={(e) => setBulkKwInput(e.target.value)}
                  className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <button
                  type="submit"
                  disabled={saving || !bulkKwInput.trim()}
                  className="py-2 px-3 bg-slate-800 hover:bg-black text-white font-bold text-xs rounded-xl flex items-center gap-1 transition disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Simpan Semua</span>
                </button>
              </div>
            </form>

            {/* Daftar Kata Kunci Aktif untuk Kategori Terpilih */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-700">
                  Kata Kunci Aktif untuk "{selectedCatForKeywords}" ({activeCatKeywords.length}):
                </span>
                <button
                  type="button"
                  onClick={handleResetKeywords}
                  disabled={saving}
                  className="text-[10px] text-slate-400 hover:text-slate-600 underline flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Kamus Bawaan
                </button>
              </div>

              {activeCatKeywords.length === 0 ? (
                <div className="p-3 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400">
                  Belum ada kata kunci khusus untuk kategori ini. Tambahkan di atas (misal: <b>dtop</b>).
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5 p-3 bg-slate-50 border border-slate-200 rounded-2xl max-h-40 overflow-y-auto">
                  {activeCatKeywords.map((kw, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-amber-200 text-slate-800 text-xs font-medium rounded-full shadow-2xs group"
                    >
                      <Sparkles className="w-2.5 h-2.5 text-amber-500" />
                      <span>{kw}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveKeyword(selectedCatForKeywords, kw)}
                        disabled={saving}
                        className="text-slate-400 hover:text-rose-600 p-0.5 rounded-full transition"
                        title={`Hapus kata kunci "${kw}"`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Datasheet Ringkasan Kategori Lainnya */}
            <div className="pt-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                Kategori Lainnya (Klik untuk pilih):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {currentCategoryList.map((cat, idx) => {
                  const isSelected = cat === selectedCatForKeywords;
                  const count = (keywords[cat] || []).length;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedCatForKeywords(cat)}
                      className={`px-2.5 py-1 text-xs rounded-xl font-medium border transition ${
                        isSelected 
                          ? 'bg-amber-500 text-white border-amber-500 shadow-xs' 
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {cat} <span className="text-[10px] opacity-75">({count})</span>
                    </button>
                  );
                })}
              </div>
            </div>

          </div>
        )}

        {/* Footer Modal */}
        <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <span className="text-[11px] text-slate-500">
            Perubahan otomatis tersinkron ke HP & PC
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-900 hover:bg-black text-white text-xs font-bold rounded-xl transition shadow"
          >
            Selesai
          </button>
        </div>

      </div>
    </div>
  );
}
