import {Head, Link} from '@inertiajs/react';
import {useEffect, useRef, useState} from 'react';
import BrandLogo from '../components/BrandLogo';
import {SignInLink} from '../components/PortalEntry';
import {Button} from '../components/portal';
import {wibDate} from '../lib/format';
import {t} from '../lib/i18n';
import './loket.css';

type Services = Record<string, [string, string, string]>;

// What to have ready before the form; each line matches what that form asks for.
const BRING: Record<string, string[]> = {
    it: ['Email untuk menerima kode verifikasi', 'Nama dan NRP', 'Jenis perangkat yang bermasalah, foto boleh'],
    vehicle: ['Email untuk menerima kode verifikasi', 'Nama dan NRP', 'Kendaraan yang dipilih, hasil pemeriksaan dan kilometer'],
    feedback: ['Email untuk menerima kode verifikasi', 'Halaman atau modul yang kamu komentari', 'Tangkapan layar boleh'],
    'surat-tugas': ['Email yang terdaftar di direktori cabang', 'Tanggal berangkat dan kembali, tujuan, keperluan', 'Perkiraan biaya'],
    finding: ['Email untuk menerima kode verifikasi', 'Nama, NRP dan lokasi temuan', 'Paling sedikit satu foto'],
};

/** A service counter: press a numbered button and the counter prints a guide ticket with what to bring, then opens the form. */
export default function Loket({services}: {services: Services}) {
    const [picked, setPicked] = useState<string | null>(null);
    const [printed, setPrinted] = useState(0);
    const ticket = useRef<HTMLElement>(null);
    useEffect(() => { if (picked) ticket.current?.focus({preventScroll: false}); }, [printed]);
    const entries = Object.entries(services);
    return <div className="loket">
        <Head title={t('Loket layanan')}/>
        <header className="loket-bar"><a href="/" aria-label={t('Beranda UT Palembang')}><BrandLogo/></a>
            <div><Link href="/public/requests">{t('Lacak pengajuan')}</Link><SignInLink className="loket-signin">{t('Masuk')}</SignInLink></div></header>
        <main id="main-content" className="loket-main" tabIndex={-1}>
            <div className="loket-window">
                <h1>{t('Loket layanan')}</h1>
                <p className="loket-bubble">{picked ? t('Ini tiketmu untuk :name. Siapkan yang tertulis, lalu isi formulirnya.', {name: t(services[picked][0])}) : t('Selamat datang. Mau urus apa hari ini? Tekan salah satu tombol.')}</p>
            </div>
            <div className="loket-counter">
                <ol className="loket-buttons">{entries.map(([key, [name, line]], i) => <li key={key}>
                    <button type="button" aria-pressed={picked === key} onClick={() => { setPicked(key); setPrinted((n) => n + 1); }}>
                        <span className="loket-number" aria-hidden="true">{i + 1}</span><span><strong>{t(name)}</strong><span>{t(line)}</span></span></button></li>)}</ol>
                <div className="loket-printer">
                    <span className="loket-slot" aria-hidden="true"/>
                    {picked ? <article key={printed} ref={ticket} tabIndex={-1} className="loket-ticket" aria-label={t('Tiket panduan')}>
                        <p className="loket-ticket-head">{t('Tiket panduan')} · {wibDate(new Date())}</p>
                        <h2>{t(services[picked][0])}</h2>
                        <h3>{t('Siapkan')}</h3><ul>{(BRING[picked] ?? []).map((item) => <li key={item}>{t(item)}</li>)}</ul>
                        <h3>{t('Alurnya')}</h3><ol><li>{t('Verifikasi email dengan kode')}</li><li>{t('Isi, lalu periksa jawaban')}</li><li>{t('Kirim dan lacak lewat email yang sama')}</li></ol>
                        <div className="loket-ticket-actions"><Button variant="primary" href={'/public/services/' + picked}>{t('Isi formulir')}</Button><Button variant="quiet" onClick={() => setPicked(null)}>{t('Tutup tiket')}</Button></div>
                    </article> : <p className="loket-empty">{t('Tiketmu keluar di sini.')}</p>}
                </div>
            </div>
        </main>
        <footer className="loket-foot"><Link href="/">{t('Kembali ke tampilan biasa')}</Link></footer>
    </div>;
}
