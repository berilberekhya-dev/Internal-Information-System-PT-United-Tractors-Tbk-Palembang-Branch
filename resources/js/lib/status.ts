import {getLocale, t} from './i18n';
import {wibTime} from './format';
import type {Status} from '../components/portal/StatusChip';
import type {WorkItemType} from '../components/portal/WorkItemRow';

// The one place where a stage code from the server becomes a sentence (spec 02 section 5). The server sends the code, its
// numbers and who holds the item; it never sends prose, so the voice (kamu) and the English option live here only.
export type Tahap = {code: string; urutan: number | null; total: number | null; peran: string | null};
export type Holder = {name: string | null; self: boolean};
export type Clock = {kind: 'st'; daysToDeparture: number; departure: string} | {kind: 'age'; days: number; since: string};
export type WorkRow = {
  key: string; nomor: string; type: WorkItemType; title: string; status: Status; tahap: Tahap; holder: Holder; requester: string | null;
  myTurn: boolean; overdueDays: number | null; clock: Clock; href: string; action: string | null; updatedAt: string;
};

/** "Menunggu persetujuan kamu (SDH, 2 dari 3)" for the holder, "Menunggu persetujuan Hendra Wijaya (SDH, 2 dari 3)" for anyone else. */
export function stageSentence(tahap: Tahap, holder: Holder): string {
  const name = holder.name ?? '';
  const where = tahap.urutan && tahap.total ? ` (${tahap.peran ?? ''}, ${tahap.urutan} ${t('dari')} ${tahap.total})` : '';
  switch (tahap.code) {
    case 'menunggu-pic': return t('Menunggu :name menunjuk PIC', {name});
    case 'dikerjakan': return holder.self ? t('Kamu yang mengerjakan ini') : t('Dikerjakan :name', {name});
    case 'dikerjakan-ulang': return t('Dikerjakan ulang, hasil ditolak pemohon');
    case 'cek-hasil': return holder.self ? t('Menunggu kamu cek hasil') : t('Menunggu pemohon cek hasil');
    case 'ditahan-tidak-layak': return t('Tidak layak jalan, tim terkait sudah diberi tahu');
    case 'menunggu-persetujuan': return (holder.self ? t('Menunggu persetujuan kamu') : t('Menunggu persetujuan :name', {name})) + where;
    case 'disetujui-hari-ini': return t('Disetujui untuk hari ini');
    case 'izin-berakhir': return t('Izin sudah berakhir');
    case 'perlu-diperbarui': return holder.self ? t('Perlu kamu perbarui') : t('Perlu diperbarui');
    case 'menunggu-tim-it': return t('Menunggu Tim IT memeriksa');
    case 'bentrok-alokasi': return t('Bentrok alokasi, alokasi lama tetap berlaku');
    case 'alokasi-disetujui': return t('Alokasi disetujui');
    case 'perlu-diajukan-ulang': return t('Alokasi berubah, ajukan ulang');
    case 'antre-pengembang': return t('Menunggu tim pengembang');
    case 'dikerjakan-pengembang': return t('Dikerjakan tim pengembang');
    case 'dibuka-lagi': return t('Dibuka lagi, dikerjakan tim pengembang');
    case 'siap-diuji': return holder.self ? t('Siap kamu uji') : t('Siap diuji pelapor');
    case 'nomor-terbit': return t('Nomor terbit');
    case 'nomor-dikoreksi': return t('Nomor dikoreksi');
    case 'nomor-dibatalkan': return t('Nomor dibatalkan, tetap dicadangkan');
    case 'siap-diproses': return t('Siap diproses Cashier');
    case 'menunggu-kas-keluar': return t('ST diproses, menunggu kas keluar');
    case 'administrasi-selesai': return t('Administrasi selesai');
    case 'ditolak': return t('Ditolak');
    case 'dibatalkan': return t('Dibatalkan');
    case 'selesai': return t('Selesai');
    default: return '';
  }
}

/** "kamu" when the viewer holds it; a team that still needs a PIC says so. */
export function holderText(tahap: Tahap, holder: Holder): string {
  if (holder.self) return t('kamu');
  if (!holder.name) return '—';
  return tahap.code === 'menunggu-pic' ? t(':name (belum ada PIC)', {name: holder.name}) : holder.name;
}

function shortDay(value: string): string {
  const parts = new Intl.DateTimeFormat(getLocale() === 'en' ? 'en-GB' : 'id-ID', {weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta'}).formatToParts(new Date(value + 'T00:00:00+07:00'));
  const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('weekday')} ${pick('day')} ${pick('month')}`;
}

/** "H-3" with "berangkat Sab 12 Des" for Surat Tugas, "Umur 2 hari" or "Diajukan 14.05 WIB" for the rest. Days are counted by the server. */
export function clockParts(clock: Clock): string | string[] {
  if (clock.kind === 'st') {
    const day = t('berangkat :date', {date: shortDay(clock.departure)});
    if (clock.daysToDeparture > 0) return [t('H-:n', {n: clock.daysToDeparture}), day];
    return [clock.daysToDeparture === 0 ? t('Berangkat hari ini') : t('Sudah lewat berangkat'), day];
  }
  return clock.days >= 1 ? t('Umur :n hari', {n: clock.days}) : t('Diajukan :time', {time: wibTime(clock.since)});
}

export const overdueLabel = (days: number | null): string | undefined => (days && days > 0 ? t('Lewat target :n hari', {n: days}) : undefined);
