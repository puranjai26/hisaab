function pad(number) {
  return String(number).padStart(2, '0');
}

// Today's date as "YYYY-MM-DD" in the user's own time zone.
// Not toISOString(): in India that gives yesterday's date before 5:30 am.
export function todayLocal() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

// Saved dates are midnight UTC, so we show them in UTC too: "10 Dec 2026".
const dateFormat = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatDate(value) {
  return dateFormat.format(new Date(value));
}
