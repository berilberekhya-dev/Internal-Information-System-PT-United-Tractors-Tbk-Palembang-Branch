import {Link, router} from '@inertiajs/react';
import {useLayoutEffect, type ReactNode} from 'react';
import BrandLogo from '../../components/BrandLogo';
import {SignInLink} from '../../components/PortalEntry';
import {publicScene} from './scene';
import './public.css';

export default function PublicShell({children, endSession = true, trackingHref = '/public/requests'}: {children: ReactNode; endSession?: boolean; trackingHref?:string}) {
    useLayoutEffect(() => {
        document.body.dataset.publicScene = 'true';
        return () => { delete document.body.dataset.publicScene; };
    }, []);

    return <div className="public-shell public-scene" style={publicScene}>
        <header className="public-top">
            <Link href="/" aria-label="Beranda UT Palembang"><BrandLogo inverse/></Link>
            <div className="public-top-actions">
                <Link href={trackingHref} className="public-track">Cek pengajuan saya</Link>
                {endSession ? <button type="button" className="button public-signin" onClick={() => router.post('/public/identity/end')}>Akhiri sesi</button> : <SignInLink className="button primary public-signin">Masuk</SignInLink>}
            </div>
        </header>
        <main className="public-content" id="main-content" scroll-region="">{children}</main>
    </div>;
}
