import {useRef, useState} from 'react';
import {t} from '../../lib/i18n';
import {Modal} from '../UI';
import {Button} from './Button';
import {Field} from './Field';

export type ReasonDialogProps = {
  open: boolean;
  /** A question naming the object: "Tolak pengajuan ST-2612-0012?" */
  title: string;
  /** One sentence on what the decision will cause. */
  consequence: string;
  confirmLabel: string;
  confirmVariant?: 'danger' | 'primary';
  /** Defaults 30 and 500 (V4 and the letter rules). Use 0 for a note that is optional. */
  minLength?: number;
  maxLength?: number;
  fieldLabel?: string;
  hint?: string;
  optional?: boolean;
  onConfirm: (reason: string) => Promise<void>;
  onCancel: () => void;
};

/**
 * Confirms a decision that may need a written reason, built on the shared Modal so the rules learned on Safari
 * (DEC-048, DEC-056: viewport geometry, focus return, one guard for typed text) are not written twice.
 * The rule is checked on send, so a screen reader always hears why a send was refused; typed text survives a failed send.
 */
export function ReasonDialog({open, title, consequence, confirmLabel, confirmVariant = 'danger', minLength = 30, maxLength = 500, fieldLabel, hint, optional, onConfirm, onCancel}: ReasonDialogProps) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const area = useRef<HTMLTextAreaElement>(null);

  async function confirm() {
    const text = reason.trim();
    if (text.length < minLength) {
      setError(t('Alasan masih kurang :k karakter.', {k: minLength - text.length}));
      area.current?.focus();
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await onConfirm(text);
      setReason('');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('Belum tersimpan. Teks kamu masih ada, coba kirim lagi.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      dirty={reason.length > 0 && !busy}
      footer={
        <div className="ut-dialog-actions">
          <Button variant="secondary" onClick={onCancel} disabled={busy}>{t('Batal')}</Button>
          <Button variant={confirmVariant} busy={busy} busyLabel={t('Menyimpan…')} onClick={confirm}>{confirmLabel}</Button>
        </div>
      }
    >
      <div className="ut-dialog-body">
        <p>{consequence}</p>
        <Field label={fieldLabel ?? t('Alasan')} hint={hint} error={error} optional={optional}>
          <textarea ref={area} value={reason} maxLength={maxLength} autoFocus onChange={(event) => setReason(event.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}
