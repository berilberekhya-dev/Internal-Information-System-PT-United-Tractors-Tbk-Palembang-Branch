import {Head,Link} from '@inertiajs/react';
import {PageHeading,Panel} from '../components/UI';
import {t} from '../lib/i18n';
export default function StEnrollment(){return <><Head title={t('Pengajuan Surat Tugas')}/><PageHeading title={t('Pengajuan Surat Tugas')}/><Panel><div className="panel-body stack">
    <p>{t('Akun ini belum terhubung dengan data pegawai terverifikasi. Hubungi pengelola data cabang untuk mencocokkan NRP, nama dan email.')}</p>
    <Link className="button" href="/public/services/surat-tugas">{t('Buka layanan dengan verifikasi email')}</Link></div></Panel></>;}
