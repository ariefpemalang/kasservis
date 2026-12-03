export const formatRupiah = (amount) => {
  if (amount === undefined || amount === null || isNaN(amount)) return 'Rp 0';
  return 'Rp ' + Number(amount).toLocaleString('id-ID');
};

export const formatLocalYMD = (dateObj) => {
  const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const getLocalTodayString = () => formatLocalYMD(new Date());

export const getLocalTimeString = (dateObj = new Date()) => {
  const d = dateObj instanceof Date ? dateObj : new Date(dateObj);
  if (isNaN(d.getTime())) {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export const buildCreatedAtISO = (dateStr, timeStr, second = 0) => {
  const [y, m, d] = (dateStr || getLocalTodayString()).split('-').map(Number);
  const [hh, mm] = (timeStr || '00:00').split(':').map(Number);
  const localDateObj = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, second || 0);
  return localDateObj.toISOString();
};

export const getMonthRangeLocal = (year, monthIndex) => {
  const firstDay = formatLocalYMD(new Date(year, monthIndex, 1));
  const lastDay = formatLocalYMD(new Date(year, monthIndex + 1, 0));
  return { firstDay, lastDay };
};

export const formatDate = (dateString) => {
  if (!dateString) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    const [y, m, d] = dateString.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }
  const d = new Date(dateString);
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
};

export const formatDateTime = (dateString) => {
  if (!dateString) return '';
  const d = new Date(dateString);
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};
