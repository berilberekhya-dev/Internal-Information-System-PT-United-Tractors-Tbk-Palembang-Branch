import {CarFront,ClipboardList,Laptop,Headphones,Mail,MessageSquare} from 'lucide-react';
export type PortalLink={href:string;name:string;icon:typeof Mail;hint?:string};
// The service catalog (Layanan). The workspace navigation itself is chosen by the server (App\Support\PortalNav).
export const serviceLinks:PortalLink[]=[
 {href:'/st/mine',name:'Pengajuan Surat Tugas',icon:ClipboardList,hint:'Ajukan perjalanan dinas dan pantau persetujuannya.'},
 {href:'/surat',name:'Register nomor surat keluar',icon:Mail,hint:'Daftarkan surat dan dapatkan nomor surat keluar.'},
 {href:'/vehicles?action=create',name:'Pinjam kendaraan',icon:CarFront,hint:'Pilih kendaraan bersama dan ajukan pemakaian.'},
 {href:'/cases/create?kind=it',name:'Bantuan IT',icon:Headphones,hint:'Sampaikan kendala perangkat atau aplikasi kepada tim IT.'},
 {href:'/cases/create?kind=finding',name:'Laporkan temuan',icon:ClipboardList,hint:'Kirim lokasi, foto, dan penjelasan untuk ditindaklanjuti.'},
 {href:'/aset?scope=mine',name:'Perangkat saya',icon:Laptop,hint:'Lihat dan cocokkan perangkat yang Anda gunakan.'},
 {href:'/feedback',name:'Feedback & Bug',icon:MessageSquare,hint:'Bagikan kendala dan ide untuk perbaikan portal.'},
];
