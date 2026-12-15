import {Head, Link, router} from '@inertiajs/react';
import {useEffect, useState} from 'react';
import {Button, EmptyState, Field, Icon} from '../components/portal';
import {PaginationLinks} from '../components/UI';
import {wibDate} from '../lib/format';
import {t} from '../lib/i18n';
import type {Attachment, Pagination} from '../types';

export type TransferProof = {
  id: number; sales_name: string; customer_name: string; transferred_on: string; payer_name: string | null; destination_bank: string; destination_account: string;
  purpose: string; posting_detail: string | null; revision: number; created_at: string; updated_at: string; attachments_count?: number; attachments?: Attachment[]; creator?: {name: string};
};
type Filters = {q?: string; sales?: string; bank?: string; from?: string; until?: string};
type Props = {records: Pagination<TransferProof>; filters: Filters; sales: string[]; banks: string[]; errors?: Record<string, string>};

// Penyimpanan Bukti Transfer (DEC-084): search first, then the newest transfers. Only the AR Officer reaches this page.
export default function TransferProofs({records, filters, sales, banks, errors = {}}: Props) {
  const [inputs, setInputs] = useState<Filters>(filters);
  // Back, Hapus filter and pagination change the address without remounting the page.
  useEffect(() => setInputs(filters), [JSON.stringify(filters)]);
  const filtered = Object.keys(filters).length > 0;
  const narrowed = Boolean(filters.sales || filters.bank || filters.from || filters.until);
  const problem = Object.values(errors)[0];
  const set = (key: keyof Filters, value: string) => setInputs({...inputs, [key]: value});
  const select = (key: 'sales' | 'bank', label: string, options: string[]) => (
    <Field label={t(label)}><select value={inputs[key] ?? ''} onChange={(e) => set(key, e.target.value)}><option value="">{t('Semua')}</option>{options.map((v) => <option key={v}>{v}</option>)}</select></Field>
  );
  const day = (key: 'from' | 'until', label: string) => <Field label={t(label)}><input type="date" value={inputs[key] ?? ''} onChange={(e) => set(key, e.target.value)} /></Field>;
  const files = (r: TransferProof) => t(':n lampiran', {n: r.attachments_count ?? 0});
  const title = t('Penyimpanan Bukti Transfer');

  return (
    <div className="ut-page ut-st-list">
      <Head title={title} />
      <header className="ut-page-head ut-st-head">
        <h1 className="ut-page-title" tabIndex={-1}>{title}</h1>
        <Button variant="primary" href="/bukti-transfer/baru">{t('Simpan bukti transfer')}</Button>
      </header>

      <form className="ut-block ut-st-filters" role="search" onSubmit={(e) => { e.preventDefault(); router.get('/bukti-transfer', Object.fromEntries(Object.entries(inputs).filter(([, v]) => v)), {preserveState: true}); }}>
        {problem && <p className="ut-field-error" role="alert"><Icon name="circle-alert" />{problem}</p>}
        <div className="ut-st-search">
          <Field label={t('Cari bukti transfer')} hint={t('Sales, customer, pengirim, bank, rekening, tujuan, atau rincian posting')}><input type="search" value={inputs.q ?? ''} onChange={(e) => set('q', e.target.value)} /></Field>
          <Button type="submit" variant="secondary">{t('Cari')}</Button>
          {filtered && <Button variant="quiet" href="/bukti-transfer">{t('Hapus filter')}</Button>}
        </div>
        <details open={narrowed || undefined}>
          <summary><Icon name="chevron-down" />{t('Filter')}</summary>
          <div className="ut-st-filter-grid">
            {select('sales', 'Nama sales', sales)}
            {select('bank', 'Bank tujuan', banks)}
            {day('from', 'Transfer mulai')}
            {day('until', 'Transfer sampai')}
          </div>
        </details>
      </form>

      {records.data.length > 0 ? (
        <>
          <p className="ut-muted ut-st-total" role="status">{t(':n bukti transfer', {n: records.total})}</p>
          <div className="ut-st-table-wrap">
            <table className="ut-st-table">
              <caption className="sr-only">{title}</caption>
              <thead><tr>{['Tanggal transfer', 'Customer', 'Sales', 'Rekening tujuan', 'Tujuan pembayaran', 'Lampiran', 'Buka'].map((h) => <th scope="col" key={h}>{t(h)}</th>)}</tr></thead>
              <tbody>
                {records.data.map((r) => (
                  <tr key={r.id}>
                    <td className="ut-st-ref">{wibDate(r.transferred_on)}</td>
                    <td><strong>{r.customer_name}</strong>{r.payer_name && <span className="ut-st-sub">{t('Pengirim: :name', {name: r.payer_name})}</span>}</td>
                    <td>{r.sales_name}</td>
                    <td>{r.destination_account}<span className="ut-st-sub">{r.destination_bank}</span></td>
                    <td className="ut-clamp-cell"><span className="ut-clamp">{r.purpose}</span></td>
                    <td className="ut-st-age">{files(r)}</td>
                    <td><Button variant="quiet" href={'/bukti-transfer/' + r.id} aria-label={t('Buka') + ' ' + r.customer_name + ', ' + wibDate(r.transferred_on)}>{t('Buka')}</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="ut-st-stack">
            <ul className="ut-list" aria-label={title}>
              {records.data.map((r) => (
                <li key={r.id} className="ut-row">
                  <div className="ut-row-main">
                    <p className="ut-row-top"><span className="ut-row-ref">{wibDate(r.transferred_on)}</span><span>{files(r)}</span></p>
                    <Link className="ut-row-title" href={'/bukti-transfer/' + r.id}>{r.customer_name}</Link>
                    <p className="ut-row-stage ut-clamp">{r.purpose}</p>
                  </div>
                  <p className="ut-row-state"><span>{t('Sales: :name', {name: r.sales_name})}</span></p>
                  <p className="ut-row-clock"><span>{r.destination_bank}</span><span>{r.destination_account}</span></p>
                </li>
              ))}
            </ul>
          </div>
          <PaginationLinks page={records} />
        </>
      ) : (
        <div className="ut-panel">
          <EmptyState icon="receipt-text" title={t(filtered ? 'Tidak ada bukti transfer yang cocok' : 'Belum ada bukti transfer')}
            text={t(filtered ? 'Ubah kata pencarian atau hapus filter untuk melihat semuanya.' : 'Bukti yang kamu simpan muncul di sini dan bisa dicari kapan saja.')}
            action={filtered ? {label: t('Hapus filter'), href: '/bukti-transfer'} : undefined} />
        </div>
      )}
    </div>
  );
}
