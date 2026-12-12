import {Link, router} from '@inertiajs/react';
import {useLayoutEffect, useState, type ReactNode} from 'react';
import BrandLogo from '../../components/BrandLogo';
import {Modal} from '../../components/UI';
import {t} from '../../lib/i18n';
import {SignInLink} from '../../components/PortalEntry';
import {publicScene} from './scene';
import './public.css';

export default function PublicShell({children, endSession = true, trackingHref = '/public/requests'}: {children: ReactNode; endSession?: boolean; trackingHref?:string}) {
    const [help, setHelp] = useState(false);
    useLayoutEffect(() => {
        document.body.dataset.publicScene = 'true';
        return () => { delete document.body.dataset.publicScene; };
    }, []);

    return <div className="public-shell public-scene" style={publicScene}>
        <header className="public-top">
            <Link href="/" aria-label="Beranda UT Palembang"><BrandLogo inverse/></Link>
            <div className="public-top-actions">
                <Link href={trackingHref} className="public-track">{t('Lacak pengajuan')}</Link>
                {endSession ? <button type="button" className="button public-signin" onClick={() => router.post('/public/identity/end')}>Akhiri sesi</button> : <SignInLink className="button primary public-signin">Masuk</SignInLink>}
            </div>
        </header>
        <main className="public-content" id="main-content" scroll-region="">{children}</main>
        {/* Help sits in the same place on every public page (WCAG 3.2.6). */}
        <footer className="public-foot"><button type="button" className="public-help" onClick={() => setHelp(true)}>{t('Bantuan')}</button></footer>
        <Modal open={help} onClose={() => setHelp(false)} title={t('Bantuan')} guardChanges={false} footer={<button type="button" className="button" onClick={() => setHelp(false)}>{t('Tutup')}</button>}>
            <p>{t('Kode email berlaku 10 menit dan bisa dicoba 5 kali. Belum masuk? Cek folder spam, lalu minta kode baru.')}</p>
            <p>{t('Lacak pengajuan memakai email yang sama dengan saat mengirim.')}</p>
            <p>{t('Surat Tugas hanya untuk pegawai di direktori cabang. Kalau data kamu tidak ditemukan, hubungi admin cabang.')}</p>
        </Modal>
    </div>;
}
