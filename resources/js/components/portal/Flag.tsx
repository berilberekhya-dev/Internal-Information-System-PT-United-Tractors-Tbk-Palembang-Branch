import {t} from '../../lib/i18n';
import {Icon} from './Icon';

/** Giliran kamu is the only yellow flag; the server decides who the viewer is for. Lewat target is danger text with an alarm clock. */
export function Flag({kind, label}: {kind: 'my-turn' | 'overdue'; label?: string}) {
  if (kind === 'my-turn') return <span className="ut-flag" data-kind="my-turn">{label ?? t('Giliran kamu')}</span>;
  return <span className="ut-flag" data-kind="overdue"><Icon name="alarm-clock" />{label ?? t('Lewat target')}</span>;
}
