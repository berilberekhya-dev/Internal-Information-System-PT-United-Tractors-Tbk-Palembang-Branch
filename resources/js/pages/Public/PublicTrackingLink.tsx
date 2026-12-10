import {Link} from '@inertiajs/react';
import {t} from '../../lib/i18n';

export function PublicTrackingLink() {
    return <Link href="/public/requests" className="public-track-link"><span>{t('Mau cek pengajuan kamu?')} <u>{t('Klik di sini')}</u></span></Link>;
}
