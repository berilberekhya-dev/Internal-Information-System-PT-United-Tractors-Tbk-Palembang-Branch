import RecordSummary from '../components/RecordSummary';
import {age,date,label,caseStage} from '../lib/display';
import {t} from '../lib/i18n';
import {Head,useForm,usePage} from '@inertiajs/react';
import {useEffect,useState} from 'react';
import {Check,X,ArrowRightLeft,UserRoundCheck} from 'lucide-react';
import {PageHeading,Panel,Badge,Field,Errors,Modal,Evidence,BackToList} from '../components/UI';
import CaseResolution from '../components/CaseResolution';
import type {DraftRecord} from '../lib/drafts';
import type {PortalCase,Team,SharedProps} from '../types';

export default function CaseDetail({record:c,teams,canWork,canVerify,draft}:{record:PortalCase;teams:Team[];canWork:boolean;canVerify:boolean;draft:DraftRecord|null}){
 const u=usePage<SharedProps>().props.auth.user!;
 const [reassign,setReassign]=useState(false),[verify,setVerify]=useState<boolean|null>(null);
 const reportedDevice=c.device_type==='other'?c.device_type_other:c.device_type;
 const assign=useForm({pic_id:String(c.pic_id??'')}),transfer=useForm({team_id:'',reason:''}),verification=useForm({accepted:true,reason:''});
 useEffect(()=>{assign.setData('pic_id',String(c.pic_id??''));},[c.pic_id]);
 const submitVerification=()=>{verification.transform(data=>({...data,accepted:verify===true}));verification.post('/cases/'+c.id+'/verify',{onSuccess:()=>{setVerify(null);verification.reset();}});};
 return <><BackToList/><Head title={c.title}/>
  <PageHeading eyebrow={t(c.kind==='it'?'Tiket IT #':'Temuan #')+c.id} title={c.title}/>
  <RecordSummary track={{href:'/cases?kind='+c.kind+'&scope=mine',label:c.kind==='it'?'Pantau di Tiket saya':'Pantau di Laporan saya'}} next={t(c.status==='close'?'Baca riwayat dan bukti penyelesaian bila diperlukan.':c.stage==='awaiting_verification'?'Pelapor perlu memeriksa hasil dan menerima atau meminta perbaikan.':!c.pic_id?'Tim penanganan perlu menetapkan PIC.':c.pic_id===u.id?'Kirim hasil pekerjaan untuk diverifikasi oleh pelapor.':'PIC sedang menangani laporan.')} waitsOn={c.status==='close'?null:c.stage==='awaiting_verification'?(c.reporter_id===u.id?t('Kamu'):c.reporter?.name??c.guest_applicant?.name??null):c.pic_id?(c.pic_id===u.id?t('Kamu'):c.pic?.name??null):c.team.name} since={c.status==='close'?null:c.created_at} action={canVerify&&c.stage==='awaiting_verification'?{label:'Periksa dan putuskan',target:'case-verify'}:canWork&&c.pic_id===u.id&&c.stage==='in_progress'?{label:'Kirim hasil pekerjaan',target:'case-resolution'}:canWork&&c.status==='open'&&!c.pic_id&&c.stage!=='awaiting_verification'?{label:'Tetapkan PIC',target:'case-handling'}:null}><Badge value={c.status}/><Badge value={c.stage}>{caseStage(c.stage)}</Badge><span>{t('PIC saat ini')}: <strong>{c.pic?.name??t('Belum ditugaskan')}</strong></span></RecordSummary><p className="record-age">{t('Aktivitas terakhir')}: {date(c.updated_at??c.created_at)}</p>
  <div className="detail-grid"><div className="stack">
   <Panel title={t('Laporan')}><dl className="detail-list">
    <div><dt>{t('Pelapor')}</dt><dd>{c.reporter?.name??c.guest_applicant?.name??'—'}</dd></div>
    <div><dt>{t('Dilaporkan')}</dt><dd>{date(c.created_at)}</dd></div>
    <div><dt>{t('Lokasi')}</dt><dd>{c.location??'—'}</dd></div>
    {c.kind==='it'?<div><dt>{t(reportedDevice?'Jenis Perangkat':'Perangkat')}</dt><dd>{reportedDevice??c.asset?.asset_number??'—'}</dd></div>:c.asset&&<div><dt>{t('Perangkat')}</dt><dd>{c.asset.asset_number}</dd></div>}
    <div style={{gridColumn:'1/-1'}}><dt>{t('Deskripsi')}</dt><dd className="preline">{c.description}</dd></div>
   </dl><Evidence items={c.attachments?.filter(a=>a.phase==='submission')??[]}/></Panel>
   {c.resolution&&<Panel title={t('Hasil pekerjaan')}><div className="panel-body"><p className="body-small preline">{c.resolution}</p></div><Evidence items={c.attachments?.filter(a=>a.phase==='resolution')??[]}/></Panel>}
   {canWork&&c.pic_id===u.id&&c.stage==='in_progress'&&<div id="case-resolution"><CaseResolution recordId={c.id} kind={c.kind} initial={draft}/></div>}

  </div><div className="stack">
   <Panel title={t('Penanganan')}><div className="panel-body stack" id="case-handling"><dl className="detail-list" style={{padding:0}}>
    <div><dt>{t('Tim tujuan')}</dt><dd>{c.team.name}</dd></div>
    <div><dt>{t(c.pic_id?'PIC saat ini':'PIC')}</dt><dd>{c.pic?.name??t('Belum ditugaskan')}</dd></div>
   </dl><Badge value={c.stage}>{caseStage(c.stage)}</Badge>
   {canWork&&c.status==='open'&&c.stage!=='awaiting_verification'&&<>
    <Errors errors={assign.errors}/>
    <Field label={t(c.pic_id?'Pilih PIC pengganti':'Tentukan PIC')} name="pic_id" error={assign.errors.pic_id} required><select value={assign.data.pic_id} onChange={e=>assign.setData('pic_id',e.target.value)}>
     <option value="">{t('Pilih anggota tim')}</option>{c.team.users?.filter(a=>a.active).map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
    </select></Field>
    <button className="button primary" disabled={!assign.data.pic_id||Number(assign.data.pic_id)===c.pic_id||assign.processing} onClick={()=>assign.post('/cases/'+c.id+'/assign')}><UserRoundCheck size={15}/>{t(c.pic_id?'Alihkan PIC':'Tetapkan PIC')}</button>
    <button className="button" onClick={()=>setReassign(true)}><ArrowRightLeft size={14}/>{t('Alihkan tim')}</button>
   </>}
   {c.stage==='awaiting_verification'&&<p className="body-small muted">{t('Hasil menunggu konfirmasi pelapor.')}</p>}
   </div></Panel>
   {canVerify&&c.stage==='awaiting_verification'&&<Panel title={t('Verifikasi hasil')}><div className="panel-body stack" id="case-verify">
    <p className="body-small muted">{t('Periksa hasil pekerjaan sebelum menutup laporan.')}</p><Errors errors={verification.errors}/>
    <button className="button primary" onClick={()=>setVerify(true)}><Check size={15}/>{t('Masalah selesai & aman')}</button>
    <button className="button danger" onClick={()=>setVerify(false)}><X size={15}/>{t('Perlu dikerjakan kembali')}</button>
   </div></Panel>}
   {c.status==='close'&&<Panel title={t('Laporan selesai')}><div className="panel-body"><p className="body-small">{t('Hasil diterima oleh pelapor.')}</p><small className="muted">{date(c.closed_at)}</small></div></Panel>}
  </div></div><section className="record-history">   <Panel title={t('Riwayat')}><div className="timeline">{c.events?.map(e=><div className="timeline-event" key={e.id}><span className="timeline-dot"/><div>
    <strong>{label(e.action)}</strong><p>{e.actor?.name??e.guest_applicant?.name??'—'}</p>
    {e.action==='pic_reassigned'&&<p>{e.data?.from_pic_name??'—'} → {e.data?.to_pic_name??'—'}</p>}
    {e.note&&<p>{e.note}</p>}<small>{date(e.created_at)}</small>
   </div></div>)}</div></Panel></section>
  <Modal open={reassign} onClose={()=>setReassign(false)} title={t('Alihkan ke tim lain')} footer={<>
   <button className="button" onClick={()=>setReassign(false)}>{t('Batal')}</button><button className="button primary" disabled={transfer.processing} onClick={()=>transfer.post('/cases/'+c.id+'/reassign',{onSuccess:()=>setReassign(false)})}>{t('Alihkan')}</button>
  </>}><Errors errors={transfer.errors}/><div className="stack">
   <Field label={t('Tim baru')} name="team_id" error={transfer.errors.team_id}><select value={transfer.data.team_id} onChange={e=>transfer.setData('team_id',e.target.value)}><option value="">{t('Pilih tim')}</option>{teams.filter(team=>team.id!==c.team_id).map(team=><option key={team.id} value={team.id}>{team.name}</option>)}</select></Field>
   <Field label={t('Alasan pengalihan')} name="reason" error={transfer.errors.reason}><textarea value={transfer.data.reason} onChange={e=>transfer.setData('reason',e.target.value)}/></Field>
  </div></Modal>
  <Modal open={verify!==null} onClose={()=>setVerify(null)} title={verify?t('Tutup laporan?'):t('Kembalikan hasil pekerjaan?')} footer={<>
   <button className="button" onClick={()=>setVerify(null)}>{t('Batal')}</button><button className={'button '+(verify?'primary':'danger')} disabled={verification.processing} onClick={submitVerification}>{verify?t('Ya, selesai & aman'):t('Kembalikan')}</button>
  </>}><Errors errors={verification.errors}/>{verify?<p className="body-small">{t('Saya telah memeriksa hasil pekerjaan dan masalah sudah selesai serta aman.')}</p>:<Field label={t('Hal yang perlu diperbaiki')} name="reason" error={verification.errors.reason}><textarea value={verification.data.reason} onChange={e=>verification.setData('reason',e.target.value)}/></Field>}</Modal>
 </>;
}
