import {Head} from '@inertiajs/react';
import {Button, Icon} from '../components/portal';
import {BackToList, Evidence} from '../components/UI';
import {wibDate, wibDateTime} from '../lib/format';
import {t} from '../lib/i18n';
import type {TransferProof} from './TransferProofs';

export default function TransferProofDetail({record: r}: {record: TransferProof}) {
  const files = r.attachments ?? [];
  const images = files.filter((f) => f.mime?.startsWith('image/'));
  const documents = files.filter((f) => !f.mime?.startsWith('image/'));
  const fact = (label: string, value: string | null) => <div><dt>{t(label)}</dt><dd>{value || t('Tidak diisi')}</dd></div>;

  return (
    <div className="ut-page">
      <Head title={t('Bukti transfer') + ' ' + r.customer_name} />
      <div><BackToList /></div>
      <header className="ut-page-head ut-st-head">
        <div className="ut-page-head">
          <h1 className="ut-page-title" tabIndex={-1}>{r.customer_name}</h1>
          <p className="ut-page-lead">{t('Transfer :date', {date: wibDate(r.transferred_on, 'weekday')})}</p>
        </div>
        <div className="ut-actions">
          <Button variant="secondary" href={'/bukti-transfer/' + r.id + '/ubah'}>{t('Ubah data')}</Button>
          <Button variant="primary" href="/bukti-transfer/baru">{t('Simpan bukti lain')}</Button>
        </div>
      </header>

      <section className="ut-block" aria-labelledby="bt-file">
        <h2 className="ut-block-title" id="bt-file">{t('Bukti transfer')}</h2>
        {documents.length > 0 && (
          <ul className="ut-files">
            {documents.map((f) => (
              <li key={f.id}>
                <span className="ut-file-name"><Icon name="file-text" />{f.original_name}</span>
                <span className="ut-actions">
                  <a className="ut-button" data-variant="secondary" href={'/attachments/' + f.id} target="_blank" rel="noreferrer" aria-label={t('Buka') + ' ' + f.original_name}>{t('Buka')}</a>
                  <Button variant="quiet" external href={'/attachments/' + f.id + '?download=1'} aria-label={t('Unduh') + ' ' + f.original_name}>{t('Unduh')}</Button>
                </span>
              </li>
            ))}
          </ul>
        )}
        {images.length > 0 && <Evidence items={images} />}
      </section>

      <section className="ut-block" aria-labelledby="bt-data">
        <h2 className="ut-block-title" id="bt-data">{t('Rincian transfer')}</h2>
        <dl className="ut-facts">
          {fact('Nama sales', r.sales_name)}
          {fact('Nama pengirim dana', r.payer_name)}
          {fact('Bank tujuan', r.destination_bank)}
          {fact('Rekening tujuan', r.destination_account)}
          {fact('Tujuan pembayaran', r.purpose)}
          {fact('Rincian posting', r.posting_detail)}
        </dl>
        <p className="ut-page-lead">
          {t('Disimpan :time oleh :name.', {time: wibDateTime(r.created_at), name: r.creator?.name ?? ''})}
          {r.revision > 1 && ' ' + t('Terakhir diubah :time.', {time: wibDateTime(r.updated_at)})}
        </p>
      </section>
    </div>
  );
}
