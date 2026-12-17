// formatDate.js
// Task (JS #5): format a date, e.g. "2025-07-20" -> "20 July 2025".

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];

function formatDate(iso) {
  // "2025-07-20" -> ["2025", "07", "20"] -> [2025, 7, 20]
  const [year, month, day] = iso.split('-').map(Number);
  // month numbers start at 1, array positions start at 0, so subtract 1
  return `${day} ${MONTHS[month - 1]} ${year}`;
  // new Date(iso) is avoided on purpose: it can shift the day by time zone
}

console.log(formatDate('2025-07-20')); // 20 July 2025
console.log(formatDate('2026-12-01')); // 1 December 2026