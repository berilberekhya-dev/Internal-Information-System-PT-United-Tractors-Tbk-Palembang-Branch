import {Head, Link} from '@inertiajs/react';
import {useState, type CSSProperties, type PointerEvent} from 'react';
import BrandLogo from '../../components/BrandLogo';
import ImageWithFallback from '../../components/ImageWithFallback';
import {SignInLink} from '../../components/PortalEntry';
import {Button} from '../../components/portal';
import {t} from '../../lib/i18n';
import type {Services} from './Landing';
import {serviceArt, serviceArtWebp, serviceIcon} from './service-art';
import './landing-play.css';

// What a visitor might be thinking, and the service that answers it: the chips are a picker the truck acts out.
const NEEDS: [string, string][] = [
    ['it', 'Laptop atau jaringan bermasalah'], ['vehicle', 'Mau pinjam kendaraan'], ['surat-tugas', 'Dinas ke luar kota'],
    ['finding', 'Ada temuan di area kerja'], ['feedback', 'Portal ini perlu diperbaiki'],
];

/** The same five services as the carousel front page, as a small playground (DEC-080): pick what is on your mind and the truck drives to the right service. */
export default function LandingPlay({services}: {services: Services}) {
    const keys = Object.keys(services);
    const [need, setNeed] = useState<string | null>(null);
    const at = need ? Math.max(0, keys.indexOf(need)) : 0;
    const tilt = (event: PointerEvent<HTMLElement>) => {
        if (event.pointerType === 'touch') return;
        const box = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty('--tx', String(((event.clientX - box.left) / box.width - 0.5) * 2));
        event.currentTarget.style.setProperty('--ty', String(((event.clientY - box.top) / box.height - 0.5) * 2));
    };
    const settle = (event: PointerEvent<HTMLElement>) => { event.currentTarget.style.removeProperty('--tx'); event.currentTarget.style.removeProperty('--ty'); };
    return <div className="play">
        <Head title={t('Layanan UT Palembang')}/>
        <header className="play-bar">
            <a href="/" aria-label={t('Beranda UT Palembang')}><BrandLogo/></a>
            <div className="play-bar-actions">
                <Link className="play-link" href="/public/requests">{t('Lacak pengajuan')}</Link>
                <SignInLink className="play-link">{t('Masuk')}</SignInLink>
            </div>
        </header>
        <main id="main-content" className="play-main" tabIndex={-1}>
            <div className="play-intro"><h1 className="play-title">{t('Layanan UT Palembang')}</h1>
                <p className="play-lead">{t('Ajukan layanan cabang tanpa masuk akun, lalu pantau statusnya.')}</p></div>
            <section aria-labelledby="play-need"><h2 id="play-need" className="play-question">{t('Apa yang ada di pikiranmu?')}</h2>
                <div className="play-chips">{NEEDS.filter(([key]) => services[key]).map(([key, text]) =>
                    <button type="button" key={key} className="play-chip" aria-pressed={need === key} onClick={() => setNeed(need === key ? null : key)}>{t(text)}</button>)}</div>
                <p className="play-answer" role="status">{need ? t('Cocok untuk kamu: :name', {name: t(services[need][0])}) : t('Pilih yang paling mirip, atau langsung buka layanannya di bawah.')}</p>
                {need && <Button variant="primary" href={'/public/services/' + need}>{t('Buka :name', {name: t(services[need][0])})}</Button>}</section>
            <div className="play-yard">
                <div className="play-road" aria-hidden="true" style={{'--at': at, '--stops': keys.length} as CSSProperties}><span className="play-truck"><span className="play-truck-body"/></span></div>
                <ul className="play-tiles" style={{'--stops': keys.length} as CSSProperties}>{keys.map(key => {
                    const [name, line, art] = services[key];
                    const Glyph = serviceIcon(key);
                    return <li key={key}><Link className="play-tile" href={'/public/services/' + key} data-hot={need === key ? 'true' : undefined} onPointerMove={tilt} onPointerLeave={settle}>
                        <ImageWithFallback src={serviceArt(art)} webp={serviceArtWebp(art)} frameClassName="play-art" fallback={<span className="play-glyph"><Glyph aria-hidden="true"/></span>}/>
                        <strong>{t(name)}</strong><span className="play-line">{t(line)}</span></Link></li>;
                })}</ul>
            </div>
        </main>
        <footer className="play-foot"><Link className="play-link" href="/">{t('Kembali ke tampilan biasa')}</Link></footer>
    </div>;
}
