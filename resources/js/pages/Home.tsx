import {Head, Link, router} from '@inertiajs/react';
import {useEffect, useRef, useState} from 'react';
import {Modal} from '../components/UI';
import {Button, EmptyState, InlineAlert, WorkItemList, WorkItemRow} from '../components/portal';
import {date} from '../lib/display';
import {draftRequest, type DraftRecord} from '../lib/drafts';
import {t} from '../lib/i18n';
import {wibTime} from '../lib/format';
import {useLive} from '../lib/live';
import {clockParts, holderText, overdueLabel, stageSentence, type WorkRow} from '../lib/status';

// Beranda (spec 02): what waits for me first, then where my own requests are, then the block for my role. The server sends
// codes and numbers; lib/status.ts turns them into sentences. Perlu tindakan holds only rows a server policy allows me to act on.
type Stat = {label: string; count: number | null; href: string; tone?: 'overdue'};
type Block = {title: string; lead?: string; stats: Stat[]; links: {label: string; href: string; readOnly?: boolean}[]; action: {label: string; href: string} | null};
type Lists = {perluTindakan: {items: WorkRow[]; total: number}; sedangBerjalan: {items: WorkRow[]; total: number}; blokPeran: Block | null; diperbarui: string};
type Props = Lists & {lead: 'approver' | 'other'; drafts: DraftRecord[]};

const draftKind = (d: DraftRecord) => (d.type === 'vehicle' || d.type === 'vehicle_refresh' ? 'Pengajuan kendaraan' : d.type === 'it' ? 'Tiket IT' : d.type === 'resolution' ? 'Hasil pekerjaan' : 'Temuan');

function row(r: WorkRow) {
  return (
    <WorkItemRow
      key={r.key} nomor={r.nomor || '—'} type={r.type} title={r.title} stage={stageSentence(r.tahap, r.holder)} status={r.status}
      holder={holderText(r.tahap, r.holder)} myTurn={r.myTurn} overdue={overdueLabel(r.overdueDays)} clock={clockParts(r.clock)}
      href={r.href} action={r.action ? {label: t(r.action), href: r.href} : undefined}
    />
  );
}

export default function Home({perluTindakan, sedangBerjalan, blokPeran, diperbarui, lead, drafts}: Props) {
  const live = useLive<Lists>('/beranda/data', {perluTindakan, sedangBerjalan, blokPeran, diperbarui}, diperbarui);
  const waiting = live.data.perluTindakan;
  const running = live.data.sedangBerjalan;
  const block = live.data.blokPeran;
  const [allDrafts, setAllDrafts] = useState(false);
  const [remove, setRemove] = useState<DraftRecord | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [announce, setAnnounce] = useState('');
  const previous = useRef(perluTindakan.total);

  // A count that goes up is spoken once; a count that goes down or stays is silent (spec 02 section 9).
  useEffect(() => {
    if (waiting.total > previous.current) setAnnounce(t(':n pekerjaan baru menunggu kamu.', {n: waiting.total - previous.current}));
    previous.current = waiting.total;
  }, [waiting.total]);

  const nothing = waiting.items.length === 0 && running.items.length === 0 && drafts.length === 0 && !block;
  const sentence = waiting.total === 0
    ? t('Tidak ada yang menunggu kamu.')
    : lead === 'approver' ? t(':n pekerjaan menunggu keputusan kamu. Yang paling dekat waktunya ada di atas.', {n: waiting.total}) : t(':n pekerjaan menunggu kamu. Yang paling lama menunggu ada di atas.', {n: waiting.total});

  return (
    <div className="ut-page">
      <Head title={t('Beranda')} />
      <div className="ut-page-head">
        <h1 className="ut-page-title">{t('Perlu tindakan')}</h1>
        <p className="ut-page-lead">{sentence}</p>
        <p className="ut-sr" role="status" aria-live="polite">{announce}</p>
      </div>

      {live.failures >= 3 && (
        <InlineAlert tone="warning" title={t('Koneksi terputus. Daftar ini mungkin belum terbaru.')} text={t('Diperbarui :time', {time: wibTime(live.lastGood)})} action={{label: t('Coba lagi'), onClick: () => live.poll()}} />
      )}

      {nothing ? (
        <div className="ut-panel"><EmptyState icon="inbox" title={t('Belum ada pekerjaan')} text={t('Pengajuan dan laporan kamu muncul di sini.')} action={{label: t('Buka Layanan'), href: '/layanan'}} /></div>
      ) : (
        <>
          <section className="ut-section" aria-labelledby="perlu-tindakan">
            <h2 className="ut-sr" id="perlu-tindakan">{t('Menunggu kamu')}</h2>
            {waiting.items.length > 0 ? (
              <>
                <WorkItemList label={t('Menunggu kamu')}>{waiting.items.map(row)}</WorkItemList>
                {waiting.total > waiting.items.length && <Link className="ut-more" href="/pekerjaan">{t('Lihat semua di Pekerjaan')}</Link>}
              </>
            ) : (
              <p className="ut-panel ut-quiet">{t('Tidak ada yang menunggu kamu')}</p>
            )}
          </section>

          {running.items.length > 0 && (
            <section className="ut-section" aria-labelledby="sedang-berjalan">
              <div className="ut-section-head">
                <h2 className="ut-section-title" id="sedang-berjalan">{t('Sedang berjalan')}</h2>
                <p className="ut-page-lead">{t('Pengajuan dan laporan kamu yang belum selesai.')}</p>
              </div>
              <WorkItemList label={t('Sedang berjalan')}>{running.items.map(row)}</WorkItemList>
              {running.total > running.items.length && <Link className="ut-more" href="/pekerjaan">{t('Lihat semua')}</Link>}
            </section>
          )}

          {drafts.length > 0 && (
            <section className="ut-section" aria-labelledby="draf-saya">
              <div className="ut-section-head">
                <h2 className="ut-section-title" id="draf-saya">{t('Lanjutkan draf')}</h2>
                <p className="ut-page-lead">{t('Privat untuk akunmu. Kedaluwarsa setelah 7 hari tidak aktif.')}</p>
              </div>
              <ul className="ut-list" aria-label={t('Lanjutkan draf')}>
                {(allDrafts ? drafts : drafts.slice(0, 3)).map((d) => (
                  <li key={d.id} className="ut-row draft-row">
                    <div className="ut-row-main">
                      <Link className="ut-row-title" href={d.resume_url}>{String(d.payload.title ?? d.payload.purpose ?? '') || t('Draf baru')}</Link>
                      <p className="ut-row-stage">{t(draftKind(d))} · {t('Disimpan')} {date(d.updated_at)} · {t('Berlaku sampai')} {date(d.expires_at)}</p>
                    </div>
                    <button type="button" className="ut-button ut-row-action" data-variant="quiet" onClick={() => setRemove(d)}>{t('Hapus')}</button>
                  </li>
                ))}
              </ul>
              {drafts.length > 3 && <button type="button" className="ut-more" aria-expanded={allDrafts} onClick={() => setAllDrafts((v) => !v)}>{t(allDrafts ? 'Tampilkan lebih sedikit' : 'Lihat semua draf')}</button>}
            </section>
          )}

          {block && (
            <section className="ut-section" aria-labelledby="blok-peran">
              <div className="ut-section-head">
                <h2 className="ut-section-title" id="blok-peran">{t(block.title)}</h2>
                {block.lead && <p className="ut-page-lead">{t(block.lead)}</p>}
              </div>
              {block.stats.length > 0 && (
                <ul className="ut-stats">
                  {block.stats.map((s) => (
                    <li key={s.label}><Link className="ut-stat" href={s.href} data-tone={s.tone}><span className="ut-stat-count">{s.count ?? '—'}</span><span className="ut-stat-label">{t(s.label)}</span></Link></li>
                  ))}
                </ul>
              )}
              {block.links.length > 0 && (
                <ul className="ut-link-row" aria-label={t('Ruang departemen')}>
                  {block.links.map((l) => (
                    <li key={l.label}><Link className={'ut-button' + (l.readOnly ? ' read-only' : '')} data-variant="secondary" href={l.href} title={t(l.readOnly ? 'Lihat informasi' : 'Buka departemen')}>{l.label}</Link></li>
                  ))}
                </ul>
              )}
              {block.action && <div><Button variant="secondary" href={block.action.href}>{t(block.action.label)}</Button></div>}
            </section>
          )}
        </>
      )}

      <Modal open={!!remove} onClose={() => setRemove(null)} title={t('Hapus draf?')} footer={<>
        <button type="button" className="button" onClick={() => setRemove(null)}>{t('Batal')}</button>
        <button type="button" className="button danger" disabled={busy} onClick={async () => {
          if (!remove) return;
          setBusy(true); setError('');
          try { await draftRequest('/drafts/' + remove.id, 'DELETE', {revision: remove.revision}); setRemove(null); router.reload({only: ['drafts']}); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
        }}>{t('Hapus')}</button></>}>
        <p>{t('Isian dan foto draf ini akan dihapus. Bukti transaksi yang sudah dikirim tetap disimpan.')}</p>
        {error && <p role="alert">{error}</p>}
      </Modal>
    </div>
  );
}
