import {Head, Link} from '@inertiajs/react';
import {ArrowRight, Search} from 'lucide-react';
import {useRef, useState, useEffect} from 'react';
import BrandLogo from '../../components/BrandLogo';
import ImageWithFallback from '../../components/ImageWithFallback';
import {SignInLink} from '../../components/PortalEntry';
import {t} from '../../lib/i18n';
import ServiceCarousel from './ServiceCarousel';
import ServiceHoneycomb from './ServiceHoneycomb';
import {publicScene} from './scene';
import {serviceArt, serviceIcon} from './service-art';
import './landing.css';

export type Services = Record<string, [string, string, string]>;

export default function Landing({services}: {services: Services}) {
    const [mobile, setMobile] = useState(() => matchMedia('(max-width: 759px)').matches);
    const [search, setSearch] = useState('');
    const [searchOpen, setSearchOpen] = useState(false);
    const searchInput = useRef<HTMLInputElement>(null);
    const query = search.trim().toLowerCase();
    const results = Object.entries(services).filter(([, [name]]) =>
        name.toLowerCase().includes(query) || t(name).toLowerCase().includes(query));
    const showResults = searchOpen && !!query;

    useEffect(() => {
        const query = matchMedia('(max-width: 759px)');
        const update = () => setMobile(query.matches);
        update();
        query.addEventListener('change', update);
        return () => query.removeEventListener('change', update);
    }, []);

    return <div className="public-landing public-scene" style={publicScene}>
        <Head title={t('Layanan UT Palembang')}/>
        <header className="landing-header">
            <a href="/" aria-label={t('Beranda UT Palembang')}><BrandLogo inverse/></a>
            <div className="landing-header-actions">
                <div className="landing-search" role="search" onBlur={event => {
                    if (!event.currentTarget.contains(event.relatedTarget)) setSearchOpen(false);
                }} onKeyDown={event => {
                    if (event.key === 'Escape') {
                        setSearch('');
                        setSearchOpen(false);
                        searchInput.current?.focus();
                    }
                }}>
                    <label className="landing-search-label">
                        <input ref={searchInput} type="search" aria-label={t('Cari layanan')} placeholder={t('Cari layanan')}
                            value={search} onFocus={() => setSearchOpen(true)}
                            onChange={event => { setSearch(event.target.value); setSearchOpen(true); }}/>
                        <Search aria-hidden="true" size={24}/>
                    </label>
                    {showResults && <div className="landing-search-results" aria-live="polite">
                        {results.length ? results.map(([key, [name, , art]]) => {
                            const Icon = serviceIcon(key);
                            return <Link href={'/public/services/'+key} key={key} onMouseDown={event => {
                                // WebKit can blur the search field before dispatching the result click.
                                if (event.button === 0 && document.activeElement === searchInput.current) event.preventDefault();
                            }}>
                                <ImageWithFallback src={serviceArt(art)} frameClassName="landing-search-art"
                                    fallback={<span className="public-service-glyph"><Icon/></span>}/>
                                <strong>{t(name)}</strong><ArrowRight size={18} aria-hidden="true"/>
                            </Link>;
                        }) : <p>{t('Tidak ada layanan yang cocok.')}</p>}
                    </div>}
                </div>
                <SignInLink className="landing-signin">Sign In</SignInLink>
            </div>
        </header>
        <main id="main-content" className="landing-main" tabIndex={-1}>
            <h1 className="sr-only">{t('Layanan UT Palembang')}</h1>
            {mobile ? <ServiceHoneycomb services={services}/> : <ServiceCarousel services={services}/>}
        </main>
        <footer className="landing-footer">
            <span className="landing-footer-line" aria-hidden="true"/>
            <span className="landing-wordmark">Moving as <b>one</b></span>
        </footer>
    </div>;
}
