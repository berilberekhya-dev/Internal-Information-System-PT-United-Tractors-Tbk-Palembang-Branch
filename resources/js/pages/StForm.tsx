import {Head, router, useForm} from '@inertiajs/react';
import {useEffect, useRef, useState} from 'react';
import {Button, Field, InlineAlert} from '../components/portal';
import {ApiError, jsonApi} from '../lib/json-api';
import {uuid} from '../lib/uuid';
import {date, days, money, role, today} from '../lib/st';
import {t} from '../lib/i18n';
import {LetterForm} from '../alternatives/StLetter';
import {useAlternative} from '../alternatives/useAlternative';

// Ajukan Surat Tugas (spec 03): one page with two groups, Perjalanan and Biaya, then Periksa jawaban before Kirim. The same page serves the
// signed-in employee and the verified guest; answers stay in memory for the visit and are never written to browser storage.
type Props = {identity: {name: string; nrp: string; department: string; email: string}; route: {role: string; assigned_name: string}[]; categories: string[]; routeToken: string; issue: string | null; previous: number | null; guest?: boolean};

function StFormClassic({identity, route, categories, routeToken, issue, previous, guest = false}: Props) {
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [key] = useState(uuid);
  const heading = useRef<HTMLHeadingElement>(null);
  const f = useForm({submission_key: key, route_token: routeToken, previous_id: previous, departure: '', return_date: '', destination: '', customer: '', sr_number: '', allocation: '', purpose: '',
    advance: '', rough: false, expenses: Object.fromEntries(categories.map((c) => [c, ''])) as Record<string, string>});
  const values = Object.values(f.data.expenses).filter((v) => v !== '');
  const subtotal = values.length ? values.reduce((a, v) => a + Number(v), 0) : null;
  const base = guest ? '/public/st' : '/st';
  const fieldErrors = ['departure', 'return_date', 'destination', 'customer', 'sr_number', 'allocation', 'purpose', 'advance'];
  const otherErrors = Object.entries(f.errors).filter(([name]) => !fieldErrors.includes(name) && name !== 'route_token' && name !== 'identity');
  const away = f.data.departure ? days(f.data.departure) : null;
  const first = route[0];

  // Moving between the form and the review is a new screen: start at its title.
  useEffect(() => { window.scrollTo(0, 0); heading.current?.focus({preventScroll: true}); }, [review]);

  async function submit() {
    if (busy) return;
    if (!review) { setReview(true); return; }
    setBusy(true);
    f.clearErrors();
    try {
      const result = await jsonApi(base + '/new', 'POST', {...f.data, route_token: routeToken});
      router.visit(result.destination, {onFinish: () => setBusy(false)});
    } catch (error) {
      const errors = error instanceof ApiError && Object.keys(error.errors).length
        ? Object.fromEntries(Object.entries(error.errors).map(([field, messages]) => [field, messages.join(' ')]))
        : {submission: t('Pengajuan belum dapat dikonfirmasi. Periksa koneksi dan coba lagi.')};
      f.setError(errors);
      setReview(false);
      setBusy(false);
    }
  }

  const text = (name: 'destination' | 'customer' | 'sr_number' | 'allocation', label: string, optional = false) => (
    <Field label={label} optional={optional} error={f.errors[name]}><input type="text" required={!optional} maxLength={255} value={f.data[name]} onChange={(e) => f.setData(name, e.target.value)} /></Field>
  );
  const fact = (label: string, value: string) => <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>;

  return (
    <div className="ut-page">
      <Head title={t(review ? 'Periksa jawaban' : 'Ajukan Surat Tugas')} />
      <div className="ut-page-head">
        <h1 className="ut-page-title" ref={heading} tabIndex={-1}>{t(review ? 'Periksa jawaban' : 'Ajukan Surat Tugas')}</h1>
        <p className="ut-page-lead">{review ? t('Pastikan semuanya benar sebelum dikirim.') : t('Isi perjalanan dan biayanya. Kamu bisa memeriksa semuanya sebelum dikirim.')}</p>
        <p className="ut-page-lead"><strong>{identity.name}</strong> · NRP {identity.nrp} · {identity.department} · {identity.email}{review && guest ? ' · ' + t('Identitas dari verifikasi email tidak bisa diubah di sini.') : ''}</p>
      </div>

      {issue && <InlineAlert tone="error" title={issue} />}
      {otherErrors.map(([name, message]) => <InlineAlert key={name} tone="error" title={message} text={t('Isian kamu masih ada di halaman ini.')} />)}
      {f.errors.route_token && <InlineAlert tone="warning" title={f.errors.route_token} text={t('Jawaban kamu tetap tersimpan.')} action={{label: t('Muat ulang rute'), onClick: () => router.reload({only: ['route', 'routeToken', 'issue']})}} />}
      {Object.hasOwn(f.errors, 'identity') && <InlineAlert tone="warning" title={(f.errors as Record<string, string>).identity} text={t('Jawaban kamu tetap tersimpan.')} action={{label: t('Verifikasi lagi di tab baru'), href: base + '/new'}} />}

      <form className="ut-page" onSubmit={(e) => { e.preventDefault(); void submit(); }} noValidate={false}>
        {review ? (
          <>
            <section className="ut-block">
              <div className="ut-block-head"><h2 className="ut-block-title" id="g-trip">{t('Perjalanan')}</h2><Button variant="quiet" onClick={() => setReview(false)}>{t('Ubah')}</Button></div>
              <dl className="ut-facts">
                {fact(t('Tanggal berangkat'), date(f.data.departure))}{fact(t('Tanggal kembali'), date(f.data.return_date))}{fact(t('Tujuan'), f.data.destination)}
                {fact(t('Customer'), f.data.customer)}{fact(t('SR. Nomor'), f.data.sr_number)}{fact(t('Beban'), f.data.allocation)}{fact(t('Keperluan'), f.data.purpose)}
              </dl>
            </section>
            <section className="ut-block">
              <div className="ut-block-head"><h2 className="ut-block-title" id="g-cost">{t('Biaya')}</h2><Button variant="quiet" onClick={() => setReview(false)}>{t('Ubah')}</Button></div>
              <dl className="ut-facts">
                {fact(t('Uang muka'), money(Number(f.data.advance)))}
                {fact(t('Estimasi kasar total'), f.data.rough ? money(Number(f.data.advance)) : t('Tidak digunakan'))}
                {categories.map((c) => fact(c, f.data.expenses[c] === '' ? '' : money(Number(f.data.expenses[c]))))}
                {fact(t('Total rincian'), subtotal === null ? t('Belum dirinci') : money(subtotal))}
              </dl>
            </section>
          </>
        ) : (
          <>
            {f.data.departure && f.data.departure < today() && <InlineAlert tone="warning" title={t('Tanggal berangkat sudah lewat. Pengajuan tetap bisa dikirim dan langsung ditandai Lewat target.')} />}
            {away !== null && away >= 0 && away <= 3 && <InlineAlert tone="info" title={t('Keberangkatan sudah dekat (H-:n). Penyetuju akan diingatkan lebih sering.', {n: away})} />}
            <section className="ut-block">
              <h2 className="ut-block-title" id="g-trip">{t('Perjalanan')}</h2>
              <div className="ut-form-grid">
                <Field label={t('Tanggal berangkat')} error={f.errors.departure}><input type="date" required value={f.data.departure} onChange={(e) => f.setData('departure', e.target.value)} /></Field>
                <Field label={t('Tanggal kembali')} error={f.errors.return_date}><input type="date" required min={f.data.departure} value={f.data.return_date} onChange={(e) => f.setData('return_date', e.target.value)} /></Field>
                {text('destination', t('Tujuan'))}
                {text('customer', t('Customer'), true)}
                {text('sr_number', t('SR. Nomor'), true)}
                {text('allocation', t('Beban'), true)}
              </div>
              <Field label={t('Keperluan')} error={f.errors.purpose}><textarea required maxLength={5000} value={f.data.purpose} onChange={(e) => f.setData('purpose', e.target.value)} /></Field>
            </section>
            <section className="ut-block">
              <h2 className="ut-block-title" id="g-cost">{t('Biaya')}</h2>
              <Field label={t('Uang muka')} hint={t('Rupiah bulat. Boleh Rp0.')} error={f.errors.advance}>
                <input type="number" required inputMode="numeric" min={f.data.rough ? 1 : 0} max={999999999999} step="1" value={f.data.advance} onChange={(e) => f.setData('advance', e.target.value)} />
              </Field>
              <label className="ut-check"><input type="checkbox" checked={f.data.rough} onChange={(e) => f.setData('rough', e.target.checked)} /><span>{t('Gunakan nominal uang muka sebagai estimasi kasar total biaya perjalanan dinas.')}</span></label>
              <p className="ut-field-hint">{t('Centang jika nominal uang muka juga merupakan perkiraan kasar seluruh biaya perjalanan dinas. Rincian biaya tetap dapat diisi jika tersedia.')}</p>
              <h3 className="ut-block-subtitle">{t('Estimasi biaya perjalanan dinas')}</h3>
              <div className="ut-form-grid">
                {categories.map((c) => (
                  <Field key={c} label={c} optional><input type="number" inputMode="numeric" min={0} max={999999999999} step="1" value={f.data.expenses[c]} onChange={(e) => f.setData('expenses', {...f.data.expenses, [c]: e.target.value})} /></Field>
                ))}
              </div>
              <p className="ut-field-hint">{subtotal === null ? t('Belum dirinci') : t('Total rincian :rp. Total ini hanya dari rincian yang diisi.', {rp: money(subtotal)})}</p>
              {f.data.rough && subtotal !== null && subtotal > Number(f.data.advance) && <InlineAlert tone="warning" title={t('Total rincian lebih besar dari estimasi kasar. Periksa lagi nominalnya; pengajuan tetap bisa dikirim.')} />}
            </section>
          </>
        )}

        <section className="ut-block">
          <h2 className="ut-block-title" id="g-route">{t('Rute persetujuan')}</h2>
          <ol className="ut-plain-list">{route.map((s) => <li key={s.role}>{s.assigned_name} ({role(s.role)})</li>)}</ol>
        </section>

        <section className="ut-block">
          <h2 className="ut-block-title" id="g-next">{t('Langkah berikutnya')}</h2>
          {review && first && <p>{t(guest ? 'Setelah dikirim, pengajuan masuk ke :name (:role) dan bisa kamu lacak dengan Gmail ini.' : 'Setelah dikirim, pengajuan masuk ke :name (:role) dan bisa kamu lacak di Pekerjaan.', {name: first.assigned_name, role: role(first.role)})}</p>}
          <div className="ut-actions">
            {review && <Button variant="secondary" onClick={() => setReview(false)} disabled={busy}>{t('Ubah isian')}</Button>}
            <Button type="submit" variant="primary" disabled={!!issue} disabledReason={issue ?? undefined} busy={busy} busyLabel={t('Mengirim…')}>{t(review ? 'Kirim pengajuan' : 'Lanjut ke periksa jawaban')}</Button>
          </div>
        </section>
      </form>
    </div>
  );
}

// ?tampilan=surat shows the alternative: the letter itself is the form. Same server contract.
export default function StForm(props: Props) {
  return useAlternative('surat', true) ? <LetterForm {...props} /> : <StFormClassic {...props} />;
}
