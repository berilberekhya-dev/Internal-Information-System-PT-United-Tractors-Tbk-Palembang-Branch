import type {ReactNode} from 'react';
import {t} from '../../lib/i18n';
import {Button} from './Button';
import {Icon, type IconName} from './Icon';

export type ScanResultProps = {
  result: 'valid' | 'invalid' | 'unverified';
  direction?: 'keluar' | 'masuk';
  plate?: string;
  borrower?: string;
  nrp?: string;
  unit?: string;
  /** "08.42 WIB (sisa 18 menit)". */
  expiresText?: string;
  /** The refusal reason for invalid results. */
  reason?: string;
  onRecord?: () => Promise<void>;
  onMismatch?: () => void;
  onRetry?: () => void;
  onShowSop?: () => void;
  /** The match the officer confirms before recording (plate and card), shown under the details. */
  children?: ReactNode;
  /** Keeps Catat keluar off until the match is confirmed; the reason is shown, never hidden. */
  recordDisabledReason?: string;
};

const verdicts: Record<ScanResultProps['result'], {icon: IconName; text: string}> = {
  valid: {icon: 'shield-check', text: 'Bukti sah'},
  invalid: {icon: 'shield-x', text: 'Tidak sah'},
  unverified: {icon: 'wifi-off', text: 'Tidak dapat diverifikasi'},
};

/** The verdict at the gate. The band is the only uppercase text in the system (CSS), and the DOM keeps sentence case for screen readers. */
export function ScanResult({result, direction = 'keluar', plate, borrower, nrp, unit, expiresText, reason, onRecord, onMismatch, onRetry, onShowSop, children, recordDisabledReason}: ScanResultProps) {
  const verdict = verdicts[result];
  return (
    <section className="ut-scan" data-result={result} role="status" aria-live="assertive">
      <div className="ut-scan-band"><Icon name={verdict.icon} /><span>{t(verdict.text)}</span></div>
      {plate && <p className="ut-scan-plate">{plate}</p>}
      {(borrower || nrp || unit) && (
        <dl className="ut-scan-details">
          {borrower && <div><dt>{t('Peminjam')}</dt><dd>{borrower}</dd></div>}
          {nrp && <div><dt>NRP</dt><dd className="ut-num">{nrp}</dd></div>}
          {unit && <div><dt>{t('Unit')}</dt><dd>{unit}</dd></div>}
        </dl>
      )}
      {expiresText && result === 'valid' && <p className="ut-scan-text">{t('Berlaku sampai :time', {time: expiresText})}</p>}
      {reason && result !== 'valid' && <p className="ut-scan-text">{reason}</p>}
      {result === 'valid' && children}
      <div className="ut-scan-actions">
        {result === 'valid' && onRecord && <Button size="gate" variant="primary" icon={direction === 'masuk' ? 'log-in' : 'log-out'} disabled={!!recordDisabledReason} disabledReason={recordDisabledReason} onClick={onRecord}>{direction === 'masuk' ? t('Catat masuk') : t('Catat keluar')}</Button>}
        {result === 'valid' && onMismatch && <Button size="gate" variant="secondary" onClick={onMismatch}>{t('Data tidak cocok')}</Button>}
        {result !== 'valid' && onRetry && <Button size="gate" variant="secondary" icon="rotate-cw" onClick={onRetry}>{result === 'unverified' ? t('Coba lagi') : t('Pindai lagi')}</Button>}
        {result !== 'valid' && onShowSop && <Button size="gate" variant="quiet" onClick={onShowSop}>{t('Lihat SOP')}</Button>}
      </div>
    </section>
  );
}
