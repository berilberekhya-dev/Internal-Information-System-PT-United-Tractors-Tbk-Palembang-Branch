import type {ReactNode} from 'react';
import {Link} from '@inertiajs/react';
import {Icon, type IconName} from './Icon';

export type Action = {label: string; href?: string; onClick?: () => void | Promise<void>};

const toneIcons: Record<'info' | 'success' | 'warning' | 'error', IconName> = {info: 'info', success: 'circle-check', warning: 'triangle-alert', error: 'circle-alert'};

/** A message inside the page, never a toast: it keeps its place until the problem is gone. Errors interrupt; the rest are polite. */
export function InlineAlert({tone, title, text, action, children}: {tone: 'info' | 'success' | 'warning' | 'error'; title: string; text?: string; action?: Action; children?: ReactNode}) {
  return (
    <div className="ut-alert" data-tone={tone} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon name={toneIcons[tone]} />
      <div>
        <p className="ut-alert-title">{title}</p>
        {text && <p className="ut-alert-text">{text}</p>}
        {children}
        {action && (action.href ? <p className="ut-alert-text"><Link href={action.href}>{action.label}</Link></p> : <p className="ut-alert-text"><button type="button" className="ut-alert-link" onClick={() => void action.onClick?.()}>{action.label}</button></p>)}
      </div>
    </div>
  );
}
