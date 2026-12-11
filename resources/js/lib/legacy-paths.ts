// Notifications stored before the ground-zero rename still carry the old addresses (/home, /letters/12, ...). The server answers
// them with a 301, so the page that opens has the new path: compare and remember the new one so "read after it opens" still holds.
const moved: Record<string, string> = {
  '/login': '/masuk', '/home': '/beranda', '/services': '/layanan', '/notification-center': '/kotak-masuk', '/settings': '/pengaturan',
  '/adm/dashboard': '/dasbor', '/letters': '/surat', '/letters/create': '/surat/baru', '/assets': '/aset', '/stocktakes': '/aset/stock-opname',
  '/admin/users': '/kelola/akun', '/admin/vehicles': '/kelola/kendaraan', '/admin/gate': '/kelola/pos', '/admin/data-readiness': '/kelola/kesiapan-data',
  '/admin/email-deliveries': '/kelola/email',
};

/** The current path (with its query string) of an address that may be an old one. */
export function currentHref(href: string): string {
  const url = new URL(href, location.origin);
  const record = url.pathname.match(/^\/(letters|stocktakes)\/(\d+)$/);
  const path = record ? (record[1] === 'letters' ? '/surat/' : '/aset/stock-opname/') + record[2] : moved[url.pathname] ?? url.pathname;
  return path + url.search + url.hash;
}
