import {Head, Link, useForm} from '@inertiajs/react';
import {useRef, useState} from 'react';
import BrandLogo from '../components/BrandLogo';
import {Button} from '../components/portal';
import {t} from '../lib/i18n';
import './login-card.css';

/** Sign-in as your staff card: the ID appears on the card as you type, and "Tempelkan kartu" slides it into the reader at the gate. */
export default function LoginCard() {
    const form = useForm({employee_id: '', password: ''});
    const [show, setShow] = useState(false);
    const [tapping, setTapping] = useState(false);
    const id = useRef<HTMLInputElement>(null);
    const error = form.errors.employee_id ?? form.errors.password;
    const initials = form.data.employee_id.split(/[._\s-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
    const tap = () => {
        setTapping(true);
        form.post('/login', {
            onError: () => { setTapping(false); form.reset('password'); id.current?.focus(); },
            onFinish: () => form.reset('password'),
        });
    };
    return <main className="kartu-desk" id="main-content">
        <Head title={t('Masuk')}/>
        <nav className="kartu-links"><Link href="/">← {t('Layanan')}</Link><a href="/masuk?tampilan=biasa">{t('Tampilan biasa')}</a></nav>
        <h1 className="kartu-title">{t('Tempelkan kartu untuk masuk')}</h1>
        <form className="kartu-form" onSubmit={(event) => { event.preventDefault(); tap(); }}>
            <div className={'kartu-slot-area' + (tapping ? ' is-tapping' : '')}>
                <div className="kartu-card">
                    <div className="kartu-band"><span className="kartu-hole" aria-hidden="true"/><span>Portal UT Palembang</span></div>
                    <div className="kartu-body">
                        <div className="kartu-who">
                            <span className="kartu-photo" aria-hidden="true">{initials || '?'}</span>
                            <span><span className="kartu-kind">{t('Kartu pegawai')}</span><strong className="kartu-name">{form.data.employee_id || t('ID kamu')}</strong><BrandLogo className="kartu-logo"/></span>
                        </div>
                        <label className="kartu-field">{t('ID pegawai')}
                            <input ref={id} autoComplete="username" required autoFocus value={form.data.employee_id} onChange={(e) => form.setData('employee_id', e.target.value)}/></label>
                        <div className="kartu-field"><label htmlFor="kartu-password">{t('Password')}</label>
                            <span className="kartu-password"><input id="kartu-password" type={show ? 'text' : 'password'} autoComplete="current-password" required value={form.data.password} onChange={(e) => form.setData('password', e.target.value)}/>
                                <button type="button" aria-pressed={show} onClick={() => setShow(!show)}>{t(show ? 'Sembunyikan' : 'Lihat')}</button></span></div>
                        <span className="kartu-barcode" aria-hidden="true"/>
                    </div>
                </div>
            </div>
            <div className="kartu-reader">
                <span className="kartu-led" data-state={error ? 'no' : form.processing ? 'busy' : 'ready'} aria-hidden="true"/>
                {error ? <p role="alert">{error}</p> : <p role="status">{form.processing ? t('Membaca kartu…') : t('Pembaca siap.')}</p>}
            </div>
            <Button type="submit" variant="primary" busy={form.processing} busyLabel={t('Membaca kartu…')}>{t('Tempelkan kartu')}</Button>
        </form>
        <p className="kartu-help">{t('Lupa password? Hubungi admin cabang.')}</p>
    </main>;
}
