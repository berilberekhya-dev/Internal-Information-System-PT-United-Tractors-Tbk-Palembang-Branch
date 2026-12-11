import {t} from '../../lib/i18n';
import {Flag} from './Flag';
import {Icon} from './Icon';

/**
 * approved: decided and passed. active: the stop the request is at now. upcoming: still ahead.
 * rejected: the stop that refused it. not-reached: ahead of a rejection, so it will never be reached.
 * (The server calls an upcoming step "waiting" and the active one "pending"; status.ts maps them, so one word never has two meanings.)
 */
export type StepState = 'approved' | 'active' | 'upcoming' | 'rejected' | 'not-reached';

export type ApprovalStep = {
  /** "SPV", "SDH", "ADH". */
  role: string;
  person: string;
  state: StepState;
  /** "Disetujui 9 Des 2026, 10.12 WIB", "Menunggu sejak ...", "Belum sampai". */
  time?: string;
  /** The quoted reason or note. */
  reason?: string;
  /** The viewer's own step: yellow dot and the Giliran kamu flag. */
  mine?: boolean;
  /** Replaces "role: person" for stops that are not approvals, such as "ST diproses di aplikasi internal". */
  label?: string;
};

const spoken: Record<StepState, string> = {approved: 'selesai', active: 'sedang di sini', upcoming: 'belum sampai', rejected: 'ditolak', 'not-reached': 'tidak dilanjutkan'};

/**
 * The tracker: stops joined by one line, like following a parcel. Done stops are checked and the line behind them is solid;
 * the stop the request is at is the large ringed dot with "Di sini"; the road ahead is dashed. Color is never the only cue:
 * every stop carries an icon or an empty ring, a spoken state and a time line.
 */
export function ApprovalRoute({steps, label = t('Rute persetujuan')}: {steps: ApprovalStep[]; label?: string}) {
  return (
    <ol className="ut-route" aria-label={label}>
      {steps.map((step, index) => {
        const name = step.label ?? (step.person ? `${step.role}: ${step.person}` : step.role);
        return (
          <li className="ut-route-step" data-state={step.state} data-mine={step.mine ? 'true' : undefined} key={`${index}-${name}`} aria-current={step.state === 'active' ? 'step' : undefined}>
            <span className="ut-route-dot">
              {step.state === 'approved' && <Icon name="check" />}
              {step.state === 'active' && <Icon name="clock" />}
              {step.state === 'rejected' && <Icon name="x" />}
            </span>
            <div className="ut-route-body">
              <p className="ut-route-name">
                <span className="ut-sr">{t('Tahap :n dari :total, :state. ', {n: index + 1, total: steps.length, state: t(spoken[step.state])})}</span>
                {name}
                {step.state === 'active' && !step.mine && <span className="ut-route-here">{t('Di sini')}</span>}
                {step.state === 'active' && step.mine && <Flag kind="my-turn" />}
              </p>
              {step.time && <p className="ut-route-meta">{step.time}</p>}
              {step.reason && <p className="ut-route-reason">{step.reason}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
