import {Field} from './UI';
import {t} from '../lib/i18n';
export const letterTypes=['LUT','MEMO','SK','SP','SD'] as const;
export const letterDepartments=['ADM','PARTS','SERVICE','OTHERS'] as const;
export type LetterValues={applicant_name:string;department:string;recipient:string;on:string;subject:string;letter_type:string};
export const typeDescriptions:Record<string,string>={LUT:'Ditujukan ke eksternal',MEMO:'Ditujukan ke internal',SK:'Surat Keterangan',SP:'Surat Pemberitahuan',SD:'Surat Dukungan'};
export const emptyLetter:LetterValues={applicant_name:'',department:'',recipient:'',on:'',subject:'',letter_type:''};
export function LetterFields({data,set,errors,editing=false,legacy=false}:{data:LetterValues;set:(key:keyof LetterValues,value:string)=>void;errors:Record<string,string|undefined>;editing?:boolean;legacy?:boolean}){
 return <div className="form-grid">
 <Field name="applicant_name" label={t('Nama pemohon')} required={!legacy} error={errors.applicant_name}><input value={data.applicant_name} maxLength={200} onChange={e=>set('applicant_name',e.target.value)}/></Field>
 <Field name="department" label={t('Departemen')} required={!legacy} error={errors.department}><select value={data.department} onChange={e=>set('department',e.target.value)}><option value="">{t(legacy?'Belum tercatat':'Pilih departemen')}</option>{letterDepartments.map(d=><option key={d}>{d}</option>)}</select></Field>
 <Field name="recipient" label={t('Tujuan surat')} required error={errors.recipient}><textarea value={data.recipient} maxLength={1000} onChange={e=>set('recipient',e.target.value)}/></Field>
 <Field name="on" label={t('Tanggal surat')} required hint={t('Tahun nomor mengikuti tanggal surat.')} error={errors.on}><input type="date" value={data.on} min="0001-01-01" max="9999-12-31" onChange={e=>set('on',e.target.value)}/></Field>
 <Field name="subject" label={t('Perihal surat')} required error={errors.subject}><textarea value={data.subject} maxLength={2000} onChange={e=>set('subject',e.target.value)}/></Field>
 {!editing&&<Field name="letter_type" label={t('Jenis surat')} required error={errors.letter_type}><select value={data.letter_type} onChange={e=>set('letter_type',e.target.value)}><option value="">{t('Pilih jenis surat')}</option>{letterTypes.map(type=><option key={type} value={type}>{type} — {t(typeDescriptions[type])}</option>)}</select></Field>}
 </div>;
}
export type LetterRecord=Omit<LetterValues,'applicant_name'|'department'|'letter_type'>&{applicant_name:string|null;department:string|null;letter_type:string|null;id:number;number:string;revision:number;created_at:string;automatic_number:boolean;voided_at:string|null;void_reason:string|null;number_year:number|null;events?:{id:number;action:string;reason:string|null;created_at:string;actor:{name:string}|null;snapshot:unknown}[]};
export function letterValues(r:LetterRecord):LetterValues{return {applicant_name:r.applicant_name??'',department:r.department??'',recipient:r.recipient,on:r.on,subject:r.subject,letter_type:r.letter_type??''};}
