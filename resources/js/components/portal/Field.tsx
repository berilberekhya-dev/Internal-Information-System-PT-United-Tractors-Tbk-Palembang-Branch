import {cloneElement, isValidElement, useId, type ReactElement, type ReactNode} from 'react';
import {t} from '../../lib/i18n';
import {cx} from './cx';
import {Icon} from './Icon';

export type FieldProps = {
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  /** The input, select or textarea. Field gives it its id, class and aria wiring. */
  children: ReactElement<Record<string, unknown>>;
  className?: string;
};

/** One labeled control with help, error and counter wired together for screen readers (plan 7.7). */
export function Field({label, hint, error, optional, children, className}: FieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const countId = `${id}-count`;
  const child = isValidElement(children) ? children : null;
  const maxLength = typeof child?.props.maxLength === 'number' ? child.props.maxLength : undefined;
  const value = typeof child?.props.value === 'string' ? child.props.value : undefined;
  const describedBy = [hint && hintId, error && errorId, maxLength !== undefined && value !== undefined && countId].filter(Boolean).join(' ') || undefined;
  const isSelect = child?.type === 'select';
  const control = child && cloneElement(child, {id, className: cx('ut-input', child.props.className as string | undefined), 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy});
  return (
    <div className={cx('ut-field', className)}>
      <label className="ut-field-label" htmlFor={id}>{label}{optional && <span className="ut-muted"> ({t('opsional')})</span>}</label>
      {hint && <p className="ut-field-hint" id={hintId}>{hint}</p>}
      {isSelect ? <div className="ut-select">{control}<Icon name="chevron-down" /></div> : control}
      {error && <p className="ut-field-error" id={errorId} role="alert"><Icon name="circle-alert" />{error}</p>}
      {maxLength !== undefined && value !== undefined && <p className="ut-field-count" id={countId}>{t(':n dari :max karakter', {n: value.length, max: maxLength})}</p>}
    </div>
  );
}

export type {ReactNode};
