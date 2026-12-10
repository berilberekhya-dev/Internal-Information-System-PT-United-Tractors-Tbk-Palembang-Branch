import {LayoutGrid,Grid2X2,CarFront,ClipboardList,Laptop,CalendarCheck,Headphones,ChartNoAxesCombined,ShieldCheck,Users,Settings2,CalendarDays,Mail,Award,UserRound,MessageSquare} from 'lucide-react';
import type {User} from '../types';
export type PortalLink={href:string;name:string;icon:typeof LayoutGrid;hint?:string};
export type PortalGroup={id:string;name:string;links:PortalLink[]};
export const serviceLinks:PortalLink[]=[
 {href:'/st/mine',name:'Pengajuan Surat Tugas',icon:ClipboardList,hint:'Ajukan perjalanan dinas dan pantau persetujuannya.'},
 {href:'/letters',name:'Register nomor surat keluar',icon:Mail,hint:'Daftarkan surat dan dapatkan nomor surat keluar.'},
 {href:'/vehicles?action=create',name:'Pinjam kendaraan',icon:CarFront,hint:'Pilih kendaraan bersama dan ajukan pemakaian.'},
 {href:'/cases/create?kind=it',name:'Bantuan IT',icon:Headphones,hint:'Sampaikan kendala perangkat atau aplikasi kepada tim IT.'},
 {href:'/cases/create?kind=finding',name:'Laporkan temuan',icon:ClipboardList,hint:'Kirim lokasi, foto, dan penjelasan untuk ditindaklanjuti.'},
 {href:'/assets?scope=mine',name:'Perangkat saya',icon:Laptop,hint:'Lihat dan cocokkan perangkat yang Anda gunakan.'},
 {href:'/feedback',name:'Feedback & Bug',icon:MessageSquare,hint:'Bagikan kendala dan ide untuk perbaikan portal.'},
];
export function portalNavigation(u:User,canApprove=false){
 const has=(cap:string)=>u.capabilities.includes(cap);
 const work:PortalLink[]=[
  ...(u.st_duty?[{href:'/st/tasks',name:'Antrean Surat Tugas',icon:ClipboardList}]:[]),
  ...(u.is_head?[{href:'/adm/dashboard',name:'Dashboard operasional',icon:ChartNoAxesCombined},{href:'/cases?kind=all&scope=all',name:'Ringkasan laporan cabang',icon:ClipboardList}]:[]),
  ...(canApprove?[{href:'/vehicles?scope=approvals&status=pending',name:'Persetujuan kendaraan',icon:CarFront}]:[]),
  ...(['ADH','SECRETARY'].includes(u.role_code)?[{href:'/letters',name:'Register nomor surat keluar',icon:Mail}]:[]),
  ...(u.team_ids.length?[{href:'/cases?kind=all&scope=team&assigned=me&status=open&actionable=1',name:'Tugas saya',icon:ClipboardList},{href:'/cases?kind=finding&scope=team',name:'Penanganan temuan',icon:ClipboardList}]:[]),
  ...(u.team_codes.includes('IT')?[{href:'/cases?kind=it&scope=team',name:'Penanganan tiket IT',icon:Headphones}]:[]),
  ...(has('manage_information')?[{href:'/information',name:'Kelola informasi',icon:CalendarDays},{href:'/showcase',name:'Kelola pelatihan & pencapaian',icon:Award}]:[]),
  ...(has('manage_assets')?[{href:'/assets?scope=manage&claim_status=pending',name:'Verifikasi alokasi aset',icon:Laptop},{href:'/stocktakes',name:'Stock taking',icon:CalendarCheck}]:[]),
  ...(has('view_security')?[{href:'/security/vehicles',name:'Pemeriksaan izin',icon:ShieldCheck}]:[]),
  ...(u.can_manage_feedback?[{href:'/feedback',name:'Kelola feedback',icon:MessageSquare}]:[]),
 ];
 const admin:PortalLink[]=[
  ...(u.role_code==='SUPERADMIN'?[{href:'/admin/gate',name:'Pengelolaan pos',icon:ShieldCheck},{href:'/admin/email-deliveries',name:'Pengiriman email',icon:Mail}]:[]),
  ...(has('manage_users')?[{href:'/admin/users',name:'Pengguna & tim',icon:Users}]:[]),
  ...(has('manage_assets')?[{href:'/assets?scope=manage',name:'Kelola aset IT',icon:Laptop}]:[]),
  ...(has('manage_vehicles')?[{href:'/admin/vehicles',name:'Master kendaraan',icon:Settings2}]:[]),
  ...(u.capabilities.some(c=>['manage_users','manage_assets','manage_vehicles','manage_information'].includes(c))?[{href:'/admin/data-readiness',name:'Kesiapan data',icon:ShieldCheck}]:[]),
 ];
 const primary:PortalLink[]=[{href:'/home',name:'Beranda',icon:LayoutGrid},{href:'/services',name:'Layanan',icon:Grid2X2}];
 // Unread notifications live in the header bell (desktop) and the bottom nav (phone), not in the sidebar.
 const utility:PortalLink[]=[{href:'/feedback',name:'Feedback & Bug',icon:MessageSquare}];
 const groups:PortalGroup[]=[{id:'work',name:'Pekerjaan saya',links:work},{id:'personal',name:'Pengajuan saya',links:[...(u.role_code!=='CASHIER'?[{href:'/st/mine',name:'Pengajuan Surat Tugas',icon:Mail}]:[]),{href:'/letters',name:'Register nomor surat keluar',icon:Mail},{href:'/vehicles',name:'Pinjam kendaraan',icon:CarFront},{href:'/cases?kind=it&scope=mine',name:'Tiket saya',icon:Headphones},{href:'/cases?kind=finding&scope=mine',name:'Laporan saya',icon:ClipboardList},{href:'/assets?scope=mine',name:'Perangkat saya',icon:Laptop},{href:'/stocktakes',name:'Konfirmasi perangkat',icon:CalendarCheck}]},{id:'information',name:'Informasi',links:[{href:'/information',name:'Informasi cabang',icon:CalendarDays},{href:'/showcase',name:'Pelatihan & pencapaian',icon:Award}]},{id:'admin',name:'Pengelolaan',links:admin},{id:'account',name:'Akun',links:[{href:'/settings',name:'Pengaturan',icon:Settings2},{href:'/profile',name:'Profil',icon:UserRound}]}];
 // Each destination appears once per role: the first (most task-specific) place wins.
 const seen=new Set([...primary,...utility].map(link=>link.href));
 for(const group of groups)group.links=group.links.filter(link=>{if(seen.has(link.href))return false;seen.add(link.href);return true;});
 return {primary,utility,work,groups:groups.filter(group=>group.links.length)};
}
