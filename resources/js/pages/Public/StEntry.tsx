import {Head, Link} from '@inertiajs/react';
import PublicShell from './Shell';
import {PageHeading, Panel} from '../../components/UI';

export default function StEntry() {
    return <PublicShell endSession={false} trackingHref="/public/st/history"><Head title="Pengajuan Surat Tugas"/><div className="public-form">
        <PageHeading title="Pengajuan Surat Tugas" description="Ajukan perjalanan dinas dan pantau persetujuan hingga konfirmasi kas keluar."/>
        <Panel><div className="panel-body stack"><p>Siapkan NRP dan email yang tercatat pada data pegawai cabang.</p>
            <Link href="/public/st/new" className="button primary">Ajukan Surat Tugas</Link>
            <Link href="/public/st/history" className="button">Lacak Pengajuan</Link></div></Panel>
    </div></PublicShell>;
}
