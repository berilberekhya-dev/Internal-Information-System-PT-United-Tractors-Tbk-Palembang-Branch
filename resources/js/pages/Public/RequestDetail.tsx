import {Head, Link, useForm, usePage} from '@inertiajs/react';
import {useRef} from 'react';
import {askAction} from '../../components/ActionDialogs';
import ExitProof from '../../components/ExitProof';
import FeedbackPhotos from '../../components/FeedbackPhotos';
import {Badge, Errors, Evidence, Field, PageHeading, Panel} from '../../components/UI';
import {caseStage, date} from '../../lib/display';
import {uuid} from '../../lib/uuid';
import {t} from '../../lib/i18n';
import type {Attachment, SharedProps} from '../../types';
import {reference, type Service} from './request-labels';
import PublicShell from './Shell';

type RecordDetail = {
    id: number; status: string; created_at: string; title: string; attachments: Attachment[];
    description?: string; resolution?: string; stage?: string; location?: string; device_type?: string; device_type_other?: string;
    expected_result?: string; comments?: {id: number; body: string; author: string; created_at: string; attachments: Attachment[]}[];
    plate?: string; vehicleName?: string; inspection_on?: string; decision_reason?: string; permit_revocation_reason?: string;
    refreshable?: boolean; cancellable?: boolean; permitted?: boolean;
};

// DEC-068: the guest sees where the request is (Terkirim → Ditinjau → Selesai), not only a badge.
function progressStep(kind: Service, record: RecordDetail) {
    if (kind === 'vehicle') return ['pending', 'stale', 'held'].includes(record.status) ? 0 : 2;
    if (kind === 'feedback') return record.status === 'closed' ? 2 : record.status === 'backlog' ? 0 : 1;
    return record.status === 'close' ? 2 : record.stage === 'assigned' ? 0 : 1;
}

export default function RequestDetail({kind, service, record}: {kind: Service; service: string; record: RecordDetail}) {
    const ref = reference(kind, record.id);
    const flash = usePage<SharedProps>().props.flash;
    const feedbackKey = useRef(uuid());
    const action = useForm({accepted: false, reason: '', body: '', photos: [] as File[], submission_key: feedbackKey.current});
    const vehicleUrl = '/public/vehicles/requests/'+record.id;
    const accept = async (accepted: boolean) => {
        const reason = await askAction({
            title: accepted ? 'Terima hasil pekerjaan?' : 'Minta pengerjaan ulang?',
            body: accepted ? 'Laporan akan ditutup setelah hasil diterima.' : 'Tulis bagian yang masih perlu dikerjakan.',
            reason: !accepted,
        });
        if (reason === null) return;
        action.transform(() => ({accepted, reason}));
        action.post('/public/cases/'+record.id+'/verify');
    };
    const sendComment = () => {
        action.transform(data => ({...data, submission_key: feedbackKey.current}));
        action.post('/public/feedback/'+record.id+'/comments', {forceFormData: true, onSuccess: () => {
            feedbackKey.current = uuid();
            action.reset('body', 'photos');
        }});
    };
    const cancel = async () => {
        if (await askAction({title:'Batalkan pengajuan kendaraan?', body:'Catatan pengajuan akan tetap tersedia.'}) === null) return;
        action.transform(() => ({}));
        action.post(vehicleUrl+'/cancel');
    };

    return <PublicShell>
        <Head title={ref+' · '+service}/>
        <Link className="text-link" href={'/public/requests?kind='+kind}>← Pengajuan saya</Link>
        <PageHeading title={record.plate ? record.plate+' · '+record.vehicleName : record.title} description={ref+' · '+service} action={<Badge value={record.status}/>}/>
        <div className="public-form stack">
            {flash?.success && <p role="status" className="public-success">{flash.success} <strong>{ref}</strong></p>}
            <ol className="request-progress" aria-label={t('Kemajuan pengajuan')}>{['Terkirim', 'Ditinjau', 'Selesai'].map((label, index) => {
                const step = progressStep(kind, record);
                return <li key={label} data-state={index < step ? 'done' : index === step ? 'current' : 'next'} aria-current={index === step ? 'step' : undefined}><span aria-hidden="true"/>{t(label)}</li>;
            })}</ol>
            <Errors errors={action.errors}/>
            <Panel title="Rincian pengajuan"><div className="panel-body stack">
                {record.stage && <strong>{caseStage(record.stage)}</strong>}
                <small>{date(record.created_at)}</small>
                <p className="preline">{record.description || record.title}</p>
                {record.location && <p>Lokasi · {record.location}</p>}
                {record.device_type && <p>Perangkat · {record.device_type_other || record.device_type}</p>}
                {record.inspection_on && <p>Pemeriksaan · {date(record.inspection_on, false)}</p>}
                {record.decision_reason && <p className="inline-warning">{record.decision_reason}</p>}
                {record.permit_revocation_reason && <p className="inline-warning">{record.permit_revocation_reason}</p>}
                {record.expected_result && <p className="preline"><strong>Hasil yang diharapkan</strong><br/>{record.expected_result}</p>}
                {record.attachments.length > 0 && <Evidence items={record.attachments} base="/public/attachments"/>}
            </div></Panel>
            {record.resolution && <Panel title="Hasil pekerjaan"><div className="panel-body stack">
                <p className="preline">{record.resolution}</p>
                {record.stage==='awaiting_verification' && <div className="public-section-tabs">
                    <button type="button" className="button primary" disabled={action.processing} onClick={() => void accept(true)}>Terima hasil</button>
                    <button type="button" className="button" disabled={action.processing} onClick={() => void accept(false)}>Minta pengerjaan ulang</button>
                </div>}
            </div></Panel>}
            {kind==='vehicle' && <div className="public-section-tabs">
                {record.refreshable && <Link href={vehicleUrl+'/refresh'} className="button">Perbarui pemeriksaan</Link>}
                {record.permitted && <ExitProof requestId={record.id} endpoint={vehicleUrl+'/proof'}/>}
                {record.cancellable && <button type="button" className="button" disabled={action.processing} onClick={() => void cancel()}>Batalkan pengajuan</button>}
            </div>}
            {kind==='feedback' && <Panel title="Diskusi"><div className="panel-body stack">
                {record.comments?.map(comment => <article className="feedback-comment" key={comment.id}>
                    <strong>{comment.author}</strong><small> · {date(comment.created_at)}</small><p className="preline">{comment.body}</p>
                    {comment.attachments.length > 0 && <Evidence items={comment.attachments} base="/public/attachments"/>}
                </article>)}
                <form className="stack" onSubmit={event => {event.preventDefault(); sendComment();}}>
                    <Field label="Komentar" name="body" error={action.errors.body} required><textarea required maxLength={5000} value={action.data.body} onChange={event => action.setData('body', event.target.value)}/></Field>
                    <FeedbackPhotos files={action.data.photos} onChange={files => action.setData('photos', files)}/>
                    <button className="button primary" disabled={action.processing}>Kirim komentar</button>
                </form>
            </div></Panel>}
        </div>
    </PublicShell>;
}
