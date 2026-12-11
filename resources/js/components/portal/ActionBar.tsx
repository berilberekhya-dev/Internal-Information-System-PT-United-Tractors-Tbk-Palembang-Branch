import {useId} from 'react';
import {t} from '../../lib/i18n';
import {Button} from './Button';
import {Flag} from './Flag';
import type {Action} from './InlineAlert';

export type ActionBarProps = {
  form?: 'column' | 'bottom';
  /** Server-computed; never derived in the browser. */
  myTurn: boolean;
  /** "Budi Santoso (PIC, Tim IT)" when it is not the viewer's turn. */
  holder: string;
  /** What to do and what it causes. */
  explanation: string;
  since?: string;
  primary?: Action & {busy?: boolean; busyLabel?: string};
  secondary?: (Action & {danger?: boolean})[];
  note?: string;
};

/** Langkah berikutnya: who holds the item, what happens next and, only on the viewer's turn, the one primary action. */
export function ActionBar({form = 'column', myTurn, holder, explanation, since, primary, secondary = [], note}: ActionBarProps) {
  const titleId = useId();
  return (
    <section className="ut-action-bar" data-form={form} aria-labelledby={titleId}>
      <h2 className="ut-action-bar-title" id={titleId} tabIndex={-1}>{t('Langkah berikutnya')}</h2>
      <p className="ut-action-bar-holder">
        {myTurn && <Flag kind="my-turn" />}
        <span>{t('Pemegang')}: <strong>{holder}</strong></span>
        {since && <span className="ut-num">{since}</span>}
      </p>
      <p className="ut-action-bar-text">{explanation}</p>
      {(primary || secondary.length > 0) && (
        <div className="ut-action-bar-buttons">
          {myTurn && primary && <Button variant="primary" href={primary.href} onClick={primary.onClick} busy={primary.busy} busyLabel={primary.busyLabel}>{primary.label}</Button>}
          {secondary.map((action) => <Button key={action.label} variant={myTurn ? 'secondary' : 'quiet'} href={action.href} onClick={action.onClick}>{action.label}</Button>)}
        </div>
      )}
      {note && <p className="ut-action-bar-note">{note}</p>}
    </section>
  );
}
