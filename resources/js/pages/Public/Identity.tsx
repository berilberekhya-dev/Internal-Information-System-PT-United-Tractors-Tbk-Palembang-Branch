import {Head, Link, useForm} from '@inertiajs/react';
import {Mail, ShieldCheck} from 'lucide-react';
import {useState} from 'react';
import {Errors, Field, Panel} from '../../components/UI';
import {uuid} from '../../lib/uuid';
import PublicShell from './Shell';

type Props = { stService?:boolean; requireProfile: boolean; pendingEmail: string|null; simulationCode: string|null; simulation: boolean; mailReady: boolean };

export default function Identity({stService, requireProfile, pendingEmail, simulationCode, simulation, mailReady}: Props) {
    const send = useForm({email: '', name: '', employee_id: '', profile: requireProfile});
    const verify = useForm({code: ''});
    const [showSendForm, setShowSendForm] = useState(false);
    const fillSample = () => {
        send.setData({name:'Pemohon Contoh', employee_id:'001234', email:'uji-'+uuid().slice(0,8)+'@example.test', profile:requireProfile});
        send.clearErrors();
    };

    return <PublicShell endSession={false}>
        <Head title="Verifikasi email"/>
        <div className="public-form">
            <Link className="text-link" href="/">← Layanan</Link>
            <div className="public-form-intro">
                <span className="public-form-icon" aria-hidden="true"><ShieldCheck size={22}/></span>
                <div>
                    {requireProfile && <span className="public-step">Langkah 1 dari 2 · Verifikasi email</span>}
                    <h1>{requireProfile ? 'Identitas pemohon' : 'Cek pengajuan saya'}</h1>
                </div>
            </div>
            {simulation && !stService && !pendingEmail && <div className="inline-warning public-simulation">
                <p>Uji Wi-Fi memakai NRP fiktif dan email @example.test. Kode muncul di layar.</p>
                {requireProfile && <button type="button" className="text-button" onClick={fillSample}>Isi data simulasi</button>}
            </div>}
            {stService && <p>Gunakan email yang tercatat pada data pegawai cabang. Jika data belum sesuai, hubungi pengelola data pegawai.</p>}
            {!simulation && !mailReady && <p className="inline-warning">Pengiriman kode belum tersedia di alamat portal ini.</p>}
            {pendingEmail && <Panel title={simulationCode ? 'Masukkan kode simulasi' : 'Masukkan kode dari email'}>
                <form className="panel-body stack" onSubmit={event => {event.preventDefault(); verify.post('/public/identity/verify');}}>
                    <p>{simulationCode ? 'Kode untuk' : 'Kode dikirim ke'} <strong>{pendingEmail}</strong> dan berlaku 10 menit.</p>
                    {simulationCode && <p role="status">Kode simulasi <strong data-testid="simulation-code">{simulationCode}</strong></p>}
                    <Errors errors={verify.errors}/>
                    <Field label="Kode verifikasi" name="code" error={verify.errors.code} required>
                        <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={verify.data.code} onChange={event => verify.setData('code', event.target.value)}/>
                    </Field>
                    <button className="button primary" disabled={verify.processing}>{verify.processing ? 'Memeriksa…' : 'Verifikasi email'}</button>
                    <button type="button" className="text-button" aria-expanded={showSendForm}
                        onClick={() => setShowSendForm(current => !current)}>Kirim ulang atau ubah email</button>
                </form>
            </Panel>}
            {(!pendingEmail || showSendForm) && <Panel title={pendingEmail ? 'Kirim ulang atau ubah email' : 'Kirim kode verifikasi'}>
                <form className="panel-body stack" onSubmit={event => {event.preventDefault(); send.post('/public/identity/code',{onSuccess:()=>setShowSendForm(false)});}}>
                    <p>Kode diperlukan untuk membuka kembali pengajuan dari email ini.</p>
                    <Errors errors={send.errors}/>
                    {requireProfile && <>
                        <Field label="Nama lengkap" name="name" error={send.errors.name} required><input autoComplete="name" value={send.data.name} onChange={event => send.setData('name', event.target.value)} maxLength={160} required/></Field>
                        <Field label="NRP" name="employee_id" error={send.errors.employee_id} required><input autoComplete="off" placeholder={simulation ? 'Contoh: 001234' : undefined} value={send.data.employee_id} onChange={event => send.setData('employee_id', event.target.value)} maxLength={40} required/></Field>
                    </>}
                    <Field label="Email" name="email" error={send.errors.email} required><input type="email" autoComplete="email" value={send.data.email} onChange={event => send.setData('email', event.target.value)} maxLength={254} required/></Field>
                    <button className="button primary" disabled={send.processing || (!mailReady&&!simulation)}><Mail size={18}/>{send.processing ? 'Mengirim…' : 'Kirim kode'}</button>
                </form>
            </Panel>}
        </div>
    </PublicShell>;
}
