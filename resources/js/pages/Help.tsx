import {Head} from '@inertiajs/react';
import {Button} from '../components/portal';
import {t} from '../lib/i18n';

// Bantuan only points at what the portal already does; it states no policy and no contact the portal does not hold.
const topics = [
  {title: 'Perangkat atau aplikasi bermasalah', text: 'Buat tiket IT di Layanan. Tim IT menerima laporan kamu dan memberi kabar di Kotak masuk.', action: 'Buat tiket IT', href: '/cases/create?kind=it'},
  {title: 'Ada temuan di lapangan', text: 'Laporkan temuan dengan foto dan lokasi. Tim yang bertanggung jawab menunjuk PIC, dan laporan tetap terbuka sampai kamu menerima penyelesaiannya.', action: 'Laporkan temuan', href: '/cases/create?kind=finding'},
  {title: 'Portal tidak berjalan seperti seharusnya', text: 'Tulis di Feedback dan bug portal. Pengelola sistem membaca setiap laporan dan mencatat statusnya.', action: 'Tulis feedback', href: '/feedback/create'},
  {title: 'Siapa yang memegang pekerjaan kamu', text: 'Buka Pekerjaan. Setiap baris menyebut pemegangnya dan sejak kapan pekerjaan itu menunggu.', action: 'Buka Pekerjaan', href: '/pekerjaan'},
];

export default function Help() {
  return (
    <div className="ut-page">
      <Head title={t('Bantuan')} />
      <div className="ut-page-head">
        <h1 className="ut-page-title">{t('Bantuan')}</h1>
        <p className="ut-page-lead">{t('Pilih yang paling mendekati masalah kamu.')}</p>
      </div>
      {topics.map((topic) => (
        <section className="ut-block" key={topic.title}>
          <h2 className="ut-block-title">{t(topic.title)}</h2>
          <p>{t(topic.text)}</p>
          <div><Button variant="secondary" href={topic.href}>{t(topic.action)}</Button></div>
        </section>
      ))}
    </div>
  );
}
