import {Head,Link,router,usePoll} from '@inertiajs/react';
import {Errors,Field,PageHeading,Panel,Empty,PaginationLinks} from '../components/UI';
import ResponsiveRecords from '../components/ResponsiveRecords';
import {date,days,hours,label,money,role,scope,time,type Mode,type StRecord} from '../lib/st';
import {useState} from 'react';
import type {Pagination} from '../types';

type Props={mode:Mode;records:Pagination<StRecord>;filters:Record<string,string>;counts:Record<string,number>;guest?:boolean;errors?:Record<string,string>};
export default function StList({mode,records,filters,counts,guest=false,errors={}}:Props){
    const base=scope(guest,mode), mine=mode==='mine', cashier=mode==='cashier';
    const [inputs,setInputs]=useState(filters);
    usePoll(15000,{only:['records','counts']});
    const title=mine?'Riwayat Pengajuan Saya':cashier?'Pemantauan Surat Tugas':'Persetujuan Surat Tugas';
    const active=(r:StRecord)=>r.steps.find(s=>s.status==='pending');
    const who=(r:StRecord)=>{const s=active(r);return s?role(s.role)+' · '+s.assigned_name:label(r.approval);};
    const fields=(r:StRecord)=>[
        {label:'Pegawai',value:r.name+' · '+r.nrp+' · '+r.department},
        {label:'Perjalanan',value:r.destination+' · '+date(r.departure)+' – '+date(r.return_date)},
        {label:'Keberangkatan',value:days(r.departure)<0?'Sudah lewat':days(r.departure)+' hari lagi'},
        {label:'Tahap aktif',value:who(r)}, {label:'Pemrosesan',value:label(r.execution)},
        {label:'Diajukan',value:time(r.submitted_at)+' · '+hours(r.submitted_at)+' jam'},
        {label:'Menunggu di tahap',value:active(r)?.activated_at?hours(active(r)!.activated_at!)+' jam':'—'},
        {label:'Uang muka',value:money(r.advance)}, {label:'Estimasi kasar',value:r.rough?money(r.advance):'Tidak digunakan'},
        {label:'Subtotal rincian',value:money(r.subtotal)},
    ];
    const input=(k:string,title:string,type='text')=><Field label={title}><input type={type} value={inputs[k]??''} onChange={e=>setInputs({...inputs,[k]:e.target.value})}/></Field>;
    const select=(key:string,title:string,options:Record<string,string>)=><Field label={title}><select value={inputs[key]??''} onChange={e=>setInputs({...inputs,[key]:e.target.value})}><option value="">Semua</option>{Object.entries(options).map(([v,n])=><option value={v} key={v}>{n}</option>)}</select></Field>;
    const pdf=(r:StRecord)=>cashier&&r.approval==='approved'?<><a href={base+'/'+r.id+'/pdf/download'}>Unduh PDF</a><a href={base+'/'+r.id+'/pdf/print'} target="_blank" rel="noreferrer">Cetak formulir</a></>:null;
    return <div className="stack"><Head title={title}/><PageHeading title={title} action={mine&&<Link className="button primary" href={guest?'/public/st/new':'/st/new'}>Ajukan Surat Tugas</Link>}/>
        {!mine&&<div className="actions">{Object.entries(counts).filter(([k])=>cashier||['pending','approved','rejected','overdue','near'].includes(k)).map(([k,v])=><Link className="button" key={k} href={base+(k==='total'?'':'?'+(['near','overdue','target','delayed'].includes(k)?'urgency':'status')+'='+k)}>{label(k)} · {v}</Link>)}</div>}
        <Panel title="Cari pengajuan"><form className="panel-body stack" onSubmit={e=>{e.preventDefault();router.get(base,inputs);}}>
            <Errors errors={errors}/>{input('q',mine?'Referensi pengajuan':'Nama, NRP, atau referensi','search')}
            <details open={Object.keys(filters).some(k=>!['q','page'].includes(k))||undefined}><summary>Filter dan urutan</summary><div className="form-grid">
                {select('status','Status',Object.fromEntries(['pending','approved','rejected','ready','awaiting_cashout','completed'].map(k=>[k,label(k)])))}
                {input('from','Berangkat mulai','date')}{input('to','Berangkat sampai','date')}
                {!mine&&<>{input('department','Departemen')}{input('approver','Nama pemberi persetujuan')}{select('stage','Tahap aktif',{SUPERVISOR:'SPV',SDH:'SDH',PDH:'PDH',BM:'BM',ADH:'ADH'})}
                    {select('urgency','Urgensi',{near:label('near'),overdue:label('overdue'),target:label('target'),delayed:label('delayed')})}
                    {select('age','Usia pengajuan',{'1':'Hari pertama','2':'Hari kedua','3':'Hari ketiga','4':'Hari keempat atau lebih'})}</>}
                {select('sort','Urutkan',{departure:'Keberangkatan terdekat',oldest:'Pengajuan terlama',newest:'Pengajuan terbaru'})}
            </div></details><div className="actions"><button className="button primary">Terapkan</button><Link className="button" href={base}>Hapus filter</Link></div>
        </form></Panel>
        <Panel title={records.total+' pengajuan'}>{records.data.length?<><ResponsiveRecords records={records.data} getKey={r=>r.id} label={title}
            title={r=>r.reference} fields={fields} columns={[
                {label:'Pengajuan',render:r=><><strong>{r.reference}</strong><p>{r.name} · {r.nrp}</p>{r.department} · {r.classification}</>},
                {label:'Perjalanan dinas',render:r=><><strong>{r.destination}</strong><p>{date(r.departure)} – {date(r.return_date)}</p>{r.purpose}</>},
                {label:'Persetujuan dan pemrosesan',render:r=><>{who(r)}<p>{label(r.execution)}</p>{active(r)?.activated_at&&'Tahap sejak '+time(active(r)!.activated_at)}</>},
                {label:'Waktu',render:r=><>{time(r.submitted_at)}<p>Usia {hours(r.submitted_at)} jam · {days(r.departure)<0?'Keberangkatan terlewat':'H-'+days(r.departure)}</p></>},
                {label:'Biaya',render:r=><>Uang muka {money(r.advance)}<p>Estimasi kasar {r.rough?money(r.advance):'—'}</p>Rincian {money(r.subtotal)}</>},
            ]} actions={r=><><Link className="text-link" href={base+'/'+r.id}>Lihat pengajuan</Link>{pdf(r)}</>}/>
            <PaginationLinks page={records}/></>:<Empty title="Belum ada pengajuan yang sesuai"/>}</Panel>
    </div>;
}
