import {Link} from '@inertiajs/react';
import type {MouseEvent, ReactNode} from 'react';
import {useId} from 'react';
import {t} from '../../lib/i18n';
import {cx} from './cx';
import {Icon, type IconName} from './Icon';

export type ButtonProps = {
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger';
  size?: 'default' | 'gate';
  icon?: IconName;
  /** Shows the busy label and a spinner; set until the server confirms. */
  busy?: boolean;
  busyLabel?: string;
  disabled?: boolean;
  /** Required when disabled: the visible reason. */
  disabledReason?: string;
  href?: string;
  /** A plain link instead of an Inertia visit: downloads, other windows, files. */
  external?: boolean;
  onClick?: (event: MouseEvent<HTMLElement>) => void | Promise<void>;
  type?: 'button' | 'submit';
  className?: string;
  'aria-label'?: string;
  'aria-haspopup'?: 'dialog' | 'menu';
  'aria-expanded'?: boolean;
  children: ReactNode;
};

/** Starts one action now. At most one primary button per screen; yellow never appears in a list (CLAUDE.md). */
export function Button({variant = 'secondary', size = 'default', icon, busy, busyLabel, disabled, disabledReason, href, external, onClick, type = 'button', className, children, ...aria}: ButtonProps) {
  const reasonId = useId();
  const inert = disabled || busy;
  const content = (
    <>
      {busy ? <Icon name="loader-circle" /> : icon ? <Icon name={icon} /> : null}
      {busy ? busyLabel ?? t('Menyimpan…') : children}
    </>
  );
  const shared = {
    className: cx('ut-button', className),
    'data-variant': variant,
    'data-size': size === 'gate' ? 'gate' : undefined,
    'aria-busy': busy ? true : undefined,
    'aria-describedby': disabled && disabledReason ? reasonId : undefined,
    ...aria,
  } as const;
  const reason = disabled && disabledReason ? <p className="ut-button-reason" id={reasonId}>{disabledReason}</p> : null;
  if (href && !inert) {
    const link = external ? <a href={href} {...shared} target={href.includes('/pdf/print') ? '_blank' : undefined} rel="noreferrer">{content}</a> : <Link href={href} {...shared}>{content}</Link>;
    return link;
  }
  return (
    <>
      <button type={type} {...shared} disabled={disabled && !busy} aria-disabled={inert ? true : undefined} onClick={(event) => { if (!inert) void onClick?.(event); else event.preventDefault(); }}>
        {content}
      </button>
      {reason}
    </>
  );
}
