import {useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode} from 'react';
import {Link} from '@inertiajs/react';
import BrandLogo from './BrandLogo';
import {t} from '../lib/i18n';

// DEC-066: a short brand moment instead of a fixed 3.65 s wait.
const holdFor = 900;
const revealFor = 320;
const seenKey = 'ut-intro-seen-at';
const seenFor = 12 * 60 * 60 * 1000;

/** Front door only (app.tsx): at most once per 12 hours per browser and never with reduced motion. */
export function shouldPlayIntro(): boolean {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    try {
        const seen = Number(localStorage.getItem(seenKey));
        if (seen && Date.now() - seen < seenFor) return false;
        localStorage.setItem(seenKey, String(Date.now()));
    } catch { /* Storage is optional; the intro is short enough to replay. */ }
    return true;
}

export function SignInLink({children, className, label}: {children: ReactNode; className: string; label?: string}) {
    return <Link href="/login" className={className} aria-label={label}>{children}</Link>;
}

/** Brand composition shared with the server boot screen in app.blade.php. */
function BrandMoment() {
    return <div className="entry-content">
        <div className="entry-brand">
            <div className="entry-mark">
                <svg className="entry-ring" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
                    <circle className="entry-ring-track" cx="50" cy="50" r="47"/>
                    <circle className="entry-ring-sweep" cx="50" cy="50" r="47" pathLength="100"/>
                </svg>
                <span className="entry-emblem" aria-hidden="true"><BrandLogo variant="mark"/></span>
            </div>
            <div className="entry-wordmark">
                <strong>UNITED TRACTORS</strong>
                <span>member of <b>ASTRA</b></span>
            </div>
        </div>
        <p className="entry-tagline">Terbang Melesat, Lanjakke Nian!</p>
        <p className="sr-only" role="status">{t('Menyiapkan ruang kerja')}</p>
    </div>;
}

export default function PortalEntry({playOnLoad, children}: {playOnLoad: boolean; children: ReactNode}) {
    const [phase, setPhase] = useState<'playing'|'revealing'|null>(() => playOnLoad ? 'playing' : null);
    const backdrop = useRef<HTMLElement>(null);
    const target = useRef<HTMLDivElement>(null);
    const restoreFocus = useRef(false);
    const blocking = phase === 'playing';
    const reveal = useCallback(() => setPhase(current => current === 'playing' ? 'revealing' : current), []);

    useLayoutEffect(() => {
        if (!blocking) return;
        restoreFocus.current = true;
        backdrop.current?.focus({preventScroll: true});
    }, [blocking]);

    useEffect(() => {
        if (phase === 'playing') {
            const timer = window.setTimeout(reveal, holdFor);
            window.addEventListener('keydown', reveal);
            return () => {
                window.clearTimeout(timer);
                window.removeEventListener('keydown', reveal);
            };
        }
        if (phase === 'revealing') {
            const timer = window.setTimeout(() => setPhase(null), revealFor);
            return () => window.clearTimeout(timer);
        }
    }, [phase, reveal]);

    // The page becomes usable as soon as the reveal starts; focus moves to the main content.
    useLayoutEffect(() => {
        if (blocking || !restoreFocus.current) return;
        restoreFocus.current = false;
        const main = target.current?.querySelector<HTMLElement>('main');
        if (!main) return;
        if (!main.hasAttribute('tabindex')) main.tabIndex = -1;
        main.focus({preventScroll: true});
    }, [blocking]);

    return <>
        <div ref={target} inert={blocking} aria-hidden={blocking || undefined}>{children}</div>
        {phase && <section className={'portal-entry-intro' + (phase === 'revealing' ? ' is-revealing' : '')}
            aria-label={t('Menyiapkan ruang kerja')} tabIndex={-1} ref={backdrop} onPointerDown={reveal}>
            <BrandMoment/>
        </section>}
    </>;
}
