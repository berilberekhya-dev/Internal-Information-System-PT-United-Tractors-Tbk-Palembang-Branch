import {Head,Link,useForm,usePoll} from '@inertiajs/react';
import {askAction} from '../components/ActionDialogs';
import {Badge,Errors,Field,Panel,PageHeading} from '../components/UI';
import RecordSummary from '../components/RecordSummary';
import {date,hours,label,money,role,scope,time,days,type Mode,type StRecord} from '../lib/st';
import {t} from '../lib/i18n';

type Event={kind:string;actor_name:string|null;note:string|null;external_reference:string|null;created_at:string};
type Delivery={title:string;state:string;attempts:number;created_at:string;attempted_at:string|null;delivered_at:string|null};
type Props={record:StRecord;mode:Mode;actorId:number|null;events:Event[];deliveries:Delivery[];monitor:{days:number;tier:number;interval:number;window:{open:string;close:string};next:string|null}|null;guest?:boolean};

export default function StDetail({record:r,mode,actorId,events,deliveries,monitor,guest=false}:Props){
    const base=scope(guest,mode), task='/st/tasks/'+r.id;
    const active=r.steps.find(s=>s.status==='pending'),cashier=mode==='cashier',mine=mode==='mine';
    const form=useForm({note:'',external_reference:'',confirmed:true,kind:'',step:0,decision:''});
    usePoll(15000,{only:['record','events','deliveries','monitor']});
    const decide=async(decision:string)=>{
        if(!active||form.processing)return;
        if(decision==='rejected'&&form.data.note.trim().length<30){form.setError('note',t('Tuliskan alasan penolakan sepanjang 30–500 karakter.'));return;}
        const title=t(decision==='approved'?'Setujui pengajuan':'Tolak pengajuan');
        if(await askAction({title:title+'?',body:t('Keputusan akan tercatat untuk :ref.',{ref:r.reference}),confirm:title,danger:decision==='rejected'})===null)return;
        form.transform(d=>({...d,decision,step:active.id}));
        form.post(task+'/decision',{onSuccess:()=>form.reset()});
    };
    const processing=r.execution==='ready';
    const checkpoint=async()=>{
        const title=t(processing?'Konfirmasi pemrosesan ST':'Konfirmasi kas keluar');
        const body=t(processing?'Saya telah memproses ST ini di aplikasi internal perusahaan.':'Saya telah menyelesaikan kas keluar untuk perjalanan ini melalui prosedur perusahaan.');
        if(await askAction({title,body,confirm:t('Ya, sudah dilaksanakan')})===null)return;
        form.transform(d=>({...d,kind:processing?'processed':'completed'}));
        form.post(task+'/checkpoint',{onSuccess:()=>form.reset()});
    };
    const note=<Field label={t(cashier?'Catatan (opsional)':'Catatan keputusan')}><textarea maxLength={500} value={form.data.note} onChange={e=>form.setData('note',e.target.value)}/></Field>;
    return <div className="stack st-detail"><Head title={t('Pengajuan :ref',{ref:r.reference})}/><Link className="text-link" href={base}>{t('Kembali ke daftar pengajuan')}</Link>
        <PageHeading title={t('Detail pengajuan Surat Tugas')} description={r.reference}/>
        <RecordSummary next={r.approval==='rejected'?t(mine?'Buat pengajuan perbaikan bila perjalanan tetap diperlukan.':'Pengajuan ditolak; tidak ada tindakan lanjutan.'):active?(active.user_id===actorId&&mode==='approver'?t('Periksa rincian perjalanan lalu setujui atau tolak dengan alasan.'):t('Menunggu keputusan :role.',{role:role(active.role)})):t(r.execution==='completed'?'Administrasi selesai.':cashier?'Konfirmasi pemrosesan dan kas keluar setelah dilaksanakan.':'Menunggu pemrosesan Cashier.')}
            waitsOn={active?(active.user_id===actorId?t('Anda'):role(active.role)+' · '+(active.assigned_name??'—')):r.approval==='approved'&&r.execution!=='completed'?'Cashier':null}
            since={active?.activated_at??null} open={!!active}
            action={!mine&&active?.user_id===actorId&&mode==='approver'?{label:'Periksa dan putuskan',target:'st-decision'}:cashier&&r.approval==='approved'&&r.execution!=='completed'?{label:'Ke tindakan Cashier',target:'st-cashier'}:null}>
            <Badge value={r.approval}>{label(r.approval)}</Badge><strong>{label(r.execution)}</strong></RecordSummary>
        {days(r.departure)<0&&<p className="inline-warning">{t('Tanggal keberangkatan telah lewat.')}</p>}
        <Panel title={t('Perjalanan dinas')}><dl className="panel-body form-grid">{Object.entries({'Pegawai':r.name+' · '+r.nrp,'Unit kerja':r.branch+' · '+r.department+' · '+r.classification,
            'Berangkat':date(r.departure),'Kembali':date(r.return_date),'Tujuan':r.destination,'Customer':r.customer,'SR. Nomor':r.sr_number,'Beban':r.allocation,'Keperluan':r.purpose,
            'Uang muka':money(r.advance),'Estimasi kasar total':r.rough?money(r.advance):t('Tidak digunakan'),'Total estimasi biaya (rincian)':money(r.subtotal)}).map(([k,v])=><div key={k}><dt>{t(k)}</dt><dd>{v||'—'}</dd></div>)}</dl>
            <details className="panel-body"><summary>{t('Rincian estimasi biaya')}</summary><dl>{['UPD','BBM','HOTEL','TIKET','TAXI','LAIN-LAIN'].map(k=><div key={k}><dt>{k}</dt><dd>{r.expenses[k]==null?'—':money(r.expenses[k])}</dd></div>)}</dl></details></Panel>
        <Panel title={t('Riwayat persetujuan')}><ol className="panel-body stack"><li><strong>{t('Pengajuan diterima')}</strong> · {time(r.submitted_at)}</li>
            {r.steps.map(s=><li key={s.id} aria-current={s.status==='pending'?'step':undefined}><strong>{role(s.role)} · {s.decider_name||s.assigned_name}</strong> · {label(s.status)}
                {s.activated_at&&<p>{t('Aktif :time · Waktu tunggu :n jam',{time:time(s.activated_at),n:hours(s.activated_at,s.decided_at)})}</p>}
                {s.decided_at&&<p>{t('Keputusan :time',{time:time(s.decided_at)})}</p>}{s.note&&<p>{t(s.status==='rejected'?'Alasan penolakan':'Catatan')} · {s.note}</p>}</li>)}
            {['processed','completed'].map(k=>{const e=events.find(x=>x.kind===k);return <li key={k}><strong>{t(k==='processed'?'Pemrosesan ST di aplikasi internal':'Konfirmasi kas keluar')}</strong> · {e?time(e.created_at)+' · '+e.actor_name:t(r.approval==='rejected'?'Tidak berlaku':'Belum dikonfirmasi')}
                {e?.external_reference&&<p>{t('Referensi eksternal')} · {e.external_reference}</p>}{e?.note&&<p>{e.note}</p>}</li>;})}
            {r.execution==='completed'&&<li><strong>{t('Administrasi selesai')}</strong> · {time(events.find(e=>e.kind==='completed')?.created_at??null)}</li>}</ol></Panel>
        {monitor&&<Panel title={t('Pemantauan pengingat')}><div className="panel-body stack"><p>{t('Usia pengajuan :n jam',{n:hours(r.submitted_at)})} · {monitor.days<0?t('Keberangkatan terlewat :n hari',{n:Math.abs(monitor.days)}):t('Keberangkatan dalam :n hari',{n:monitor.days})}</p>
            <p>{t('Jendela pengiriman :open–:close WIB',{open:monitor.window.open,close:monitor.window.close})} · {monitor.tier===3?t('Setiap :n jam',{n:monitor.interval}):t(':n kali sehari',{n:monitor.tier})}</p>
            <p>{t('Pengingat berikutnya')} · {time(monitor.next)}</p></div></Panel>}
        {!mine&&active?.user_id===actorId&&mode==='approver'&&<Panel title={t('Keputusan Anda')}><div className="panel-body stack" id="st-decision"><Errors errors={form.errors}/>{note}
            <p>{t('Untuk menolak, jelaskan hal yang perlu diperbaiki dalam 30–500 karakter. Contoh: Mohon lengkapi tujuan kunjungan dengan lokasi dan nama pelanggan.')}</p><div className="actions"><button className="button primary" disabled={form.processing} onClick={()=>decide('approved')}>{t('Setujui pengajuan')}</button>
            <button className="button" disabled={form.processing} onClick={()=>decide('rejected')}>{t('Tolak pengajuan')}</button></div></div></Panel>}
        {cashier&&r.approval==='approved'&&<Panel title={t('Tindakan Cashier')}><div className="panel-body stack" id="st-cashier"><div className="actions"><a className="button" href={task+'/pdf/download'}>{t('Unduh PDF')}</a>
            <a className="button" target="_blank" rel="noreferrer" href={task+'/pdf/print'}>{t('Cetak formulir ST')}</a></div>
            {r.execution!=='completed'&&<><Errors errors={form.errors}/><Field label={t('Referensi eksternal (opsional)')}><input maxLength={160} value={form.data.external_reference} onChange={e=>form.setData('external_reference',e.target.value)}/></Field>{note}
            <button className="button primary" disabled={form.processing} onClick={checkpoint}>{t(processing?'Konfirmasi ST telah diproses':'Konfirmasi kas keluar selesai')}</button></>}</div></Panel>}
        {cashier&&<><Panel title={t('Riwayat pengiriman')}><ul className="panel-body stack">{deliveries.map((d,i)=><li key={i}>{time(d.created_at)} · {d.title} · {d.state==='pending'?t('Dalam antrean'):label(d.state)}{d.attempts>0&&' · '+t(':n percobaan',{n:d.attempts})+' · '+time(d.attempted_at)}</li>)}</ul></Panel>
            <Panel title={t('Riwayat tindakan')}><ol className="panel-body">{events.map((e,i)=><li key={i}>{time(e.created_at)} · {label(e.kind)} · {e.actor_name||(e.kind==='submitted'?r.name:t('Sistem'))}</li>)}</ol></Panel></>}
        {mine&&r.approval==='rejected'&&<Link className="button" href={(guest?'/public/st/new':'/st/new')+'?previous='+r.id}>{t('Buat pengajuan perbaikan')}</Link>}
    </div>;
}
