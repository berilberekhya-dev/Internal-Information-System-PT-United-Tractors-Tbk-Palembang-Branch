import {Head, Link, router, useForm} from '@inertiajs/react';
import {useState} from 'react';
import {Errors, Field, PageHeading, Panel} from '../components/UI';
import {ApiError,jsonApi} from '../lib/json-api';
import {uuid} from '../lib/uuid';
import {date,money,role,today} from '../lib/st';
import {t} from '../lib/i18n';

type Props={identity:{name:string;nrp:string;department:string;email:string};route:{role:string;assigned_name:string}[];categories:string[];routeToken:string;issue:string|null;previous:number|null;guest?:boolean};
export default function StForm({identity,route,categories,routeToken,issue,previous,guest=false}:Props){
    const [review,setReview]=useState(false);
    const [busy,setBusy]=useState(false);
    const [key]=useState(uuid);
    const f=useForm({submission_key:key,route_token:routeToken,previous_id:previous,departure:'',return_date:'',destination:'',customer:'',sr_number:'',allocation:'',purpose:'',
        advance:'',rough:false,expenses:Object.fromEntries(categories.map(c=>[c,''])) as Record<string,string>});
    const values=Object.values(f.data.expenses).filter(v=>v!=='');
    const subtotal=values.length?values.reduce((a,v)=>a+Number(v),0):null;
    const base=guest?'/public/st':'/st';
    const fields={departure:'Tanggal berangkat',return_date:'Tanggal kembali',destination:'Tujuan',customer:'Customer',sr_number:'SR. Nomor',allocation:'Beban',purpose:'Keperluan',advance:'Uang muka'};
    async function submit() {
        if (busy) return;
        if (!review) {setReview(true);return;}
        setBusy(true);
        f.clearErrors();
        try {
            const result=await jsonApi(base+'/new','POST',{...f.data,route_token:routeToken});
            router.visit(result.destination,{onFinish:()=>setBusy(false)});
        } catch (error) {
            const errors=error instanceof ApiError&&Object.keys(error.errors).length
                ?Object.fromEntries(Object.entries(error.errors).map(([field,messages])=>[field,messages.join(' ')]))
                :{submission:t('Pengajuan belum dapat dikonfirmasi. Periksa koneksi dan coba lagi.')};
            f.setError(errors);
            setReview(false);
            setBusy(false);
        }
    }
    return <div className="journey-form stack"><Head title={t('Ajukan Surat Tugas')}/>
        <Link className="text-link" href={guest?'/public/st/history':'/st/mine'}>{t('Riwayat pengajuan saya')}</Link>
        <PageHeading title={t(review?'Tinjau pengajuan':'Ajukan Surat Tugas')}/>
        <p><strong>{identity.name}</strong> · NRP {identity.nrp} · {identity.department}<br/>{identity.email}</p>
        {issue && <p className="inline-warning" role="alert">{issue}</p>}
        <form className="stack" onSubmit={e=>{e.preventDefault();void submit();}}>
          <Errors errors={f.errors}/>
          {f.errors.route_token&&<button type="button" className="button" onClick={()=>router.reload({only:['route','routeToken','issue']})}>{t('Muat ulang rute persetujuan')}</button>}
          {Object.hasOwn(f.errors,'identity')&&<a className="text-link" href={base+'/new'} target="_blank" rel="noreferrer">{t('Verifikasi kembali di tab baru, lalu kirim ulang isian ini')}</a>}
          <Panel title={t('Perjalanan dinas')}><div className="panel-body form-grid">
            {(Object.keys(fields) as (keyof typeof fields)[]).map(k=>{
                const required=['departure','return_date','destination','purpose','advance'].includes(k);
                const isDate=k==='departure'||k==='return_date';
                return review?<div key={k}><strong>{t(fields[k])}</strong><p>{k==='advance'?money(Number(f.data.advance)):isDate?date(f.data[k]):f.data[k]||'—'}</p></div>
                  :<Field key={k} label={t(fields[k])+(required?'':' '+t('(opsional)'))} required={required} error={f.errors[k]}>
                  {k==='purpose'?<textarea required maxLength={5000} value={f.data[k]} onChange={e=>f.setData(k,e.target.value)}/>:
                    <input type={isDate?'date':k==='advance'?'number':'text'} required={required} min={k==='return_date'?f.data.departure:k==='advance'?(f.data.rough?1:0):undefined}
                      max={k==='advance'?999999999999:undefined} maxLength={255} value={f.data[k]} onChange={e=>f.setData(k,e.target.value)}/>}</Field>;
            })}
          </div></Panel>
          {f.data.departure && f.data.departure<today() && <p className="inline-warning">{t('Tanggal keberangkatan telah lewat. Periksa kembali tanggal perjalanan.')}</p>}
          <Panel title={t('Estimasi biaya perjalanan dinas')}><div className="panel-body stack">
            {!review&&<label><input type="checkbox" checked={f.data.rough} onChange={e=>f.setData('rough',e.target.checked)}/> {t('Gunakan nominal uang muka sebagai estimasi kasar total biaya perjalanan dinas.')}</label>}
            {f.data.rough?<p>{t('Estimasi kasar total')} <strong>{money(Number(f.data.advance))}</strong>. {t('Uang muka harus lebih dari Rp0.')}</p>:<p>{t('Uang muka hanya dicatat sebagai permintaan uang muka.')}</p>}
            <div className="form-grid">{categories.map(c=>review?<div key={c}>{c} · {f.data.expenses[c]===''?'—':money(Number(f.data.expenses[c]))}</div>:
              <Field label={c+' '+t('(opsional)')} key={c}><input type="number" min={0} max={999999999999} step="1" value={f.data.expenses[c]} onChange={e=>f.setData('expenses',{...f.data.expenses,[c]:e.target.value})}/></Field>)}</div>
            <p>{t('Total estimasi biaya (rincian)')} · <strong>{money(subtotal)}</strong>{subtotal!==null?' '+t('sesuai rincian yang diisi.'):''}</p>
            {f.data.rough&&subtotal!==null&&subtotal>Number(f.data.advance)&&<p className="inline-warning">{t('Subtotal rincian melebihi estimasi kasar. Periksa kembali nominal sebelum mengirim.')}</p>}
          </div></Panel>
          <Panel title={t('Urutan persetujuan')}><ol className="panel-body">{route.map(s=><li key={s.role}>{role(s.role)} · {s.assigned_name}</li>)}</ol></Panel>
          <div className="actions">{review&&<button type="button" className="button" onClick={()=>setReview(false)}>{t('Ubah isian')}</button>}
            <button className="button primary" disabled={!!issue||busy}>{t(busy?'Mengirim…':review?'Konfirmasi dan kirim':'Tinjau pengajuan')}</button></div>
        </form>
    </div>;
}
