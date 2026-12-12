import {useEffect, useRef} from 'react';
import {t} from '../lib/i18n';

/** Periksa jawaban (plan 8.3): every answer on one page with a way back to change it, then the one button that sends. */
export default function AnswerReview({items, onBack, onSend, sending, send}: {items: [string, string][]; onBack: () => void; onSend: () => void; sending: boolean; send: string}) {
    const title = useRef<HTMLHeadingElement>(null);
    useEffect(() => { title.current?.focus(); }, []);
    return <section className="panel panel-body stack answer-review" aria-labelledby="answer-review-title">
        <h2 id="answer-review-title" ref={title} tabIndex={-1}>{t('Periksa jawaban')}</h2>
        <dl className="detail-list">{items.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value.trim() || t('Tidak diisi')}</dd></div>)}</dl>
        <div className="actions">
            <button type="button" className="button" onClick={onBack}>{t('Ubah jawaban')}</button>
            <button type="button" className="button primary" disabled={sending} aria-busy={sending} onClick={onSend}>{sending ? t('Mengirim…') : send}</button>
        </div>
    </section>;
}
