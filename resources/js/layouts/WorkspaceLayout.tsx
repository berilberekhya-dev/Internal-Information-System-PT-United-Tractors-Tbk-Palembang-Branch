import {Link, router, usePage} from '@inertiajs/react';
import {useCallback, useEffect, useRef, useState, type ReactNode} from 'react';
import {flushSync} from 'react-dom';
import NotificationFeed from '../components/NotificationFeed';
import PageSkeleton from '../components/PageSkeleton';
import {Modal} from '../components/UI';
import {Icon, NavBar, type IconName, type NavItem} from '../components/portal';
import {initials} from '../lib/display';
import {getLocale, t} from '../lib/i18n';
import {NotificationContext} from '../lib/notification-context';
import {useNotificationWatch} from '../lib/notification-watch';
import {pageLoadFailed} from '../lib/page-load-status';
import {currentHref} from '../lib/legacy-paths';
import {rememberReturn, trackReturnContext} from '../lib/return-context';
import type {Notification, SharedProps} from '../types';

type NavPrimary = {key: string; label: string; icon: IconName; href?: string; current?: boolean};
type NavMore = {group: string; items: {label: string; icon: IconName; href: string}[]};
type Counts = {beranda: number; kotakMasuk: number};
type WorkspaceProps = SharedProps & {nav: {primary: NavPrimary[]; more: NavMore[]}; counts: Counts};

/**
 * The workspace frame (spec 01): the bingkai rail from 1024px, the phone header and bottom bar below it, one skip link,
 * landmarks, the two counts, the account menu and the Lainnya sheet. It also keeps what the old frame did besides drawing:
 * the notification feed and its arrivals, the navigation skeleton (DEC-066), network error recovery and the return context.
 * The navigation list comes from the server (PortalNav); nothing here decides who may see what.
 */
export default function WorkspaceLayout({children}: {children: ReactNode}) {
  const page = usePage<WorkspaceProps>();
  const {auth, flash, nav, counts: serverCounts} = page.props;
  const user = auth.user!;
  const pageUrl = page.url;

  const [counts, setCounts] = useState<Counts>(serverCounts);
  useEffect(() => setCounts(serverCounts), [serverCounts]);
  const [items, setItems] = useState<Notification[]>([]);
  const [failed, setFailed] = useState(false);
  const [readError, setReadError] = useState<Notification | null>(null);
  const [arrivals, setArrivals] = useState<Notification[]>([]);
  const [accountOpen, setAccountOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [pending, setPending] = useState<{href: string; slow: boolean; offset: number} | null>(null);
  const [navigationError, setNavigationError] = useState<{href?: string; notification?: Notification; scroll: number} | null>(null);
  const lastVisit = useRef({href: '', method: 'get', scroll: 0});
  const pendingNotification = useRef<Notification | null>(null);
  const main = useRef<HTMLElement>(null);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/notifications?per_page=10', {headers: {Accept: 'application/json'}});
      if (!response.ok) throw Error();
      const data = await response.json();
      setItems(data.items);
      if (data.counts) setCounts(data.counts);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  const read = useCallback(async (notification: Notification) => {
    const token = document.cookie.split('; ').find((row) => row.startsWith('XSRF-TOKEN='))?.split('=').slice(1).join('=') ?? '';
    router.flushAll();
    const response = await fetch('/notifications/' + notification.id + '/read', {method: 'POST', credentials: 'same-origin', headers: {'Content-Type': 'application/json', Accept: 'application/json', 'X-XSRF-TOKEN': decodeURIComponent(token)}, body: '{}'});
    if (!response.ok) throw Error(t('Tindakan belum berhasil. Muat ulang dan coba lagi.'));
    await refresh();
  }, [refresh]);

  const open = (notification: Notification) => {
    const href = currentHref(notification.payload.href);
    rememberReturn(user.id, href, location.pathname === '/kotak-masuk' ? location.href : '/kotak-masuk', true);
    pendingNotification.current = notification;
    router.visit(/^\/(vehicle-requests|cases|st\/tasks|feedback)\/\d+$/.test(href) ? href + '#next' : href, {
      onSuccess: (visited) => {
        pendingNotification.current = null;
        if (visited.component !== 'Error' && visited.component !== 'Login' && !pageLoadFailed(visited.component)
          && new URL(visited.url, location.origin).pathname === new URL(href, location.origin).pathname
          && (visited.props.auth as SharedProps['auth'] | undefined)?.user?.id === user.id) {
          void read(notification).catch(() => setReadError(notification));
        }
      },
    });
  };

  // The feed and both counts refresh every 15 seconds while the tab is visible.
  useEffect(() => {
    void refresh();
    const id = setInterval(() => { if (document.visibilityState === 'visible') void refresh(); }, 15000);
    const visible = () => { if (document.visibilityState === 'visible') void refresh(); };
    document.addEventListener('visibilitychange', visible);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', visible); };
  }, [refresh]);

  useNotificationWatch(user.id, (notification) => { setArrivals((list) => [notification, ...list].slice(0, 3)); void refresh(); }, open);
  useEffect(() => {
    if (!arrivals.length) return;
    const timer = setTimeout(() => setArrivals([]), 8000);
    return () => clearTimeout(timer);
  }, [arrivals]);
  useEffect(() => trackReturnContext(user.id), [user.id]);

  // A network failure on a visit keeps the page and offers a retry that restores the scroll position.
  useEffect(() => {
    const before = router.on('before', (event) => {
      lastVisit.current = {href: event.detail.visit.url.href, method: event.detail.visit.method, scroll: window.scrollY};
      if (pendingNotification.current && new URL(pendingNotification.current.payload.href, location.origin).href !== event.detail.visit.url.href) pendingNotification.current = null;
    });
    const network = router.on('networkError', () => {
      setNavigationError({href: lastVisit.current.method === 'get' ? lastVisit.current.href : undefined, notification: pendingNotification.current ?? undefined, scroll: lastVisit.current.scroll});
      return false;
    });
    const success = router.on('success', () => setNavigationError(null));
    return () => { before(); network(); success(); };
  }, []);

  // DEC-066: a visit moves the active destination at once; after 300 ms the content area shows the destination's shape.
  // The old page stays mounted (hidden) so a failed visit keeps its state.
  useEffect(() => {
    let timer = 0;
    let active = '';
    const release = () => { const element = document.getElementById('main-content'); if (element) element.style.minHeight = ''; };
    const start = router.on('start', ({detail: {visit}}) => {
      if (visit.method !== 'get' || visit.async || visit.prefetch || visit.only.length || visit.url.pathname === location.pathname) return;
      window.clearTimeout(timer);
      active = visit.id;
      setPending({href: visit.url.pathname + visit.url.search, slow: false, offset: 0});
      timer = window.setTimeout(() => {
        const element = document.getElementById('main-content');
        if (!element) return;
        const header = Math.max(0, document.querySelector('.ut-appbar')?.getBoundingClientRect().bottom ?? 0);
        element.style.minHeight = element.offsetHeight + 'px';
        setPending((current) => current && {...current, slow: true, offset: Math.max(0, Math.round(header - element.getBoundingClientRect().top))});
      }, 300);
    });
    const finish = router.on('finish', ({detail: {visit}}) => {
      if (visit.id !== active) return;
      window.clearTimeout(timer);
      active = '';
      setPending(null);
      requestAnimationFrame(() => requestAnimationFrame(release));
    });
    return () => { start(); finish(); window.clearTimeout(timer); release(); };
  }, []);

  // A fast retry can navigate before Inertia's debounced scroll save runs; Back renders the recovery position.
  useEffect(() => {
    const saved = router.restore('portal:recovery-scroll') as {href: string; top: number; left: number} | null | undefined;
    if (!saved || saved.href !== location.href) return;
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => { window.scrollTo(saved.left, saved.top); router.remember(null, 'portal:recovery-scroll'); }); });
    return () => cancelAnimationFrame(frame);
  }, [pageUrl]);

  // After a visit, focus moves to the page title and the new title is announced (WCAG 2.4.3). Partial reloads, polls and
  // same-page visits keep focus where it is; scroll restoration is never fought (preventScroll).
  const lastPath = useRef(pageUrl.split('?')[0]);
  useEffect(() => {
    const path = pageUrl.split('?')[0];
    if (path === lastPath.current) return;
    lastPath.current = path;
    const frame = requestAnimationFrame(() => {
      const target = main.current?.querySelector<HTMLElement>('h1') ?? main.current;
      if (!target) return;
      if (target.tabIndex < 0 || target === main.current) target.focus({preventScroll: true});
      else { target.setAttribute('tabindex', '-1'); target.focus({preventScroll: true}); }
    });
    return () => cancelAnimationFrame(frame);
  }, [pageUrl]);

  const items5: NavItem[] = nav.primary.map((entry) => {
    const base = {label: entry.label, icon: entry.icon};
    if (entry.key === 'lainnya') return {...base, onSelect: () => setMoreOpen(true), expanded: moreOpen};
    const count = entry.key === 'beranda' ? counts.beranda : entry.key === 'kotak' ? counts.kotakMasuk : undefined;
    return {...base, href: entry.href, current: entry.current, count, countLabel: entry.key === 'beranda' ? t('perlu tindakan') : entry.key === 'kotak' ? t('belum dibaca') : undefined};
  });
  const hasMoreItem = nav.primary.some((entry) => entry.key === 'lainnya');
  const accountButton = (variant: 'bar' | 'rail') => (
    <button type="button" className="ut-account" aria-haspopup="dialog" aria-expanded={accountOpen} onClick={() => setAccountOpen(true)} aria-label={t('Akun') + ': ' + user.name + (user.department ? ' · ' + user.department : '')}>
      <span className="ut-avatar" data-initials={initials(user.name)} aria-hidden="true" />
      {variant === 'bar' && <span className="ut-account-name">{user.name}</span>}
    </button>
  );

  return (
    <NotificationContext.Provider value={{items, count: counts.kotakMasuk, refresh, read, open, failed}}>
      <div className="ut-root ut-app" data-layout="workspace">
        <a className="ut-skip" href="#main-content">{t('Langsung ke konten')}</a>
        <div className="ut-rail">
          <NavBar
            shape="rail"
            items={items5}
            top={<div className="ut-rail-top"><img src="/branding/ut-icon.png" width="40" height="40" alt={t('Portal UT Palembang')} /></div>}
            bottom={<div className="ut-rail-bottom">{accountButton('rail')}</div>}
          />
        </div>
        <div className="ut-body">
          <header className="ut-appbar">
            <Link className="ut-appbar-brand" href="/beranda"><img src="/branding/ut-icon.png" width="32" height="32" alt="" /><span>{t('Portal UT Palembang')}</span></Link>
            {accountButton('bar')}
          </header>
          <main id="main-content" ref={main} tabIndex={-1} className={'ut-main' + (pending?.slow ? ' is-navigating' : '')} aria-busy={pending?.slow || undefined}>
            {pending?.slow && <PageSkeleton href={pending.href} offset={pending.offset} />}
            <div className="ut-toasts">
              {navigationError && (
                <div className="toast warning navigation-error" role="alert">
                  <span>{navigationError.href ? t('Halaman belum terbuka. Periksa koneksi lalu coba lagi.') : t('Tindakan belum dapat dikonfirmasi. Periksa koneksi dan coba lagi dari halaman ini.')}</span>
                  {navigationError.href && <button className="button" onClick={() => {
                    const retry = navigationError;
                    router.remember({href: location.href, top: retry.scroll, left: window.scrollX}, 'portal:recovery-scroll');
                    flushSync(() => setNavigationError(null));
                    window.scrollTo(0, retry.scroll);
                    if (retry.notification) open(retry.notification); else router.visit(retry.href!);
                  }}>{t('Coba lagi')}</button>}
                  <button className="button" onClick={() => setNavigationError(null)}>{t('Tutup')}</button>
                </div>
              )}
              {flash.success && <div className="toast success" role="status">{flash.success}</div>}
              {flash.warning && <div className="toast warning" role="alert">{flash.warning}</div>}
              {readError && (
                <div className="inline-warning" role="status">{t('Halaman terbuka, tetapi status dibaca belum tersimpan.')}
                  <button className="button" onClick={() => void read(readError).then(() => setReadError(null)).catch(() => undefined)}>{t('Coba lagi')}</button>
                  <button className="text-button" onClick={() => setReadError(null)}>{t('Tutup')}</button>
                </div>
              )}
              {arrivals.length > 0 && (
                <aside className="notification-arrivals" aria-live="polite" aria-label={t('Notifikasi baru')}>
                  <NotificationFeed items={arrivals} onOpen={(notification) => { setArrivals([]); open(notification); }} />
                  <button className="text-button" onClick={() => setArrivals([])}>{t('Tutup')}</button>
                </aside>
              )}
            </div>
            {children}
          </main>
        </div>
        <div className="ut-bottombar"><NavBar shape="bottom" items={items5} /></div>

        <Modal open={accountOpen} onClose={() => setAccountOpen(false)} title={t('Akun')} guardChanges={false}>
          {accountOpen && (
            <div className="ut-menu">
              <div className="ut-menu-who"><strong>{user.name}</strong><span>{user.department ?? t('Cabang')} · {user.role_name}</span></div>
              {!hasMoreItem && nav.more.map((group) => (
                <div key={group.group} className="ut-menu">
                  <p className="ut-page-lead">{t(group.group)}</p>
                  {group.items.map((item) => <Link key={item.label} className="ut-menu-link" href={item.href} onClick={() => setAccountOpen(false)}><Icon name={item.icon} />{t(item.label)}</Link>)}
                </div>
              ))}
              <Link className="ut-menu-link" href="/pengaturan" onClick={() => setAccountOpen(false)}><Icon name="settings-2" />{t('Pengaturan')}</Link>
              <Link className="ut-menu-link" href="/profile" onClick={() => setAccountOpen(false)}><Icon name="circle-check" />{t('Profil dan keamanan')}</Link>
              <Link className="ut-menu-link" href="/bantuan" onClick={() => setAccountOpen(false)}><Icon name="circle-help" />{t('Bantuan')}</Link>
              <button type="button" className="ut-menu-link" onClick={() => router.post('/logout')}><Icon name="log-out" />{getLocale() === 'en' ? t('Keluar akun') : 'Keluar'}</button>
            </div>
          )}
        </Modal>
        <Modal open={moreOpen} onClose={() => setMoreOpen(false)} title={t('Lainnya')} guardChanges={false}>
          {moreOpen && nav.more.map((group) => (
            <div key={group.group} className="ut-menu">
              <p className="ut-page-lead">{t(group.group)}</p>
              {group.items.map((item) => <Link key={item.label} className="ut-menu-link" href={item.href} onClick={() => setMoreOpen(false)}><Icon name={item.icon} />{t(item.label)}</Link>)}
            </div>
          ))}
        </Modal>
      </div>
    </NotificationContext.Provider>
  );
}
