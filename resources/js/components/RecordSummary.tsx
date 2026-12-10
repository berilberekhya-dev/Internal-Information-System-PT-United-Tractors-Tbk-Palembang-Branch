import {t} from '../lib/i18n';
import type {ReactNode} from 'react';
export default function RecordSummary({children,next}:{children:ReactNode;next:string}){return <section className="record-summary" aria-label={t('Ringkasan dan langkah berikutnya')}><div className="summary-facts">{children}</div><p><strong>{t('Langkah berikutnya')}</strong><span>{next}</span></p></section>;}
