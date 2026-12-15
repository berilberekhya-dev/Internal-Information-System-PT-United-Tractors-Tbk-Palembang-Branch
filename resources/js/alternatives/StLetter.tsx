import {Head, Link, router, useForm} from '@inertiajs/react';
import {useRef, useState, type ReactNode} from 'react';
import BrandLogo from '../components/BrandLogo';
import {Button} from '../components/portal';
import {wibDate, wibDateTime} from '../lib/format';
import {t} from '../lib/i18n';
import {ApiError, jsonApi} from '../lib/json-api';
import {days, money, role, today, type Mode, type StRecord} from '../lib/st';
import {uuid} from '../lib/uuid';
import './surat.css';

// The alternative Surat Tugas screens: the letter itself is the form, and progress is the stamps and signatures on it.
// Same server contract as the normal screens; nothing about who may decide or what a decision does changes.
type SignState = 'submitted' | 'approved' | 'rejected' | 'pending' | 'waiting' | 'not_reached';
type Signature = {title: string; name: string; state: SignState; time?: string; note?: string | null};
const STAMP: Record<SignState, string> = {submitted: 'Diajukan', approved: 'Disetujui', rejected: 'Ditolak', pending: 'Menunggu', waiting: '', not_reached: 'Tidak dilanjutkan'};

function Signatures({items}: {items: Signature[]}) {
    return <ol className="surat-signs" aria-label={t('Tanda tangan dan stempel')}>{items.map((s, i) => <li key={i} data-state={s.state}>
        <span className="surat-sign-title">{s.title}</span>
        <span className="surat-sign-area">{STAMP[s.state] && <span className="surat-stamp">{t(STAMP[s.state])}{s.time && <small>{s.time}</small>}</span>}</span>
        <span className="surat-sign-name">{s.name}</span>
        {s.note && <span className="surat-sign-note">“{s.note}”</span>}
    </li>)}</ol>;
}

function Sheet({number, stamp, tone, children, title}: {number: string; stamp?: string; tone?: 'ok' | 'no' | 'ink'; children: ReactNode; title?: React.Ref<HTMLHeadingElement>}) {
    return <article className="surat">
        {stamp && <span className="surat-big-stamp" data-tone={tone}>{stamp}</span>}
        <header className="surat-head"><BrandLogo/><p>United Tractors · {t('Cabang Palembang')}</p></header>
        <h1 ref={title} tabIndex={-1}>{t('Surat Tugas')}</h1>
        <p className="surat-number">{number}</p>
        {children}
    </article>;
}

const Line = ({label, children}: {label: string; children: ReactNode}) => <div className="surat-line"><span className="surat-label">{label}</span><span className="surat-value">{children}</span></div>;

type FormProps = {identity: {name: string; nrp: string; department: string; email: string}; route: {role: string; assigned_name: string}[]; categories: string[]; routeToken: string; issue: string | null; previous: number | null; guest?: boolean};

export function LetterForm({identity, route, categories, routeToken, issue, previous, guest = false}: FormProps) {
    const [step, setStep] = useState<'tulis' | 'periksa' | 'cap'>('tulis');
    const [key] = useState(uuid);
    const heading = useRef<HTMLHeadingElement>(null);
    const f = useForm({submission_key: key, route_token: routeToken, previous_id: previous, departure: '', return_date: '', destination: '', customer: '', sr_number: '', allocation: '', purpose: '',
        advance: '', rough: false, expenses: Object.fromEntries(categories.map((c) => [c, ''])) as Record<string, string>});
    const filled = Object.values(f.data.expenses).filter((v) => v !== '');
    const subtotal = filled.length ? filled.reduce((a, v) => a + Number(v), 0) : null;
    const writing = step === 'tulis';
    const base = guest ? '/public/st' : '/st';
    const errors = f.errors as Record<string, string>;
    const err = (name: string) => errors[name] && <span className="surat-error" role="alert">{errors[name]}</span>;
    const other = Object.entries(errors).filter(([name]) => !['departure', 'return_date', 'destination', 'customer', 'sr_number', 'allocation', 'purpose', 'advance'].includes(name));

    async function send() {
        setStep('cap');
        f.clearErrors();
        try {
            const [result] = await Promise.all([jsonApi(base + '/new', 'POST', {...f.data, route_token: routeToken}), new Promise((r) => setTimeout(r, 700))]);
            router.visit(result.destination);
        } catch (error) {
            f.setError(error instanceof ApiError && Object.keys(error.errors).length
                ? Object.fromEntries(Object.entries(error.errors).map(([k, v]) => [k, v.join(' ')]))
                : {submission: t('Pengajuan belum dapat dikonfirmasi. Periksa koneksi dan coba lagi.')});
            setStep('tulis');
        }
    }
    const turn = (next: 'tulis' | 'periksa') => { setStep(next); window.scrollTo(0, 0); heading.current?.focus({preventScroll: true}); };
    const text = (name: 'destination' | 'customer' | 'sr_number' | 'allocation', label: string, required = true) => <Line label={label}>
        {writing ? <input aria-label={label} required={required} maxLength={255} value={f.data[name]} placeholder={required ? '' : t('opsional')} onChange={(e) => f.setData(name, e.target.value)}/> : f.data[name] || '—'}{err(name)}</Line>;
    const day = (name: 'departure' | 'return_date', label: string) => <Line label={label}>
        {writing ? <input type="date" aria-label={label} required min={name === 'return_date' ? f.data.departure : undefined} value={f.data[name]} onChange={(e) => f.setData(name, e.target.value)}/> : f.data[name] ? wibDate(f.data[name], 'long') : '—'}{err(name)}</Line>;

    return <div className="surat-desk">
        <Head title={t('Surat Tugas')}/>
        <nav className="surat-links"><Link href={guest ? '/public/st/history' : '/pekerjaan'}>← {t('Kembali')}</Link><a href="?tampilan=biasa">{t('Tampilan biasa')}</a></nav>
        {issue && <p className="surat-alert" role="alert">{issue}</p>}
        {other.map(([name, message]) => <p key={name} className="surat-alert" role="alert">{message} {name === 'route_token' && <button type="button" onClick={() => router.reload({only: ['route', 'routeToken', 'issue']})}>{t('Muat ulang rute')}</button>}</p>)}
        <form onSubmit={(e) => { e.preventDefault(); if (step === 'tulis') turn('periksa'); else if (step === 'periksa') void send(); }}>
            <Sheet number={t('Pengajuan, belum bernomor')} stamp={step === 'cap' ? t('Diajukan') : undefined} tone="ink" title={heading}>
                <p>{writing ? t('Isi bagian bergaris seperti mengisi surat. Kamu bisa memeriksanya sebelum dikirim.') : t('Baca suratmu sekali lagi sebelum distempel dan dikirim.')}</p>
                <div className="surat-lines">
                    <Line label={t('Nama')}>{identity.name}</Line><Line label="NRP">{identity.nrp}</Line><Line label={t('Bagian')}>{identity.department}</Line>
                </div>
                <p>{t('Mengajukan penugasan perjalanan dinas sebagai berikut.')}</p>
                <div className="surat-lines">
                    {text('destination', t('Tujuan'))}{text('customer', t('Customer'), false)}{text('sr_number', t('SR. Nomor'), false)}{text('allocation', t('Beban'), false)}
                    {day('departure', t('Berangkat'))}{day('return_date', t('Kembali'))}
                    <Line label={t('Keperluan')}>{writing ? <textarea aria-label={t('Keperluan')} required maxLength={5000} rows={3} value={f.data.purpose} onChange={(e) => f.setData('purpose', e.target.value)}/> : <span className="surat-long">{f.data.purpose || '—'}</span>}{err('purpose')}</Line>
                </div>
                {f.data.departure && f.data.departure < today() && <p className="surat-alert" role="status">{t('Tanggal berangkat sudah lewat. Pengajuan tetap bisa dikirim dan langsung ditandai Lewat target.')}</p>}
                {f.data.departure && days(f.data.departure) >= 0 && days(f.data.departure) <= 3 && <p className="surat-alert" role="status">{t('Keberangkatan sudah dekat (H-:n). Penyetuju akan diingatkan lebih sering.', {n: days(f.data.departure)})}</p>}
                <h2>{t('Estimasi biaya')}</h2>
                <table className="surat-costs"><tbody>
                    <tr><th scope="row">{t('Uang muka')}</th><td>{writing ? <input type="number" aria-label={t('Uang muka')} required inputMode="numeric" min={f.data.rough ? 1 : 0} max={999999999999} value={f.data.advance} onChange={(e) => f.setData('advance', e.target.value)}/> : money(Number(f.data.advance))}{err('advance')}</td></tr>
                    {categories.map((c) => <tr key={c}><th scope="row">{c}</th><td>{writing ? <input type="number" aria-label={c} inputMode="numeric" min={0} max={999999999999} value={f.data.expenses[c]} onChange={(e) => f.setData('expenses', {...f.data.expenses, [c]: e.target.value})}/> : f.data.expenses[c] === '' ? '—' : money(Number(f.data.expenses[c]))}</td></tr>)}
                    <tr className="surat-total"><th scope="row">{t('Total rincian')}</th><td>{subtotal === null ? t('Belum dirinci') : money(subtotal)}</td></tr>
                </tbody></table>
                <label className="surat-check">{writing ? <input type="checkbox" checked={f.data.rough} onChange={(e) => f.setData('rough', e.target.checked)}/> : <span aria-hidden="true">{f.data.rough ? '☑' : '☐'}</span>}<span>{t('Gunakan nominal uang muka sebagai estimasi kasar total biaya perjalanan dinas.')}</span></label>
                <Signatures items={[{title: t('Pemohon'), name: identity.name, state: 'waiting'}, ...route.map((s): Signature => ({title: role(s.role), name: s.assigned_name, state: 'waiting'}))]}/>
            </Sheet>
            <div className="surat-actions">
                {step !== 'tulis' && <Button variant="secondary" onClick={() => turn('tulis')} disabled={step === 'cap'} disabledReason={t('Sedang dikirim')}>{t('Ubah isian')}</Button>}
                <Button type="submit" variant="primary" busy={step === 'cap'} busyLabel={t('Menstempel…')} disabled={!!issue} disabledReason={issue ?? undefined}>{t(step === 'tulis' ? 'Periksa surat' : 'Stempel dan kirim')}</Button>
            </div>
        </form>
    </div>;
}

type EventRow = {kind: string; actor_name: string | null; note: string | null; created_at: string};

export function LetterView({nomor, record: r, mode, actorId, events, onDecide, cashier, dialogs, back}: {nomor: string; record: StRecord; mode: Mode; actorId: number | null; events: EventRow[]; onDecide: (d: 'approved' | 'rejected') => void; cashier: ReactNode; dialogs: ReactNode; back: string}) {
    const active = r.steps.find((s) => s.status === 'pending');
    const mine = mode === 'approver' && active?.user_id === actorId;
    const done = (kind: string) => events.find((e) => e.kind === kind);
    const steps: Signature[] = r.steps.map((s) => ({title: role(s.role), name: s.decider_name || s.assigned_name, state: s.status as SignState, time: s.decided_at ? wibDateTime(s.decided_at) : undefined, note: s.note}));
    const office: Signature[] = r.approval === 'approved' ? (['processed', 'completed'] as const).map((kind) => { const e = done(kind); return {title: t(kind === 'processed' ? 'ST diproses' : 'Kas keluar'), name: e?.actor_name ?? 'Cashier', state: e ? 'approved' : 'waiting', time: e ? wibDateTime(e.created_at) : undefined}; }) : [];
    const [stamp, tone] = r.approval === 'rejected' ? [t('Ditolak'), 'no' as const] : r.execution === 'completed' ? [t('Selesai'), 'ok' as const] : r.approval === 'approved' ? [t('Disetujui'), 'ok' as const] : [t('Diajukan'), 'ink' as const];
    const filled = Object.entries(r.expenses).filter(([, v]) => v != null);
    return <div className="surat-desk">
        <Head title={t('Surat Tugas') + ' ' + nomor}/>
        <nav className="surat-links"><Link href={back}>← {t('Kembali ke daftar pengajuan')}</Link><a href="?tampilan=biasa">{t('Tampilan biasa')}</a></nav>
        <Sheet number={t('Nomor pengajuan :ref', {ref: nomor})} stamp={stamp} tone={tone}>
            <div className="surat-lines"><Line label={t('Nama')}>{r.name}</Line><Line label="NRP">{r.nrp}</Line><Line label={t('Bagian')}>{r.department} · {r.classification}</Line></div>
            <p>{t('Mengajukan penugasan perjalanan dinas sebagai berikut.')}</p>
            <div className="surat-lines">
                <Line label={t('Tujuan')}>{r.destination}</Line>{r.customer && <Line label={t('Customer')}>{r.customer}</Line>}{r.sr_number && <Line label={t('SR. Nomor')}>{r.sr_number}</Line>}{r.allocation && <Line label={t('Beban')}>{r.allocation}</Line>}
                <Line label={t('Berangkat')}>{wibDate(r.departure, 'long')}</Line><Line label={t('Kembali')}>{wibDate(r.return_date, 'long')}</Line>
                <Line label={t('Keperluan')}><span className="surat-long">{r.purpose}</span></Line>
            </div>
            <h2>{t('Estimasi biaya')}</h2>
            <table className="surat-costs"><tbody>
                <tr><th scope="row">{t('Uang muka')}</th><td>{money(r.advance)}</td></tr>
                {filled.map(([c, v]) => <tr key={c}><th scope="row">{c}</th><td>{money(v as number)}</td></tr>)}
                <tr className="surat-total"><th scope="row">{t('Total rincian')}</th><td>{money(r.subtotal)}</td></tr>
            </tbody></table>
            <Signatures items={[{title: t('Pemohon'), name: r.name, state: 'submitted', time: wibDateTime(r.submitted_at)}, ...steps, ...office]}/>
        </Sheet>
        {mine && <div className="surat-actions" id="st-decision">
            <Button variant="secondary" onClick={() => onDecide('rejected')}>{t('Tolak dengan alasan')}</Button>
            <Button variant="primary" onClick={() => onDecide('approved')}>{t('Bubuhkan persetujuan')}</Button></div>}
        {mode === 'cashier' && cashier}
        {mode === 'mine' && r.approval === 'rejected' && <div className="surat-actions"><Button href={'/layanan/surat-tugas/baru?previous=' + r.id}>{t('Buat pengajuan perbaikan')}</Button></div>}
        {dialogs}
    </div>;
}
