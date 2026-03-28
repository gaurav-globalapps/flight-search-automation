/**
 * Date utility functions for generating test data with dynamic dates.
 */

export function getDateFromToday(daysOffset: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  return date;
}

export function formatDate(date: Date, format: "YYYY-MM-DD" | "D MMM" | "ddd D MMM YYYY"): string {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const d = date.getDate();
  const m = date.getMonth();
  const y = date.getFullYear();

  switch (format) {
    case "YYYY-MM-DD":
      return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    case "D MMM":
      return `${d} ${months[m]}`;
    case "ddd D MMM YYYY":
      return `${days[date.getDay()]} ${d} ${months[m]} ${y}`;
    default:
      return date.toISOString().split("T")[0];
  }
}

export function getMonthYear(date: Date): string {
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  return `${months[date.getMonth()]} ${date.getFullYear()}`;
}

export function getDayOfMonth(date: Date): number {
  return date.getDate();
}
