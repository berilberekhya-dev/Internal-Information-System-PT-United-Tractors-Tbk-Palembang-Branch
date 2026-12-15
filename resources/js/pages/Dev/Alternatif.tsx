import {Head, Link} from '@inertiajs/react';

const items: {title: string; idea: string; alternative: string; current: string; account: string}[] = [
  {title: 'Masuk: kartu pegawai', idea: 'ID kamu muncul di kartu saat diketik, lalu kartu ditempelkan ke pembaca.', alternative: '/masuk?tampilan=kartu', current: '/masuk?tampilan=biasa', account: 'ID demo apa saja (keluar dulu bila sudah masuk)'},
  {title: 'Halaman depan: loket layanan', idea: 'Tombol bernomor mencetak tiket panduan: yang perlu disiapkan dan alurnya, lalu ke formulir.', alternative: '/?tampilan=loket', current: '/?tampilan=biasa', account: 'Tanpa masuk, atau sudah masuk'},
  {title: 'Halaman depan: truk pengantar', idea: 'Pilih masalahmu, truk mengantar ke layanan yang cocok.', alternative: '/?tampilan=main', current: '/?tampilan=biasa', account: 'Tanpa masuk, atau sudah masuk'},
  {title: 'Surat Tugas: surat hidup (ajukan)', idea: 'Formulirnya adalah suratnya: isi di garis surat, periksa, lalu stempel Diajukan.', alternative: '/layanan/surat-tugas/baru?tampilan=surat', current: '/layanan/surat-tugas/baru?tampilan=biasa', account: 'ar_officer.demo'},
  {title: 'Surat Tugas: surat hidup (setujui dan lacak)', idea: 'Kemajuan adalah stempel dan tanda tangan di surat yang sama; penyetuju membubuhkannya di surat.', alternative: '/st/tasks/1?tampilan=surat', current: '/st/tasks/1?tampilan=biasa', account: 'adh.demo atau cashier.demo'},
];

/** Local only: the alternative screens side by side with the current ones, so they can be compared before any is chosen. */
export default function Alternatif() {
  return <main style={{maxWidth: '46rem', margin: '0 auto', padding: '1.5rem'}} id="main-content">
    <Head title="Alternatif desain"/>
    <h1>Alternatif desain</h1>
    <p>Setiap alternatif berdampingan dengan versi sekarang. Belum ada yang menggantikan apa pun.</p>
    {items.map((item) => <section key={item.alternative} className="panel panel-body stack" style={{marginTop: '1rem'}}>
      <h2>{item.title}</h2><p>{item.idea}</p><p className="muted">Akun: {item.account}</p>
      <div className="actions"><Link className="button primary" href={item.alternative}>Buka alternatif</Link><Link className="button" href={item.current}>Versi sekarang</Link></div>
    </section>)}
  </main>;
}
