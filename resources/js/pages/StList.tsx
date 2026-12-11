import {Head,Link,router,usePoll} from '@inertiajs/react';
import {Errors,Field,PageHeading,Panel,Empty,PaginationLinks} from '../components/UI';
import ResponsiveRecords from '../components/ResponsiveRecords';
import {date,days,hours,label,money,role,scope,time,type Mode,type StRecord} from '../lib/st';
import {useState} from 'react';
import {t} from '../lib/i18n';
import type {Pagination} from '../types';

type Props={mode:Mode;records:Pagination<StRecord>;filters:Record<string,string>;counts:Record<string,number>;guest?:boolean;errors?:Record<string,string>};
export default function StList({mode,records,filters,counts,guest=false,errors={}}:Props){
    const base=scope(guest,mode), mine=mode==='mine', cashier=mode==='cashier';
    const [inputs,setInputs]=useState(filters);
    usePoll(15000,{only:['records','counts']});
    const title=t(mine?'Riwayat pengajuan saya':cashier?'Pemantauan Surat Tugas':'Persetujuan Surat Tugas');
    const active=(r:StRecord)=>r.steps.find(s=>s.status==='pending');
    const who=(r:StRecord)=>{const s=active(r);return s?role(s.role)+' · '+s.assigned_name:label(r.approval);};
    const fields=(r:StRecord)=>[
        {label:t('Pegawai'),value:r.name+' · '+r.nrp+' · '+r.department},
        {label:t('Perjalanan'),value:r.destination+' · '+date(r.departure)+' – '+date(r.return_date)},
        {label:t('Keberangkatan'),value:days(r.departure)<0?t('Sudah lewat'):t(':n hari lagi',{n:days(r.departure)})},
        {label:t('Tahap aktif'),value:who(r)}, {label:t('Pemrosesan'),value:label(r.execution)},
        {label:t('Diajukan'),value:time(r.submitted_at)+' · '+t(':n jam',{n:hours(r.submitted_at)})},
        {label:t('Menunggu di tahap'),value:active(r)?.activated_at?t(':n jam',{n:hours(active(r)!.activated_at!)}):'—'},
        {label:t('Uang muka'),value:money(r.advance)}, {label:t('Estimasi kasar'),value:r.rough?money(r.advance):t('Tidak digunakan')},
        {label:t('Subtotal rincian'),value:money(r.subtotal)},
    ];
    const input=(k:string,title:string,type='text')=><Field label={t(title)}><input type={type} value={inputs[k]??''} onChange={e=>setInputs({...inputs,[k]:e.target.value})}/></Field>;
    const select=(key:string,title:string,options:Record<string,string>)=><Field label={t(title)}><select value={inputs[key]??''} onChange={e=>setInputs({...inputs,[key]:e.target.value})}><option value="">{t('Semua')}</option>{Object.entries(options).map(([v,n])=><option value={v} key={v}>{t(n)}</option>)}</select></Field>;
    const pdf=(r:StRecord)=>cashier&&r.approval==='approved'?<><a href={base+'/'+r.id+'/pdf/download'}>{t('Unduh PDF')}</a><a href={base+'/'+r.id+'/pdf/print'} target="_blank" rel="noreferrer">{t('Cetak formulir')}</a></>:null;
    return <div className="stack"><Head title={title}/><PageHeading title={title} action={mine&&<Link className="button primary" href={guest?'/public/st/new':'/layanan/surat-tugas/baru'}>{t('Ajukan Surat Tugas')}</Link>}/>
        {!mine&&<div className="actions">{Object.entries(counts).filter(([k])=>cashier||['pending','approved','rejected','overdue','near'].includes(k)).map(([k,v])=><Link className="button" key={k} href={base+(k==='total'?'':'?'+(['near','overdue','target','delayed'].includes(k)?'urgency':'status')+'='+k)}>{label(k)} · {v}</Link>)}</div>}
        <Panel title={t('Cari pengajuan')}><form className="panel-body stack" onSubmit={e=>{e.preventDefault();router.get(base,inputs);}}>
            <Errors errors={errors}/>{input('q',mine?'Referensi pengajuan':'Nama, NRP, atau referensi','search')}
            <details open={Object.keys(filters).some(k=>!['q','page'].includes(k))||undefined}><summary>{t('Filter dan urutan')}</summary><div className="form-grid">
                {select('status','Status',Object.fromEntries(['pending','approved','rejected','ready','awaiting_cashout','completed'].map(k=>[k,label(k)])))}
                {input('from','Berangkat mulai','date')}{input('to','Berangkat sampai','date')}
                {!mine&&<>{input('department','Departemen')}{input('approver','Nama pemberi persetujuan')}{select('stage','Tahap aktif',{SUPERVISOR:'SPV',SDH:'SDH',PDH:'PDH',BM:'BM',ADH:'ADH'})}
                    {select('urgency','Urgensi',{near:label('near'),overdue:label('overdue'),target:label('target'),delayed:label('delayed')})}
                    {select('age','Usia pengajuan',{'1':'Hari pertama','2':'Hari kedua','3':'Hari ketiga','4':'Hari keempat atau lebih'})}</>}
                {select('sort','Urutkan',{departure:'Keberangkatan terdekat',oldest:'Pengajuan terlama',newest:'Pengajuan terbaru'})}
            </div></details><div className="actions"><button className="button primary">{t('Terapkan')}</button><Link className="button" href={base}>{t('Hapus filter')}</Link></div>
        </form></Panel>
        <Panel title={t(':n pengajuan',{n:records.total})}>{records.data.length?<><ResponsiveRecords records={records.data} getKey={r=>r.id} label={title}
            title={r=>r.reference} fields={fields} columns={[
                {label:t('Pengajuan'),render:r=><><strong>{r.reference}</strong><p>{r.name} · {r.nrp}</p>{r.department} · {r.classification}</>},
                {label:t('Perjalanan dinas'),render:r=><><strong>{r.destination}</strong><p>{date(r.departure)} – {date(r.return_date)}</p>{r.purpose}</>},
                {label:t('Persetujuan dan pemrosesan'),render:r=><>{who(r)}<p>{label(r.execution)}</p>{active(r)?.activated_at&&t('Tahap sejak :time',{time:time(active(r)!.activated_at)})}</>},
                {label:t('Waktu'),render:r=><>{time(r.submitted_at)}<p>{t('Usia :n jam',{n:hours(r.submitted_at)})} · {days(r.departure)<0?t('Keberangkatan terlewat'):'H-'+days(r.departure)}</p></>},
                {label:t('Biaya'),render:r=><>{t('Uang muka')} {money(r.advance)}<p>{t('Estimasi kasar')} {r.rough?money(r.advance):'—'}</p>{t('Rincian')} {money(r.subtotal)}</>},
            ]} href={r=>base+'/'+r.id} actions={cashier?r=>pdf(r):undefined}/>
            <PaginationLinks page={records}/></>:<Empty title={t('Belum ada pengajuan yang sesuai')} body={t(mine?'Ajukan Surat Tugas baru dari tombol di atas.':'Ubah atau hapus filter untuk melihat pengajuan lain.')}/>}</Panel>
    </div>;
}
