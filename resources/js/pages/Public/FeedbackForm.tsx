import {Head, Link, useForm} from '@inertiajs/react';
import {useState} from 'react';
import AnswerReview from '../../components/AnswerReview';
import {DraftStatus, PhotoUpload} from '../../components/DraftControls';
import {t} from '../../lib/i18n';
import {Errors, Field, Panel} from '../../components/UI';
import {useDraft, type DraftRecord} from '../../lib/drafts';
import {uuid} from '../../lib/uuid';
import PublicShell from './Shell';

export default function PublicFeedbackForm({draft: initial, types, pages}: {draft: DraftRecord|null; types: Record<string,string>; pages: Record<string,string>}) {
    const [key] = useState(() => String(initial?.payload.submission_key ?? uuid()));
    const fields = (payload: Record<string,unknown> = {}) => ({
        type: String(payload.type ?? 'bug'), title: String(payload.title ?? ''), page: String(payload.page ?? ''),
        description: String(payload.description ?? ''), expected_result: String(payload.expected_result ?? ''), submission_key: key,
    });
    const form = useForm(fields(initial?.payload));
    const draft = useDraft({type: 'feedback', publicDraft: true, data: form.data, initial, restore: payload => form.setData(fields(payload))});
    const [waiting, setWaiting] = useState(false);
    const [failure, setFailure] = useState('');
    // Every answer is checked on its own page before it is sent (plan 8.3); the browser has already validated the fields here.
    const [reviewing, setReviewing] = useState(false);
    const submit = async () => {
        if (waiting) return;
        setFailure('');
        setWaiting(true);
        try {
            const target = '/public/services/feedback';
            const reference = await draft.prepare(target);
            form.transform(data => ({...data, ...reference}));
            form.post(target, {onSuccess: () => draft.finish(), onError: () => setReviewing(false), onFinish: () => setWaiting(false),
                onNetworkError: () => setFailure('Koneksi terputus. Coba kirim lagi.')});
        } catch (error) {
            setFailure((error as Error).message);
            setWaiting(false);
        }
    };

    return <PublicShell><Head title="Feedback & Bug"/>
        <Link className="text-link" href="/">← Layanan</Link>
        <div className="public-form">
            <h1>Feedback &amp; Bug</h1>
            <DraftStatus draft={draft} guest/>
            {reviewing && <AnswerReview items={[['Jenis', types[form.data.type] ?? ''], ['Judul', form.data.title], ['Halaman / modul', pages[form.data.page] ?? ''], ['Uraian', form.data.description], ['Hasil yang diharapkan', form.data.expected_result], [t('Foto'), t(':n foto', {n: draft.record?.photos.length ?? 0})]]}
                onBack={() => setReviewing(false)} onSend={() => void submit()} sending={waiting} send="Kirim feedback"/>}
            <div hidden={reviewing}><Panel><form className="panel-body stack" onSubmit={event => {event.preventDefault(); setReviewing(true);}}>
                <Errors errors={{...form.errors, ...(failure ? {action: failure} : {})}}/>
                <Field label="Jenis" name="type" error={form.errors.type} required><select value={form.data.type} onChange={e => form.setData('type', e.target.value)}>{Object.entries(types).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></Field>
                <Field label="Judul" name="title" error={form.errors.title} required><input required maxLength={160} value={form.data.title} onChange={e => form.setData('title', e.target.value)}/></Field>
                <Field label="Halaman / modul" name="page" error={form.errors.page} required><select required value={form.data.page} onChange={e => form.setData('page', e.target.value)}><option value="">Pilih halaman / modul</option>{Object.entries(pages).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></Field>
                <Field label="Uraian" name="description" error={form.errors.description} required><textarea required maxLength={5000} value={form.data.description} onChange={e => form.setData('description', e.target.value)}/></Field>
                <Field label="Hasil yang diharapkan" name="expected_result" error={form.errors.expected_result} required={form.data.type==='bug'}><textarea required={form.data.type==='bug'} maxLength={5000} value={form.data.expected_result} onChange={e => form.setData('expected_result', e.target.value)}/></Field>
                <PhotoUpload draft={draft} limit={5} guest label="Screenshot (opsional)"/>
                <button className="button primary" disabled={waiting || draft.uploading || draft.status==='conflict'}>{t('Periksa jawaban')}</button>
            </form></Panel></div>
        </div>
    </PublicShell>;
}
