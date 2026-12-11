import {Head, Link, router} from '@inertiajs/react';
import {useRef, useState, type KeyboardEvent} from 'react';
import {EmptyState, Icon, InlineAlert, workItemTypes, type IconName, type WorkItemType} from '../components/portal';
import {PaginationLinks} from '../components/UI';
import {notificationText, t} from '../lib/i18n';
import {wibDate, wibDateTime, wibTime} from '../lib/format';
import {useNotifications} from '../lib/notification-context';
import type {Notification, Pagination} from '../types';

// Kotak masuk (spec 02): Perlu tindakan holds notifications whose work is still the viewer's turn and leaves when the work
// is done, not when it is read. Info holds the rest. Rows are grouped by WIB day. Opening a row marks it read after the page opens.
type Row = Notification & {type: WorkItemType | null; nomor: string | null; reminder: string | null};
type Props = {tab: 'tindakan' | 'info'; unread: boolean; counts: {tindakan: number; info: number}; records: Pagination<Row>; latestId: number};

const GROUPS = ['Hari ini', 'Kemarin', 'Minggu ini', 'Sebelumnya'] as const;
const wibDay = (value: Date) => new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit'}).format(value);

/** Hari ini, Kemarin, Minggu ini (the rest of this WIB week) or Sebelumnya. */
function groupOf(iso: string): (typeof GROUPS)[number] {
  const now = new Date();
  const day = wibDay(new Date(iso));
  if (day === wibDay(now)) return 'Hari ini';
  if (day === wibDay(new Date(now.getTime() - 86400000))) return 'Kemarin';
  const monday = new Date(now.getTime() - ((new Date(wibDay(now) + 'T00:00:00+07:00').getUTCDay() + 6) % 7) * 86400000);
  return day >= wibDay(monday) ? 'Minggu ini' : 'Sebelumnya';
}

const iconOf = (row: Row): IconName => (row.type ? workItemTypes[row.type].icon : 'info');

export default function Notifications({tab, unread, counts, records, latestId}: Props) {
  const {items, count, open, failed, refresh} = useNotifications();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const tabs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const hasNew = items.some((n) => n.id > latestId);
  const query = (next: {tab?: string; unread?: boolean}) => {
    const params = new URLSearchParams({tab: next.tab ?? tab});
    if (next.unread ?? unread) params.set('unread', '1');
    return '/kotak-masuk?' + params.toString();
  };
  const reload = () => router.reload({only: ['records', 'counts', 'latestId'], onStart: () => { setBusy(true); setError(false); }, onError: () => setError(true), onFinish: () => setBusy(false)});
  const move = (event: KeyboardEvent, current: 'tindakan' | 'info') => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 'tindakan' : event.key === 'End' ? 'info' : current === 'tindakan' ? 'info' : 'tindakan';
    tabs.current[next]?.focus();
    router.get(query({tab: next}), {}, {preserveScroll: true});
  };

  const grouped = GROUPS.map((label) => ({label, rows: records.data.filter((row) => groupOf(row.created_at) === label)})).filter((group) => group.rows.length > 0);
  const tabLabel = (key: 'tindakan' | 'info') => (key === 'tindakan' ? t('Perlu tindakan') : t('Info'));

  return (
    <div className="ut-page">
      <Head title={t('Kotak masuk')} />
      <div className="ut-page-head">
        <h1 className="ut-page-title">{t('Kotak masuk')}</h1>
        <p className="ut-page-lead">{count > 0 ? t(':count belum dibaca', {count}) : t('Semua sudah terbaca')}</p>
      </div>

      {hasNew && (
        <InlineAlert tone="info" title={t('Ada pemberitahuan baru. Halaman yang sedang kamu baca tetap dipertahankan.')} action={{label: t('Lihat terbaru'), href: query({})}} />
      )}
      {(failed || error) && <InlineAlert tone="error" title={t('Notifikasi belum dapat diperbarui.')} action={{label: t('Coba lagi'), onClick: reload}} />}

      <div className="ut-tabs" role="tablist" aria-label={t('Kotak masuk')}>
        {(['tindakan', 'info'] as const).map((key) => (
          <Link
            key={key} ref={(el) => { tabs.current[key] = el as HTMLAnchorElement | null; }} id={'tab-' + key} role="tab" href={query({tab: key})} preserveScroll
            className="ut-tab" aria-selected={tab === key} aria-controls="panel-kotak-masuk" tabIndex={tab === key ? 0 : -1} onKeyDown={(event) => move(event, key)}
          >
            {tabLabel(key)}<span className="ut-count" data-empty={counts[key] === 0 || undefined}>{counts[key]}<span className="ut-sr"> {t('pemberitahuan')}</span></span>
          </Link>
        ))}
      </div>

      <div id="panel-kotak-masuk" role="tabpanel" aria-labelledby={'tab-' + tab} tabIndex={0} className="ut-section">
        <div className="ut-toolbar">
          <Link className="ut-more" href={query({unread: !unread})} preserveScroll>{unread ? t('Tampilkan semua') : t('Hanya yang belum dibaca')}</Link>
          {tab === 'info' && count > 0 && (
            <button
              type="button" className="ut-button" data-variant="secondary" disabled={busy}
              onClick={() => router.post('/notifications/read-all', {through: latestId}, {preserveScroll: true, onStart: () => setBusy(true), onSuccess: () => { void refresh(); }, onError: () => setError(true), onFinish: () => setBusy(false)})}
            >{t('Tandai semua dibaca')}</button>
          )}
        </div>

        {records.data.length === 0 ? (
          <div className="ut-panel">
            <EmptyState
              icon="inbox"
              title={unread ? t('Semua sudah terbaca') : tab === 'tindakan' ? t('Tidak ada yang perlu kamu tindak lanjuti.') : t('Belum ada kabar baru.')}
              text={t('Pemberitahuan tentang pengajuan dan tugas kamu muncul di sini.')}
              action={{label: t('Buka Beranda'), href: '/beranda'}}
            />
          </div>
        ) : (
          <div className="notification-feed">
            {grouped.map((group) => (
              <section key={group.label} className="ut-section" aria-label={t(group.label)}>
                <h2 className="ut-group-label">{t(group.label)}</h2>
                <ul className="ut-list">
                  {group.rows.map((n) => (
                    <li key={n.id} className="ut-row ut-inbox-row" data-unread={n.read_at ? undefined : 'true'}>
                      <button type="button" className="ut-inbox-open" onClick={() => open(n)}>
                        <Icon name={iconOf(n)} />
                        <span className="ut-inbox-copy">
                          <span className="ut-row-title">{notificationText(n.payload, 'title')}</span>
                          <span className="ut-row-stage">{notificationText(n.payload, 'body')}</span>
                          {n.reminder && <span className="ut-row-stage">{t('Pengingat berikutnya')}: {wibDateTime(n.reminder)}</span>}
                        </span>
                        <span className="ut-inbox-meta">
                          {n.nomor && <span className="ut-row-ref">{n.nomor}</span>}
                          <time dateTime={n.created_at}>{group.label === 'Hari ini' ? wibTime(n.created_at) : wibDate(n.created_at)}</time>
                          {!n.read_at && <span className="ut-unread">{t('Belum dibaca')}</span>}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}

        {tab === 'tindakan' && <p className="ut-page-lead">{t('Pekerjaan keluar dari tab ini setelah tindakannya selesai, bukan setelah dibaca.')}</p>}
        {records.last_page > 1 && <PaginationLinks page={records} />}
      </div>
    </div>
  );
}
