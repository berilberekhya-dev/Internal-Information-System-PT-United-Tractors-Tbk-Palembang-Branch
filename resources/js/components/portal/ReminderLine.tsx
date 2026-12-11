import {t} from '../../lib/i18n';

export type ReminderLineProps = {
  /** "Diajukan 9 Des 2026 (hari ke-2)" */
  age: string;
  /** "Berangkat 12 Des 2026 (H-2)" */
  departure?: string;
  /** "ADH sebelum 10 Des 16.00 WIB" */
  target?: string;
  nextReminder?: string;
  /** For a viewer whose reminders have ended: when they stopped. */
  stoppedAt?: string;
};

/** The reminder facts of one request, all computed by the server's reminder policy (V4 section 9); this only lays them out. */
export function ReminderLine({age, departure, target, nextReminder, stoppedAt}: ReminderLineProps) {
  const items: [string, string][] = [[t('Diajukan'), age]];
  if (departure) items.push([t('Berangkat'), departure]);
  if (target) items.push([t('Target'), target]);
  if (stoppedAt) items.push([t('Pengingat untuk kamu'), t('Berhenti setelah keputusan :time', {time: stoppedAt})]);
  else if (nextReminder) items.push([t('Pengingat berikutnya'), nextReminder]);
  return (
    <dl className="ut-reminder" data-stopped={stoppedAt ? 'true' : undefined}>
      {items.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
    </dl>
  );
}
