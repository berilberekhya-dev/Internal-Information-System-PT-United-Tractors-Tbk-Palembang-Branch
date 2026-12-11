import {wibDateTime} from '../../lib/format';
import {Icon} from './Icon';

export type TimelineEvent = {
  id: string;
  actor: string;
  /** Past tense, actor first: "mengirim hasil perbaikan." */
  sentence: string;
  /** ISO-8601; shown in WIB as "10 Des 2026, 14.05 WIB". */
  at: string;
  reason?: string;
  evidence?: {label: string; href: string}[];
};

/** Riwayat: what happened, newest first, actor first and in the past tense. Never edited after the fact. */
export function Timeline({events, label}: {events: TimelineEvent[]; label: string}) {
  return (
    <ol className="ut-timeline" aria-label={label}>
      {events.map((event, index) => (
        <li className="ut-timeline-item" data-latest={index === 0 ? 'true' : undefined} key={event.id}>
          <span className="ut-timeline-dot" />
          <div className="ut-timeline-body">
            <p className="ut-timeline-text"><strong>{event.actor}</strong> {event.sentence}</p>
            <p className="ut-timeline-time">{wibDateTime(event.at)}</p>
            {event.reason && <p className="ut-timeline-reason">{event.reason}</p>}
            {event.evidence && event.evidence.length > 0 && (
              <div className="ut-timeline-evidence">
                {event.evidence.map((item) => <a key={item.href} href={item.href} target="_blank" rel="noreferrer"><Icon name="link" />{item.label}</a>)}
              </div>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
