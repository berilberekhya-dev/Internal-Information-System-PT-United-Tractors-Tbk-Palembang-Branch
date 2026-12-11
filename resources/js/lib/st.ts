import {t,formatLocale} from './i18n';
export const labels:Record<string,string>={
    pending:'Menunggu persetujuan',approved:'Disetujui',rejected:'Ditolak',waiting:'Belum mencapai tahap ini',not_reached:'Tahap dihentikan',
    not_ready:'Menunggu persetujuan akhir',not_applicable:'Tidak berlaku',ready:'Siap diproses Cashier',awaiting_cashout:'ST telah diproses · Menunggu kas keluar',
    stage_activated:'Tahap persetujuan diaktifkan',execution_ready:'Pemrosesan Cashier tersedia',completed:'Selesai',processed:'ST diproses di aplikasi internal',submitted:'Pengajuan diterima',pdf_download:'Unduhan formulir',pdf_print:'Pembukaan formulir cetak',
    total:'Semua',near:'Mendekati keberangkatan',overdue:'Keberangkatan terlewat',target:'Target terlewat',delayed:'Tahap tertunda',
    test_transport:'Transport email uji',accepted:'Diterima penyedia email',unavailable:'Email belum aktif',unknown:'Perlu pemeriksaan',obsolete:'Sudah tidak relevan',
    sending:'Sedang dikirim',failed:'Pengiriman gagal',simulation:'Simulasi',in_app_only:'Hanya notifikasi portal',
};
export const label=(value:string)=>labels[value]?t(labels[value]):value;
export const role=(value:string)=>value==='SUPERVISOR'?'SPV':value;
export const money=(value:number|null)=>value===null?t('Belum dirinci'):'Rp'+value.toLocaleString('id-ID');
export const date=(value:string)=>new Intl.DateTimeFormat(formatLocale(),{timeZone:'Asia/Jakarta',day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(value.length===10?value+'T00:00:00+07:00':value));
export const time=(value:string|null)=>value?new Intl.DateTimeFormat(formatLocale(),{timeZone:'Asia/Jakarta',dateStyle:'medium',timeStyle:'short'}).format(new Date(value))+' WIB':'—';
export const hours=(value:string,until?:string|null)=>Math.max(0, Math.floor(((until?Date.parse(until):Date.now())-Date.parse(value))/3600000));
export function today(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
export const days=(departure:string)=>Math.round((Date.parse(departure)-Date.parse(today()))/86400000);
export type Step={id:number;role:string;user_id:number;assigned_name:string;decider_name:string|null;status:string;activated_at:string|null;decided_at:string|null;note:string|null};
export type StRecord={id:number;reference:string;name:string;nrp:string;department:string;classification:string;branch:string;destination:string;purpose:string;departure:string;return_date:string;
    advance:number;rough:boolean;expenses:Record<string,number|null>;subtotal:number|null;approval:string;execution:string;submitted_at:string;steps:Step[];customer:string|null;allocation:string|null;sr_number:string|null;nomor?:string|null};
export type Mode='cashier'|'approver'|'mine';
export const scope=(guest:boolean,mode:Mode)=>guest?'/public/st/history':mode==='mine'?'/st/mine':'/st/tasks';
