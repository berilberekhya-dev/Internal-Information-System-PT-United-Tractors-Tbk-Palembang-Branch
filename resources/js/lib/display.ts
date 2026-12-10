import type {Vehicle} from '../types';
import {t,formatLocale} from './i18n.ts';
export const labels:Record<string,string>={pending:'Menunggu izin',approved:'Diizinkan',rejected:'Ditolak',held:'Ditahan',stale:'Perlu diperbarui',cancelled:'Dibatalkan',open:'Open',close:'Close',assigned:'Penugasan',in_progress:'Sedang dikerjakan',awaiting_verification:'Menunggu verifikasi pelapor',closed:'Selesai',normal:'Normal',problem:'Bermasalah',maintenance:'Perawatan',suboptimal:'Tidak optimal',official:'Dinas',shared:'Bersama',training:'Pelatihan',qualification:'Kualifikasi / sertifikasi',achievement:'Pencapaian',announcement:'Informasi',created:'Dilaporkan',pic_reassigned:'PIC dialihkan',reassigned:'Dialihkan',resolved:'Hasil dikirim',accepted:'Hasil diterima'};
export const caseStage=(value:string)=>t(({assigned:'Menunggu penunjukan PIC',in_progress:'Sedang dikerjakan',awaiting_verification:'Menunggu verifikasi pelapor',closed:'Selesai'} as Record<string,string>)[value]??value);
export const label=(value:string)=>t(labels[value]??value);
export const date=(value:string|null|undefined,withTime=true)=>value?new Intl.DateTimeFormat(formatLocale(),{timeZone:'Asia/Jakarta',day:'2-digit',month:'short',year:'numeric',...(withTime?{hour:'2-digit',minute:'2-digit'}:{})}).format(new Date(value)):'—';
export const day=(value:string)=>value.slice(0,10);
export const formatDay=(value:string)=>date(value.slice(0,10)+'T00:00:00+07:00',false);
export function permitState(v:Vehicle,today:string){if(v.kind==='official'||v.portal_enabled===false||v.active===false)return {allowed:false,label:t('Kendaraan di luar layanan portal')};if(v.current_request?.permit_revoked_at)return {allowed:false,label:t('Izin keluar dicabut')};if(v.borrower?.active===false)return {allowed:false,label:t('Akun peminjam tidak aktif.')};if(v.condition!=='normal')return {allowed:false,label:t(v.condition==='maintenance'?'Dalam perawatan':'Kondisi perlu ditindaklanjuti')};if(v.current_request?.status!=='approved'||day(v.current_request.inspection_on)!==today||!v.valid_p2h_on||day(v.valid_p2h_on)!==today)return {allowed:false,label:t('Belum ada izin hari ini')};return {allowed:true,label:t('Diizinkan')};}
export function initials(name:string){return name.split(' ').filter(w=>w!=='·').slice(0,2).map(w=>w[0]).join('').toUpperCase();}

export function age(value:string){const minutes=Math.max(0,Math.floor((Date.now()-new Date(value).getTime())/60000));return minutes<60?t(':n menit',{n:minutes}):minutes<1440?t(':n jam',{n:Math.floor(minutes/60)}):t(':n hari',{n:Math.floor(minutes/1440)});}

// DEC-067 visual cue only (no SLA): an open item waiting longer than this many days is highlighted in lists and summaries.
export const WAIT_CUE_DAYS=3;
export const overdue=(value:string|null|undefined,days=WAIT_CUE_DAYS)=>!!value&&Date.now()-new Date(value).getTime()>days*864e5;
