export const formatIDR = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n || 0);

export const formatNumber = (n: number) =>
  new Intl.NumberFormat("id-ID").format(n || 0);

export const formatDate = (d: string | Date) =>
  new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(d));

export const formatDateTime = (d: string | Date) =>
  new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(d));

export const dayName = (d: string | Date) =>
  new Intl.DateTimeFormat("id-ID", { weekday: "long" }).format(new Date(d));
