import {Link} from '@inertiajs/react';
import type {ReactNode} from 'react';
import {t} from '../../lib/i18n';
import {Flag} from './Flag';
import {Icon, type IconName} from './Icon';
import {StatusChip, type Status} from './StatusChip';
import type {Action} from './InlineAlert';

export type WorkItemType = 'tiket-it' | 'temuan' | 'pinjam-kendaraan' | 'surat-tugas' | 'nomor-surat' | 'klaim-aset' | 'feedback';

export const workItemTypes: Record<WorkItemType, {label: string; icon: IconName}> = {
  'tiket-it': {label: 'Tiket IT', icon: 'laptop'},
  temuan: {label: 'Temuan', icon: 'hard-hat'},
  'pinjam-kendaraan': {label: 'Pinjam Kendaraan', icon: 'car'},
  'surat-tugas': {label: 'Surat Tugas', icon: 'briefcase-business'},
  'nomor-surat': {label: 'Nomor Surat', icon: 'file-text'},
  'klaim-aset': {label: 'Klaim Aset', icon: 'package'},
  feedback: {label: 'Feedback', icon: 'message-square-warning'},
};

export type WorkItemRowProps = {
  nomor: string;
  type: WorkItemType;
  title: string;
  /** Service-specific sentence, for example "Menunggu persetujuan SDH (2 dari 3)". */
  stage: string;
  status: Status;
  /** Who holds it now; "kamu" when it is the viewer. */
  holder: string;
  /** Server-computed: a policy allows the viewer an action now. */
  myTurn: boolean;
  /** "Lewat target 1 hari" */
  overdue?: string;
  /** "Umur 2 hari", or ["H-3", "berangkat Sab 12 Des"]. */
  clock: string | string[];
  href: string;
  /** Only when myTurn is true; a quiet link, never a yellow button. */
  action?: Action;
};

/** A list of rows is one panel divided by rules, never a grid of cards. */
export function WorkItemList({label, children}: {label: string; children: ReactNode}) {
  return <ul className="ut-list" aria-label={label}>{children}</ul>;
}

export function WorkItemRow({nomor, type, title, stage, status, holder, myTurn, overdue, clock, href, action}: WorkItemRowProps) {
  const kind = workItemTypes[type];
  const clockParts = Array.isArray(clock) ? clock : [clock];
  return (
    <li className="ut-row">
      <div className="ut-row-main">
        <div className="ut-row-top">
          <Icon name={kind.icon} />
          <span className="ut-row-ref">{nomor}</span>
          <span>{t(kind.label)}</span>
          {myTurn && <Flag kind="my-turn" />}
          {overdue && <Flag kind="overdue" label={overdue} />}
        </div>
        <Link className="ut-row-title" href={href}>{title}</Link>
        <p className="ut-row-stage">{stage}</p>
      </div>
      <div className="ut-row-state"><StatusChip status={status} /><span>{t('Pemegang: :name', {name: holder})}</span></div>
      <div className="ut-row-clock">{clockParts.map((part) => <span key={part}>{part}</span>)}</div>
      {myTurn && action && <Link className="ut-button ut-row-action" data-variant="quiet" href={action.href ?? href}>{action.label}</Link>}
    </li>
  );
}
