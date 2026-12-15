import {Head, router, useForm} from '@inertiajs/react';
import {useEffect, useRef, useState} from 'react';
import {Button, Field, Icon, InlineAlert} from '../components/portal';
import {registerLeaveGuard} from '../lib/navigation-guard';
import {t} from '../lib/i18n';
import {uuid} from '../lib/uuid';
import type {TransferProof} from './TransferProofs';

const TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 10 * 1024 * 1024;
type Suggested = 'sales_name' | 'customer_name' | 'destination_bank' | 'destination_account';
type Props = {record: TransferProof | null; today: string; maxFiles: number; known: Record<Suggested, string[]>};
const size = (bytes: number) => bytes < 1024 * 1024 ? Math.max(1, Math.round(bytes / 1024)) + ' KB' : (bytes / 1024 / 1024).toLocaleString('id-ID', {maximumFractionDigits: 1}) + ' MB';

// One page for saving and changing a transfer proof (DEC-084). The transfer date starts at today and stays editable.
export default function TransferProofForm({record, today, maxFiles, known}: Props) {
  const [key] = useState(uuid);
  const [failure, setFailure] = useState('');
  const [fileError, setFileError] = useState('');
  const form = useRef<HTMLFormElement>(null);
  const f = useForm({
    sales_name: record?.sales_name ?? '', customer_name: record?.customer_name ?? '', transferred_on: record?.transferred_on ?? today, payer_name: record?.payer_name ?? '',
    destination_bank: record?.destination_bank ?? '', destination_account: record?.destination_account ?? '', purpose: record?.purpose ?? '', posting_detail: record?.posting_detail ?? '',
    attachments: [] as File[], remove: [] as number[],
  });
  const errors = f.errors as Record<string, string | undefined>;
  const kept = (record?.attachments ?? []).filter((a) => !f.data.remove.includes(a.id));
  const count = kept.length + f.data.attachments.length;
  const attachmentError = fileError || errors.attachments || Object.entries(errors).find(([name]) => name.startsWith('attachments.'))?.[1];
  const title = t(record ? 'Ubah bukti transfer' : 'Simpan bukti transfer');

  // Unsaved answers are protected on links, Back and closing the tab, like the portal's other forms.
  const unsafe = useRef(false);
  unsafe.current = f.isDirty;
  useEffect(() => {
    const off = registerLeaveGuard((visit) => !unsafe.current || Boolean(visit && visit.method !== 'get' && !visit.href.endsWith('/logout')));
    const before = (e: BeforeUnloadEvent) => { if (unsafe.current) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', before);
    return () => { off(); window.removeEventListener('beforeunload', before); };
  }, []);

  const focusFirstError = () => requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());

  const add = (list: FileList | null) => {
    const files = Array.from(list ?? []);
    setFileError('');
    f.clearErrors();
    if (files.some((file) => !TYPES.includes(file.type))) return setFileError(t('Lampiran harus PDF, JPG, PNG, atau WebP.'));
    if (files.some((file) => file.size > MAX_BYTES)) return setFileError(t('Ukuran setiap lampiran paling besar 10 MB.'));
    if (count + files.length > maxFiles) return setFileError(t('Paling banyak :max lampiran.', {max: maxFiles}));
    f.setData('attachments', [...f.data.attachments, ...files]);
  };

  const submit = () => {
    if (f.processing) return;
    if (count === 0) { setFileError(t('Lampirkan minimal satu bukti transfer.')); focusFirstError(); return; }
    setFailure('');
    setFileError('');
    f.transform((data) => record ? {...data, revision: record.revision, _method: 'patch'} : {...data, submission_key: key});
    f.post(record ? '/bukti-transfer/' + record.id : '/bukti-transfer', {
      forceFormData: true, preserveScroll: true, onError: focusFirstError,
      onNetworkError: () => { setFailure(t('Koneksi terputus sebelum bukti tersimpan.')); return false; },
      onHttpException: () => { setFailure(t('Server belum bisa menyimpan bukti ini.')); return false; },
    });
  };

  const suggested = (name: Suggested, label: string, hint?: string) => (
    <div>
      <Field label={t(label)} hint={hint && t(hint)} error={errors[name]}>
        <input type="text" required autoComplete="off" list={'known-' + name} value={f.data[name]} onChange={(e) => f.setData(name, e.target.value)} />
      </Field>
      <datalist id={'known-' + name}>{known[name].map((v) => <option key={v} value={v} />)}</datalist>
    </div>
  );

  return (
    <div className="ut-page">
      <Head title={title} />
      <header className="ut-page-head">
        <h1 className="ut-page-title" tabIndex={-1}>{title}</h1>
        <p className="ut-page-lead">{t('Hanya AR Officer yang bisa membuka data dan lampiran ini.')}</p>
      </header>

      {failure && <InlineAlert tone="error" title={failure} text={t('Isian dan lampiran masih ada di halaman ini. Coba simpan lagi.')} />}
      {errors.action && <InlineAlert tone="error" title={errors.action} action={{label: t('Buka daftar'), href: '/bukti-transfer'}} />}
      {errors.revision && <InlineAlert tone="warning" title={errors.revision} text={t('Isian kamu masih ada di halaman ini.')} action={{label: t('Muat versi terbaru'), onClick: () => router.visit('/bukti-transfer/' + record!.id + '/ubah', {preserveState: false})}} />}

      <form ref={form} className="ut-page" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <section className="ut-block" aria-labelledby="bt-transfer">
          <h2 className="ut-block-title" id="bt-transfer">{t('Transfer')}</h2>
          <div className="ut-form-grid">
            {suggested('sales_name', 'Nama sales')}
            {suggested('customer_name', 'Nama customer')}
            <Field label={t('Tanggal transfer')} hint={record ? undefined : t('Terisi hari ini. Ubah jika transfernya di tanggal lain.')} error={errors.transferred_on}>
              <input type="date" required max={today} value={f.data.transferred_on} onChange={(e) => f.setData('transferred_on', e.target.value)} />
            </Field>
            <Field label={t('Nama pengirim dana')} hint={t('Isi jika pengirimnya berbeda dari customer.')} optional error={errors.payer_name}>
              <input type="text" autoComplete="off" value={f.data.payer_name} onChange={(e) => f.setData('payer_name', e.target.value)} />
            </Field>
            {suggested('destination_bank', 'Bank tujuan', 'Bank yang menerima dana.')}
            {suggested('destination_account', 'Rekening tujuan', 'Nomor atau nama rekening yang menerima dana.')}
          </div>
        </section>

        <section className="ut-block" aria-labelledby="bt-purpose">
          <h2 className="ut-block-title" id="bt-purpose">{t('Keterangan pembayaran')}</h2>
          <Field label={t('Tujuan pembayaran')} error={errors.purpose}><textarea required maxLength={1000} value={f.data.purpose} onChange={(e) => f.setData('purpose', e.target.value)} /></Field>
          <Field label={t('Rincian posting')} hint={t('Keterangan posting yang tertulis di bukti transfer.')} optional error={errors.posting_detail}><textarea maxLength={5000} value={f.data.posting_detail} onChange={(e) => f.setData('posting_detail', e.target.value)} /></Field>
        </section>

        <section className="ut-block" aria-labelledby="bt-files">
          <h2 className="ut-block-title" id="bt-files">{t('Lampiran')}</h2>
          <Field label={t('Tambah bukti transfer')} hint={t('PDF, JPG, PNG, atau WebP. Paling banyak :max lampiran, masing-masing paling besar 10 MB.', {max: maxFiles})} error={attachmentError}>
            <input type="file" multiple accept={TYPES.join(',')} onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
          </Field>
          {count > 0 && (
            <ul className="ut-files" aria-label={t('Lampiran')}>
              {kept.map((a) => (
                <li key={'a' + a.id}><span className="ut-file-name"><Icon name="file-text" />{a.original_name}</span>
                  <Button variant="quiet" aria-label={t('Hapus') + ' ' + a.original_name} onClick={() => f.setData('remove', [...f.data.remove, a.id])}>{t('Hapus')}</Button></li>
              ))}
              {f.data.attachments.map((file, i) => (
                <li key={'n' + i}><span className="ut-file-name"><Icon name="file-text" />{file.name} <span className="ut-muted">{size(file.size)}</span></span>
                  <Button variant="quiet" aria-label={t('Hapus') + ' ' + file.name} onClick={() => f.setData('attachments', f.data.attachments.filter((_, n) => n !== i))}>{t('Hapus')}</Button></li>
              ))}
            </ul>
          )}
          {f.data.remove.length > 0 && <p className="ut-field-hint" role="status">{t(':n lampiran lama dihapus setelah kamu menyimpan.', {n: f.data.remove.length})} <button type="button" className="ut-more" onClick={() => f.setData('remove', [])}>{t('Batal hapus')}</button></p>}
        </section>

        <div className="ut-actions">
          <Button type="submit" variant="primary" busy={f.processing} busyLabel={f.progress ? t('Mengunggah :n%', {n: f.progress.percentage ?? 0}) : undefined}>{t(record ? 'Simpan perubahan' : 'Simpan bukti transfer')}</Button>
          <Button variant="secondary" disabled={f.processing} href={record ? '/bukti-transfer/' + record.id : '/bukti-transfer'}>{t('Batal')}</Button>
        </div>
      </form>
    </div>
  );
}
