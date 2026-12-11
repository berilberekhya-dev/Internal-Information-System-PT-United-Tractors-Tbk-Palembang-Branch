import {Button} from './Button';
import type {Action} from './InlineAlert';
import {Icon, type IconName} from './Icon';

/** An empty list says what is missing and offers one way forward; no state ends without one (plan 8). */
export function EmptyState({icon, title, text, action}: {icon: IconName; title: string; text: string; action?: Action & {primary?: boolean}}) {
  return (
    <div className="ut-empty">
      <Icon name={icon} />
      <h2 className="ut-empty-title">{title}</h2>
      <p className="ut-empty-text">{text}</p>
      {action && <Button variant={action.primary ? 'primary' : 'secondary'} href={action.href} onClick={action.onClick}>{action.label}</Button>}
    </div>
  );
}
