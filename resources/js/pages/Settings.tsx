import {Head,Link} from '@inertiajs/react';
import {ChevronRight,UserRound} from 'lucide-react';
import {PageHeading,Panel} from '../components/UI';
import LaptopNotifications from '../components/LaptopNotifications';
import {PreferenceControls} from '../components/Preferences';
import {t} from '../lib/i18n';

export default function Settings(){
 return <div className="settings-page"><Head title={t('Pengaturan')}/><PageHeading title={t('Pengaturan')} description={t('Sesuaikan portal agar nyaman untuk Anda.')}/><Panel title={t('Personalisasi')}><div className="panel-body settings-personalization"><p className="muted">{t('Pilih tema, bahasa, dan ukuran teks. Pengaturan disimpan untuk akun Anda.')}</p><PreferenceControls full/></div></Panel><Panel title={t('Notifikasi laptop')}><LaptopNotifications/></Panel><Link className="settings-profile-link" href="/profile"><UserRound size={22}/><div><strong>{t('Profil & keamanan')}</strong><p>{t('Lihat identitas, ubah lokasi kerja atau password akun.')}</p></div><ChevronRight size={20}/></Link></div>;
}
