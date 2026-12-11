import {Link} from '@inertiajs/react';
import type {ReactNode} from 'react';
import {t} from '../../lib/i18n';
import {Icon, type IconName} from './Icon';

export type NavItem = {
  label: string;
  icon: IconName;
  /** A destination. Omit it for an item that opens a sheet (Lainnya) and pass onSelect instead. */
  href?: string;
  current?: boolean;
  /** Beranda (items on your turn) and Kotak masuk (unread items in Perlu tindakan) only. */
  count?: number;
  /** The words that follow the count for screen readers: "perlu tindakan", "belum dibaca". */
  countLabel?: string;
  onSelect?: () => void;
  expanded?: boolean;
};

/** At most five destinations, chosen by the server from capabilities: a bottom bar on phones, a rail from 1024px. Both sit on the bingkai chrome. */
export function NavBar({shape, items, top, bottom, label = t('Navigasi utama')}: {shape: 'bottom' | 'rail'; items: NavItem[]; top?: ReactNode; bottom?: ReactNode; label?: string}) {
  return (
    <nav className="ut-nav" data-shape={shape} aria-label={label}>
      {top}
      {items.map((item) => {
        const count = item.count ?? 0;
        const body = (
          <>
            <span className="ut-nav-pill"><Icon name={item.icon} /></span>
            <span>{t(item.label)}{count > 0 && <span className="ut-sr">, {count} {item.countLabel}</span>}</span>
            {count > 0 && <span className="ut-nav-badge" aria-hidden="true">{count > 99 ? '99+' : count}</span>}
          </>
        );
        return item.href
          ? <Link key={item.label} href={item.href} prefetch={['hover', 'click']} aria-current={item.current ? 'page' : undefined}>{body}</Link>
          : <button key={item.label} type="button" className="ut-nav-item" aria-haspopup="dialog" aria-expanded={item.expanded ?? false} onClick={item.onSelect}>{body}</button>;
      })}
      {bottom}
    </nav>
  );
}
