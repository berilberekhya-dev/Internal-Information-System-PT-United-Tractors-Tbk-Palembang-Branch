import {t} from '../../lib/i18n';
import {Head, Link} from '@inertiajs/react';
import {ArrowRight} from 'lucide-react';
import {Empty, PageHeading, Panel} from '../../components/UI';
import PublicShell from './Shell';

export default function PublicVehicles({vehicles}: {vehicles: {id: number; plate: string; name: string}[]}) {
    return <PublicShell>
        <Head title="Pinjam Kendaraan"/>
        <Link className="text-link" href="/">← Layanan</Link>
        <PageHeading title="Pinjam Kendaraan" description="Pilih kendaraan bersama untuk memulai pemeriksaan."/>
        {vehicles.length ? <div className="form-grid">{vehicles.map(vehicle => <Panel key={vehicle.id} title={vehicle.plate}>
            <div className="panel-body stack"><p>{vehicle.name}</p><Link href={'/public/vehicles/'+vehicle.id+'/request'} className="button primary">Ajukan <ArrowRight size={17}/></Link></div>
        </Panel>)}</div> : <Empty title={t("Belum ada kendaraan tersedia")} body={t("Coba lagi nanti atau hubungi General Affairs.")}/>}
    </PublicShell>;
}
