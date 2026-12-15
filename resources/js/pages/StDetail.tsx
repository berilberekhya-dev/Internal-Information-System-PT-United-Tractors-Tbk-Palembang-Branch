import {Head,Link,router,usePoll} from '@inertiajs/react';
import {useRef,useState} from 'react';
import {uuid} from '../lib/uuid';
import {Badge,Panel,PageHeading} from '../components/UI';
import RecordSummary from '../components/RecordSummary';
import {date,hours,label,money,role,scope,time,days,type Mode,type StRecord} from '../lib/st';
import {t} from '../lib/i18n';
import {wibDateTime} from '../lib/format';
import {ApprovalRoute,Button,Field,ReasonDialog,type ApprovalStep,type StepState} from '../components/portal';
import {LetterView} from '../alternatives/StLetter';
import {useAlternative} from '../alternatives/useAlternative';

type Event={kind:string;actor_name:string|null;note:string|null;external_reference:string|null;created_at:string};
type Delivery={title:string;state:string;attempts:number;created_at:string;attempted_at:string|null;delivered_at:string|null};
type Props={nomor?:string|null;record:StRecord;mode:Mode;actorId:number|null;events:Event[];deliveries:Delivery[];monitor:{days:number;tier:number;interval:number;window:{open:string;close:string};next:string|null}|null;guest?:boolean};

// The tracker of a request (spec 03): submission, each approval step, then the three milestones. The server's "pending" is the stop the
// request is at, "waiting" is still ahead and "not_reached" is ahead of a rejection.
const stopState=(status:string):StepState=>status==='approved'?'approved':status==='pending'?'active':status==='rejected'?'rejected':status==='not_reached'?'not-reached':'upcoming';
function tracker(r:StRecord,events:Event[],actorId:number|null,mode:Mode):ApprovalStep[]{
    const stop=(label:string,state:StepState,time?:string,reason?:string):ApprovalStep=>({role:'',person:'',label,state,time,reason});
    const steps:ApprovalStep[]=[stop(t('Pengajuan diterima'),'approved',wibDateTime(r.submitted_at))];
    for(const s of r.steps){
        const state=stopState(s.status),wait=s.activated_at?t(':n jam menunggu',{n:hours(s.activated_at,s.decided_at)}):'';
        const time=state==='approved'?t('Disetujui :time',{time:wibDateTime(s.decided_at!)})+(wait?' · '+wait:''):state==='rejected'?t('Ditolak :time',{time:wibDateTime(s.decided_at!)}):state==='active'?t('Menunggu persetujuan sejak :time',{time:wibDateTime(s.activated_at!)}):state==='not-reached'?t('Tidak dilanjutkan'):t('Belum sampai tahap ini');
        steps.push({role:role(s.role),person:s.decider_name||s.assigned_name||'',state,time,reason:s.note??undefined,mine:state==='active'&&mode==='approver'&&s.user_id===actorId});
    }
    const rejected=r.approval==='rejected',pending=r.approval==='pending';
    const processed=events.find(e=>e.kind==='processed'),completed=events.find(e=>e.kind==='completed');
    const ahead=(time:string):[StepState,string]=>rejected?['not-reached',t('Tidak dilanjutkan')]:pending?['upcoming',t('Menunggu persetujuan akhir')]:['upcoming',time];
    const [s1,t1]=processed?['approved' as StepState,wibDateTime(processed.created_at)+(processed.actor_name?' · '+processed.actor_name:'')]:r.execution==='ready'?['active' as StepState,t('Menunggu Cashier')]:ahead(t('Belum sampai tahap ini'));
    const [s2,t2]=completed?['approved' as StepState,wibDateTime(completed.created_at)+(completed.actor_name?' · '+completed.actor_name:'')]:r.execution==='awaiting_cashout'?['active' as StepState,t('Menunggu Cashier')]:ahead(t('Belum sampai tahap ini'));
    const [s3,t3]=r.execution==='completed'?['approved' as StepState,wibDateTime((completed??processed)!.created_at)]:ahead(t('Belum sampai tahap ini'));
    steps.push(stop(t('ST diproses di aplikasi internal'),s1,t1,processed?.external_reference?t('Referensi eksternal')+' · '+processed.external_reference:undefined),stop(t('Kas keluar'),s2,t2),stop(t('Administrasi selesai'),s3,t3));
    return steps;
}

export default function StDetail({nomor,record:r,mode,actorId,events,deliveries,monitor,guest=false}:Props){
    const base=scope(guest,mode), task='/st/tasks/'+r.id;
    const active=r.steps.find(s=>s.status==='pending'),cashier=mode==='cashier',mine=mode==='mine';
    usePoll(15000,{only:['record','events','deliveries','monitor']});
    const letter=useAlternative('surat',true);
    // Setujui and Tolak open a sheet (spec 03): the consequence first, then the optional note or the written reason. One key per intent, so a
    // decision sent again after a missed answer is recorded once (DEC-076).
    const [sheet,setSheet]=useState<'approved'|'rejected'|null>(null);
    const decisionKey=useRef(uuid());
    const next=active?r.steps[r.steps.findIndex(s=>s.id===active.id)+1]:undefined;   // steps arrive in order
    const nextLabel=next?role(next.role):'Cashier';
    const ref=nomor||r.reference;
    const send=(decision:'approved'|'rejected',note:string)=>new Promise<void>((resolve,reject)=>{
        router.post(task+'/decision',{decision,step:active!.id,note,confirmed:true,decision_key:decisionKey.current},{preserveScroll:true,
            onSuccess:()=>{setSheet(null);resolve();},
            onError:errors=>reject(new Error(String(Object.values(errors)[0]??t('Belum tersimpan. Teks kamu masih ada, coba kirim lagi.')))),
            onNetworkError:()=>reject(new Error(t('Belum tersimpan. Teks kamu masih ada, coba kirim lagi.')))});
    });
    // The Cashier records two real actions done outside the portal, in order (spec 03). The line above each button is the explicit
    // confirmation the server requires; kas keluar stays locked until the ST is recorded as processed.
    const [fields,setFields]=useState({processed:{reference:'',note:''},completed:{reference:'',note:''}});
    const [saving,setSaving]=useState<'processed'|'completed'|null>(null);
    const [cashError,setCashError]=useState('');
    const processedEvent=events.find(e=>e.kind==='processed'),completedEvent=events.find(e=>e.kind==='completed');
    const edit=(kind:'processed'|'completed',field:'reference'|'note',value:string)=>setFields(f=>({...f,[kind]:{...f[kind],[field]:value}}));
    const record=(kind:'processed'|'completed')=>{
        setSaving(kind);setCashError('');
        router.post(task+'/checkpoint',{kind,confirmed:true,external_reference:fields[kind].reference,note:fields[kind].note},{preserveScroll:true,
            onError:errors=>setCashError(String(Object.values(errors)[0]??t('Belum tersimpan. Teks kamu masih ada, coba kirim lagi.'))),
            onNetworkError:()=>setCashError(t('Belum tersimpan. Teks kamu masih ada, coba kirim lagi.')),
            onFinish:()=>setSaving(null)});
    };
    const state=(e?:Event)=>e?t('Tercatat :time oleh :name',{time:wibDateTime(e.created_at),name:e.actor_name??t('Sistem')}):t('Belum');
    const dialogs=active&&<>
            <ReasonDialog open={sheet==='approved'} title={t('Setujui pengajuan :ref?',{ref})} consequence={next?t('Setelah disetujui, lanjut ke :name (:role).',{name:next.assigned_name??'—',role:role(next.role)}):t('Setelah disetujui, pengajuan siap diproses Cashier.')}
                confirmLabel={t('Setujui pengajuan')} confirmVariant="primary" minLength={0} optional fieldLabel={t('Catatan')} hint={t(':name akan membaca catatan ini.',{name:r.name})} onConfirm={note=>send('approved',note)} onCancel={()=>setSheet(null)}/>
            <ReasonDialog open={sheet==='rejected'} title={t('Tolak pengajuan :ref?',{ref})} consequence={t('Pengajuan berhenti di sini dan tidak diteruskan ke :next. :name menerima alasan kamu lewat email dan bisa membuat pengajuan baru.',{next:nextLabel,name:r.name})}
                confirmLabel={t('Tolak pengajuan')} confirmVariant="danger" fieldLabel={t('Alasan penolakan')} hint={t('Jelaskan hal yang perlu diperbaiki dalam 30 sampai 500 karakter. Contoh: Mohon lengkapi tujuan kunjungan dengan lokasi dan nama pelanggan.')} onConfirm={note=>send('rejected',note)} onCancel={()=>setSheet(null)}/>
        </>;
    const cashierPanel=cashier&&r.approval==='approved'&&<Panel title={t('Langkah berikutnya')}><div className="panel-body stack" id="st-cashier">
            <p>{t('Catat dua hal sebelum keberangkatan, berurutan.')}</p>
            <div className="actions"><Button variant="secondary" href={task+'/pdf/download'} external>{t('Unduh PDF')}</Button><Button variant="secondary" href={task+'/pdf/print'} external>{t('Cetak formulir ST')}</Button></div>
            {cashError&&<p className="inline-warning" role="alert">{cashError}</p>}
            <section className="stack" aria-labelledby="cd-1"><h3 id="cd-1">{t('1. ST diproses di aplikasi internal')}</h3><p className="muted">{state(processedEvent)}</p>
                {r.execution==='ready'&&<>
                    <Field label={t('Nomor ST resmi (opsional)')}><input maxLength={160} value={fields.processed.reference} onChange={e=>edit('processed','reference',e.target.value)}/></Field>
                    <Field label={t('Catatan (opsional)')}><textarea maxLength={500} value={fields.processed.note} onChange={e=>edit('processed','note',e.target.value)}/></Field>
                    <p>{t('Konfirmasi hanya setelah ST benar-benar diproses di aplikasi internal. Portal ini tidak menerbitkan ST.')}</p>
                    <div><Button variant="primary" busy={saving==='processed'} busyLabel={t('Menyimpan…')} onClick={()=>record('processed')}>{t('Konfirmasi ST diproses')}</Button></div></>}</section>
            <section className="stack" aria-labelledby="cd-2"><h3 id="cd-2">{t('2. Kas keluar')}</h3>
                {r.execution==='awaiting_cashout'?<>
                    <Field label={t('Nomor referensi (opsional)')}><input maxLength={160} value={fields.completed.reference} onChange={e=>edit('completed','reference',e.target.value)}/></Field>
                    <Field label={t('Catatan (opsional)')}><textarea maxLength={500} value={fields.completed.note} onChange={e=>edit('completed','note',e.target.value)}/></Field>
                    <p>{t('Catat hanya setelah kas benar-benar keluar. Portal ini tidak memindahkan uang.')}</p>
                    <div><Button variant="primary" busy={saving==='completed'} busyLabel={t('Menyimpan…')} onClick={()=>record('completed')}>{t('Catat kas keluar')}</Button></div></>
                  :r.execution==='completed'?<p className="muted">{state(completedEvent)}</p>
                  :<p className="muted" aria-disabled="true">{t('Terkunci')}. {t('Bisa dicatat setelah ST diproses.')}</p>}</section>
            {r.execution==='completed'&&<p>{t('Administrasi selesai. Pengingat berhenti :time.',{time:completedEvent?wibDateTime(completedEvent.created_at):'—'})}</p>}</div></Panel>;
    if(letter)return <LetterView nomor={ref} record={r} mode={mode} actorId={actorId} events={events} onDecide={setSheet} cashier={cashierPanel} dialogs={dialogs} back={base}/>;
    return <div className="stack st-detail"><Head title={t('Pengajuan :ref',{ref:r.reference})}/><Link className="text-link" href={base}>{t('Kembali ke daftar pengajuan')}</Link>
        <PageHeading title={t('Detail pengajuan Surat Tugas')} description={r.reference}/>
        <RecordSummary next={r.approval==='rejected'?t(mine?'Buat pengajuan perbaikan bila perjalanan tetap diperlukan.':'Pengajuan ditolak; tidak ada tindakan lanjutan.'):active?(active.user_id===actorId&&mode==='approver'?t('Periksa rincian perjalanan lalu setujui atau tolak dengan alasan.'):t('Menunggu keputusan :role.',{role:role(active.role)})):t(r.execution==='completed'?'Administrasi selesai.':cashier?'Konfirmasi pemrosesan dan kas keluar setelah dilaksanakan.':'Menunggu pemrosesan Cashier.')}
            waitsOn={active?(active.user_id===actorId?t('kamu'):role(active.role)+' · '+(active.assigned_name??'—')):r.approval==='approved'&&r.execution!=='completed'?'Cashier':null}
            since={active?.activated_at??null} open={!!active}
            action={!mine&&active?.user_id===actorId&&mode==='approver'?{label:'Periksa dan putuskan',target:'st-decision'}:cashier&&r.approval==='approved'&&r.execution!=='completed'?{label:'Ke tindakan Cashier',target:'st-cashier'}:null}>
            <Badge value={r.approval}>{label(r.approval)}</Badge><strong>{label(r.execution)}</strong></RecordSummary>
        {days(r.departure)<0&&<p className="inline-warning">{t('Tanggal keberangkatan telah lewat.')}</p>}
        <Panel title={t('Perjalanan dinas')}><dl className="panel-body form-grid">{Object.entries({'Pegawai':r.name+' · '+r.nrp,'Unit kerja':r.branch+' · '+r.department+' · '+r.classification,
            'Berangkat':date(r.departure),'Kembali':date(r.return_date),'Tujuan':r.destination,'Customer':r.customer,'SR. Nomor':r.sr_number,'Beban':r.allocation,'Keperluan':r.purpose,
            'Uang muka':money(r.advance),'Estimasi kasar total':r.rough?money(r.advance):t('Tidak digunakan'),'Total estimasi biaya (rincian)':money(r.subtotal)}).map(([k,v])=><div key={k}><dt>{t(k)}</dt><dd>{v||'—'}</dd></div>)}</dl>
            <details className="panel-body"><summary>{t('Rincian estimasi biaya')}</summary>{cashier&&<p className="muted">{t('Estimasi dari pemohon, bukan jumlah yang dibayarkan.')}</p>}<dl>{['UPD','BBM','HOTEL','TIKET','TAXI','LAIN-LAIN'].map(k=><div key={k}><dt>{k}</dt><dd>{r.expenses[k]==null?'—':money(r.expenses[k])}</dd></div>)}</dl></details></Panel>
        <Panel title={t('Posisi pengajuan')}><div className="panel-body"><ApprovalRoute steps={tracker(r,events,actorId,mode)} label={t('Posisi pengajuan')}/></div></Panel>
        {monitor&&<Panel title={t('Pemantauan pengingat')}><div className="panel-body stack"><p>{t('Usia pengajuan :n jam',{n:hours(r.submitted_at)})} · {monitor.days<0?t('Keberangkatan terlewat :n hari',{n:Math.abs(monitor.days)}):t('Keberangkatan dalam :n hari',{n:monitor.days})}</p>
            <p>{t('Jendela pengiriman :open–:close WIB',{open:monitor.window.open,close:monitor.window.close})} · {monitor.tier===3?t('Setiap :n jam',{n:monitor.interval}):t(':n kali sehari',{n:monitor.tier})}</p>
            <p>{t('Pengingat berikutnya')} · {time(monitor.next)}</p></div></Panel>}
        {!mine&&active?.user_id===actorId&&mode==='approver'&&<Panel title={t('Langkah berikutnya')}><div className="panel-body stack" id="st-decision">
            <p>{next?t('Setelah disetujui, lanjut ke :name (:role).',{name:next.assigned_name??'—',role:role(next.role)}):t('Setelah disetujui, pengajuan siap diproses Cashier.')}</p>
            <div className="actions"><Button variant="primary" onClick={()=>setSheet('approved')}>{t('Setujui')}</Button><Button variant="secondary" onClick={()=>setSheet('rejected')}>{t('Tolak dengan alasan')}</Button></div></div></Panel>}
        {dialogs}
        {cashierPanel}
        {cashier&&<><Panel title={t('Riwayat pengiriman')}><ul className="panel-body stack">{deliveries.map((d,i)=><li key={i}>{time(d.created_at)} · {d.title} · {d.state==='pending'?t('Dalam antrean'):label(d.state)}{d.attempts>0&&' · '+t(':n percobaan',{n:d.attempts})+' · '+time(d.attempted_at)}</li>)}</ul></Panel>
            <Panel title={t('Riwayat tindakan')}><ol className="panel-body">{events.map((e,i)=><li key={i}>{time(e.created_at)} · {label(e.kind)} · {e.actor_name||(e.kind==='submitted'?r.name:t('Sistem'))}</li>)}</ol></Panel></>}
        {mine&&r.approval==='rejected'&&<Link className="button" href={(guest?'/public/st/new':'/layanan/surat-tugas/baru')+'?previous='+r.id}>{t('Buat pengajuan perbaikan')}</Link>}
    </div>;
}
