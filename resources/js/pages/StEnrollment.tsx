import {Head,Link} from '@inertiajs/react';
import {PageHeading,Panel} from '../components/UI';
export default function StEnrollment(){return <><Head title="Pengajuan Surat Tugas"/><PageHeading title="Pengajuan Surat Tugas"/><Panel><div className="panel-body stack">
    <p>Akun ini belum terhubung dengan data pegawai terverifikasi. Hubungi pengelola data cabang untuk mencocokkan NRP, nama dan email.</p>
    <Link className="button" href="/public/services/surat-tugas">Buka layanan dengan verifikasi email</Link></div></Panel></>;}
