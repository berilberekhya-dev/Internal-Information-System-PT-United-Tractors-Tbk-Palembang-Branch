import {getLocale} from '../../lib/i18n';
import {Icon, type IconName} from './Icon';

/** The eight canonical statuses shared by every service (plan section 4). */
export type Status = 'draf' | 'menunggu' | 'diproses' | 'selesai' | 'ditolak' | 'ditahan' | 'dibatalkan' | 'kedaluwarsa';

export const statusLabels: Record<Status, string> = {
  draf: 'Draf', menunggu: 'Menunggu', diproses: 'Diproses', selesai: 'Selesai', ditolak: 'Ditolak', ditahan: 'Ditahan', dibatalkan: 'Dibatalkan', kedaluwarsa: 'Kedaluwarsa',
};
// English words are kept here, not in messages.json: "Menunggu" is already translated there for a different sentence ("Waiting on").
const statusLabelsEn: Record<Status, string> = {draf: 'Draft', menunggu: 'Waiting', diproses: 'In progress', selesai: 'Done', ditolak: 'Rejected', ditahan: 'On hold', dibatalkan: 'Cancelled', kedaluwarsa: 'Expired'};
const statusIcons: Record<Status, IconName> = {
  draf: 'pencil-line', menunggu: 'clock', diproses: 'circle-dot', selesai: 'circle-check', ditolak: 'circle-x', ditahan: 'octagon-alert', dibatalkan: 'circle-slash', kedaluwarsa: 'hourglass',
};

/** A status is never color alone: always the icon and the word. The service sentence sits beside it, never inside. */
export function StatusChip({status}: {status: Status}) {
  return <span className="ut-status" data-status={status}><Icon name={statusIcons[status]} />{getLocale() === 'en' ? statusLabelsEn[status] : statusLabels[status]}</span>;
}
