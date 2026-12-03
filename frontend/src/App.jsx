import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from './context/AuthContext';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import Login from './components/Login';
import HeaderCard from './components/HeaderCard';
import TransactionList from './components/TransactionList';
import TransactionModal from './components/TransactionModal';
import UserManagementModal from './components/UserManagementModal';
import ReportModal from './components/ReportModal';
import CategoryManagementModal from './components/CategoryManagementModal';
import BottomNav from './components/BottomNav';
import SupabaseSetupModal from './components/SupabaseSetupModal';
import ThemeModal from './components/ThemeModal';
import CalendarModal from './components/CalendarModal';
import { getCurrentTheme, getStoredPribadiTheme, savePribadiTheme } from './utils/theme';
import { getStoredFontSize, applyFontSize } from './utils/fontSize';
import { initCategoryRealtime, fetchRemoteCategories } from './utils/categories';
import { initKeywordsRealtime } from './utils/aiKeywords';
import { getMonthRangeLocal } from './utils/format';

export default function App() {
  const { user, profile, loading: authLoading, isOwner, isKasir, isTeknisi } = useAuth();

  const [configModalOpen, setConfigModalOpen] = useState(!isSupabaseConfigured());
  const [currentBook, setCurrentBook] = useState('PRIBADI');

  // Pengaturan ukuran font (disimpan per role)
  const [fontSize, setFontSize] = useState(() => getStoredFontSize(profile?.role));

  useEffect(() => {
    const currentSize = getStoredFontSize(profile?.role);
    setFontSize(currentSize);
    applyFontSize(currentSize, profile?.role);
  }, [profile?.role]);

  const handleChangeFontSize = (newSize) => {
    setFontSize(newSize);
    applyFontSize(newSize, profile?.role);
  };

  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [searchVisible, setSearchVisible] = useState(false);
  const [bottomNavTab, setBottomNavTab] = useState('RIWAYAT');
  const [pribadiTheme, setPribadiTheme] = useState(getStoredPribadiTheme());
  const [themeModalOpen, setThemeModalOpen] = useState(false);

  const currentTheme = getCurrentTheme(currentBook, pribadiTheme);

  const handleSelectPribadiTheme = (themeId) => {
    setPribadiTheme(themeId);
    savePribadiTheme(themeId);
  };

  const [filterType, setFilterType] = useState('ALL'); // ALL, INCOME, EXPENSE
  const [search, setSearch] = useState('');
  const initialRange = getMonthRangeLocal(now.getFullYear(), now.getMonth());
  const [startDate, setStartDate] = useState(initialRange.firstDay);
  const [endDate, setEndDate] = useState(initialRange.lastDay);

  // Mengatur startDate & endDate otomatis berdasarkan bulan yang dipilih
  const handleChangeMonth = (year, month) => {
    setSelectedYear(year);
    setSelectedMonth(month);
    const { firstDay, lastDay } = getMonthRangeLocal(year, month - 1);
    setStartDate(firstDay);
    setEndDate(lastDay);
  };

  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [realtimeConnected, setRealtimeConnected] = useState(false);

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [modalType, setModalType] = useState('INCOME');
  const [editingTx, setEditingTx] = useState(null);
  const [userMgmtOpen, setUserMgmtOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);

  // Otomatis masuk ke menu/buku kas masing-masing saat aplikasi dibuka atau login:
  // - Admin (Owner): otomatis ke Buku Kas Pribadi (PRIBADI)
  // - Teknisi: otomatis ke Buku Kas Servis (SERVIS)
  // - Kasir: otomatis ke Buku Kas WiFi (WIFI)
  useEffect(() => {
    if (profile) {
      if (isOwner) {
        setCurrentBook('PRIBADI');
      } else if (isKasir) {
        setCurrentBook('WIFI');
      } else if (isTeknisi) {
        setCurrentBook('SERVIS');
      }
    }
  }, [profile?.id, profile?.role, isOwner, isKasir, isTeknisi]);

  const fetchData = useCallback(async () => {
    if (!user || !supabase) return;
    setLoading(true);

    try {
      let query = supabase
        .from('bukukas_transactions')
        .select('*')
        .order('date', { ascending: false })
        .order('created_at', { ascending: false, nullsFirst: false });

      if (isKasir) {
        query = query.eq('book', 'WIFI');
      } else if (isTeknisi) {
        query = query.eq('book', 'SERVIS');
      } else if (isOwner) {
        if (currentBook !== 'ALL') {
          query = query.eq('book', currentBook);
        }
      }

      if (filterType !== 'ALL') {
        const typeFilter = filterType === 'INCOME' ? ['in', 'INCOME'] : ['out', 'EXPENSE'];
        query = query.in('type', typeFilter);
      }

      if (search) {
        query = query.or(`notes.ilike.%${search}%,category.ilike.%${search}%`);
      }

      if (startDate) {
        query = query.gte('date', startDate);
      }
      if (endDate) {
        query = query.lte('date', endDate);
      }

      const { data, error } = await query;
      if (error) throw error;

      setTransactions(data || []);

      // Hitung ringkasan per bulan yang dipilih + akumulasi saldo dari bulan sebelumnya
      const { data: allTx, error: sumErr } = await supabase
        .from('bukukas_transactions')
        .select('book, type, amount, date')
        .limit(10000);

      if (!sumErr && allTx) {
        const calc = {
          WIFI: { rawIncome: 0, totalIncome: 0, totalExpense: 0, prevBalance: 0, balance: 0 },
          SERVIS: { rawIncome: 0, totalIncome: 0, totalExpense: 0, prevBalance: 0, balance: 0 },
          PRIBADI: { rawIncome: 0, totalIncome: 0, totalExpense: 0, prevBalance: 0, balance: 0 }
        };

        allTx.forEach((t) => {
          const amt = parseFloat(t.amount) || 0;
          const targetBook = t.book || 'PRIBADI';
          const isInc = t.type === 'INCOME' || t.type === 'in';
          const isExp = t.type === 'EXPENSE' || t.type === 'out';
          const txDate = t.date ? t.date.slice(0, 10) : '';

          if (!calc[targetBook]) return;

          if (startDate && txDate && txDate < startDate) {
            // Transaksi bulan-bulan sebelumnya -> masuk ke Saldo Bulan Sebelumnya
            if (isInc) calc[targetBook].prevBalance += amt;
            else if (isExp) calc[targetBook].prevBalance -= amt;
          } else if ((!startDate || !txDate || txDate >= startDate) && (!endDate || !txDate || txDate <= endDate)) {
            // Transaksi di bulan yang dipilih -> masuk ke Pemasukan & Pengeluaran bulan ini
            if (isInc) calc[targetBook].rawIncome += amt;
            else if (isExp) calc[targetBook].totalExpense += amt;
          }
          // Transaksi masa depan (txDate > endDate) tidak dimasukkan ke bulan yang sedang dilihat
        });

        ['WIFI', 'SERVIS', 'PRIBADI'].forEach((b) => {
          // Sisa saldo bulan sebelumnya (jika positif) otomatis ditambahkan menjadi Pemasukan bulan ini
          const carryOver = calc[b].prevBalance > 0 ? calc[b].prevBalance : 0;
          calc[b].totalIncome = calc[b].rawIncome + carryOver;
          calc[b].balance = calc[b].prevBalance + calc[b].rawIncome - calc[b].totalExpense;
        });

        const grandPrevBalance = calc.WIFI.prevBalance + calc.SERVIS.prevBalance + calc.PRIBADI.prevBalance;
        const grandRawIncome = calc.WIFI.rawIncome + calc.SERVIS.rawIncome + calc.PRIBADI.rawIncome;
        const grandExpense = calc.WIFI.totalExpense + calc.SERVIS.totalExpense + calc.PRIBADI.totalExpense;
        const grandCarryOver = grandPrevBalance > 0 ? grandPrevBalance : 0;

        setSummary({
          books: calc,
          grandTotal: {
            totalIncome: grandRawIncome + grandCarryOver,
            totalExpense: grandExpense,
            prevBalance: grandPrevBalance,
            balance: grandPrevBalance + grandRawIncome - grandExpense
          }
        });
      }

    } catch (err) {
      console.error('Error fetching data from Supabase bukukas_transactions:', err);
    } finally {
      setLoading(false);
    }
  }, [user, profile, currentBook, filterType, search, startDate, endDate, isKasir, isTeknisi, isOwner]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!supabase || !user) return;

    const channel = supabase
      .channel('realtime:bukukas_transactions')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bukukas_transactions' },
        () => {
          fetchData();
        }
      )
      .subscribe((status) => {
        setRealtimeConnected(status === 'SUBSCRIBED');
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchData]);

  // Sinkronisasi Kategori & Kamus Kata Kunci AI Realtime Ringan (WebSocket Broadcast + Database + Smart Auto-Sync)
  useEffect(() => {
    initCategoryRealtime();
    initKeywordsRealtime();
  }, []);

  const handleAddIncome = () => {
    setEditingTx(null);
    setModalType('INCOME');
    setTxModalOpen(true);
  };

  const handleAddExpense = () => {
    setEditingTx(null);
    setModalType('EXPENSE');
    setTxModalOpen(true);
  };

  const handleEdit = (tx) => {
    setEditingTx(tx);
    setModalType(tx.type === 'in' || tx.type === 'INCOME' ? 'INCOME' : 'EXPENSE');
    setTxModalOpen(true);
  };

  const handleDelete = async (txId) => {
    if (!window.confirm('Hapus transaksi ini?')) return;
    try {
      const { error } = await supabase
        .from('bukukas_transactions')
        .delete()
        .eq('id', txId);

      if (error) throw error;
      fetchData();
    } catch (err) {
      alert('Gagal menghapus: ' + err.message);
    }
  };

  if (!isSupabaseConfigured()) {
    return (
      <SupabaseSetupModal 
        isOpen={true} 
        onClose={() => {}} 
      />
    );
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">
        <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <Login onOpenConfig={() => setConfigModalOpen(true)} />;
  }

  return (
    <div className={`min-h-screen ${currentTheme?.isDark ? 'bg-black' : 'bg-slate-100'} flex justify-center`}>
      <div className={`w-full max-w-md ${currentTheme?.isDark ? 'bg-[#121212]' : 'bg-white'} min-h-screen shadow-2xl relative flex flex-col`}>
        <HeaderCard
          currentBook={currentBook}
          setCurrentBook={setCurrentBook}
          currentTheme={currentTheme}
          fontSize={fontSize}
          onChangeFontSize={handleChangeFontSize}
          summary={summary}
          realtimeConnected={realtimeConnected}
          selectedYear={selectedYear}
          selectedMonth={selectedMonth}
          onChangeMonth={handleChangeMonth}
          searchVisible={searchVisible}
          setSearchVisible={setSearchVisible}
          onOpenReport={() => setReportOpen(true)}
          onOpenUserMgmt={() => setUserMgmtOpen(true)}
          onOpenConfig={() => setConfigModalOpen(true)}
          onOpenCategories={() => setCategoryModalOpen(true)}
          onOpenThemeModal={() => setThemeModalOpen(true)}
          onOpenCalendar={() => setCalendarOpen(true)}
        />

        <TransactionList
          transactions={transactions}
          loading={loading}
          onEdit={handleEdit}
          onDelete={handleDelete}
          search={search}
          setSearch={setSearch}
          searchVisible={searchVisible}
          currentTheme={currentTheme}
        />

        <BottomNav
          activeTab={bottomNavTab}
          setActiveTab={setBottomNavTab}
          currentBook={currentBook}
          currentTheme={currentTheme}
          onAddNew={() => {
            setEditingTx(null);
            setModalType(currentBook === 'PRIBADI' ? 'EXPENSE' : 'INCOME');
            setTxModalOpen(true);
          }}
          onOpenReport={() => setReportOpen(true)}
          onOpenCategoryReport={() => setReportOpen(true)}
          onOpenSettings={() => {
            if (isOwner) {
              setCategoryModalOpen(true);
            } else {
              alert('Hanya Superadmin / Owner yang memiliki izin untuk mengelola kategori.');
            }
          }}
        />

        <TransactionModal
          isOpen={txModalOpen}
          onClose={() => setTxModalOpen(false)}
          initialType={modalType}
          currentBook={currentBook}
          editingTx={editingTx}
          onSuccess={fetchData}
          currentTheme={currentTheme}
        />

        <UserManagementModal
          isOpen={userMgmtOpen}
          onClose={() => setUserMgmtOpen(false)}
        />

        <ReportModal
          isOpen={reportOpen}
          onClose={() => setReportOpen(false)}
          transactions={transactions}
          currentBook={currentBook}
          summary={summary}
        />

        <CategoryManagementModal
          isOpen={categoryModalOpen}
          onClose={() => setCategoryModalOpen(false)}
        />

        <ThemeModal
          isOpen={themeModalOpen}
          onClose={() => setThemeModalOpen(false)}
          selectedTheme={pribadiTheme}
          onSelectTheme={handleSelectPribadiTheme}
        />

        <CalendarModal
          isOpen={calendarOpen}
          onClose={() => setCalendarOpen(false)}
          currentBook={currentBook}
          currentTheme={currentTheme}
          selectedYear={selectedYear}
          selectedMonth={selectedMonth}
          onChangeMonth={handleChangeMonth}
          transactions={transactions}
          onAddNew={() => {
            setEditingTx(null);
            setModalType('EXPENSE');
            setTxModalOpen(true);
          }}
          onEditTransaction={(tx) => {
            setEditingTx(tx);
            setModalType(tx.type === 'in' || tx.type === 'INCOME' ? 'INCOME' : 'EXPENSE');
            setTxModalOpen(true);
          }}
        />

        <SupabaseSetupModal
          isOpen={configModalOpen}
          onClose={() => setConfigModalOpen(false)}
        />
      </div>
    </div>
  );
}
