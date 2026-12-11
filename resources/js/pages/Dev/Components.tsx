import {Head} from '@inertiajs/react';
import {useState, type CSSProperties} from 'react';
import {
  ActionBar, ApprovalRoute, Button, EmptyState, Field, Flag, InlineAlert, NavBar, ReasonDialog, ReminderLine, ScanResult, StatusChip, Timeline,
  WorkItemList, WorkItemRow, statusLabels, type Status,
} from '../../components/portal';

// Component gallery for design QA (plan 14.5): every component with fictional data, in the same markup the portal uses.
// Registered only when APP_ENV is local or testing (routes/web.php), so it never exists in production.
const statuses = Object.keys(statusLabels) as Status[];

function Section({id, title, children}: {id: string; title: string; children: React.ReactNode}) {
  return (
    <section className="ut-section" aria-labelledby={id} data-component={id}>
      <h2 className="ut-section-title" id={id}>{title}</h2>
      {children}
    </section>
  );
}

export default function Components() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [field, setField] = useState('');
  return (
    <div className="ut-root ut-gallery">
      <Head title="Galeri komponen" />
      <main className="ut-page" style={{padding: 'var(--space-6)'}}>
        <div className="ut-page-head">
          <h1 className="ut-page-title">Galeri komponen</h1>
          <p className="ut-page-lead">14 komponen design system dengan data simulasi. Hanya ada di lingkungan lokal dan tes.</p>
        </div>

        <Section id="button" title="Button">
          <div className="ut-gallery-row">
            <Button variant="primary">Setujui</Button>
            <Button variant="secondary">Tolak dengan alasan</Button>
            <Button variant="quiet">Salin tautan</Button>
            <Button variant="danger" icon="circle-x">Tolak pengajuan</Button>
            <Button variant="primary" busy busyLabel="Menyimpan…">Setujui</Button>
            <Button variant="primary" disabled disabledReason="Kirim aktif setelah foto selesai diunggah.">Kirim</Button>
            <Button variant="secondary" busy={busy} onClick={() => { setBusy(true); setTimeout(() => setBusy(false), 1200); }}>Catat keluar</Button>
          </div>
        </Section>

        <Section id="status-chip" title="StatusChip dan Flag">
          <div className="ut-gallery-row">{statuses.map((status) => <StatusChip key={status} status={status} />)}</div>
          <div className="ut-gallery-row"><Flag kind="my-turn" /><Flag kind="overdue" label="Lewat target 1 hari" /></div>
        </Section>

        <Section id="work-item-row" title="WorkItemRow">
          <WorkItemList label="Perlu tindakan">
            <WorkItemRow nomor="ST-2612-0012" type="surat-tugas" title="Rudi Hartono ke site Muara Enim" stage="Menunggu persetujuan kamu (SDH, 2 dari 3)" status="menunggu" holder="kamu" myTurn clock={['H-2', 'berangkat Sab 12 Des']} href="#st" action={{label: 'Tinjau'}} />
            <WorkItemRow nomor="TK-2612-0301" type="tiket-it" title="Laptop tidak tersambung ke VPN" stage="Dikerjakan Budi Santoso (PIC)" status="diproses" holder="Tim IT" myTurn={false} overdue="Lewat target 1 hari" clock="Umur 1 hari" href="#tk" />
          </WorkItemList>
        </Section>

        <Section id="action-bar" title="ActionBar">
          <div className="ut-gallery-row ut-gallery-top">
            <ActionBar myTurn holder="kamu (SDH)" since="sejak 9 Des, 10.12 WIB" explanation="Setelah disetujui, lanjut ke Rina Kusuma (ADH)." primary={{label: 'Setujui', onClick: () => undefined}} secondary={[{label: 'Tolak dengan alasan', onClick: () => undefined}]} note="Menolak menghentikan pengajuan dan memberi tahu pemohon." />
            <ActionBar myTurn={false} holder="Hendra Wijaya (SDH)" explanation="Kamu menerima kabar begitu keputusan tercatat." secondary={[{label: 'Salin tautan'}]} />
          </div>
        </Section>

        <Section id="approval-route" title="ApprovalRoute (pelacak)">
          <div className="ut-gallery-row ut-gallery-top">
            <div className="ut-panel" style={{padding: 'var(--space-6)', width: '26rem', maxWidth: '100%'}}>
              <ApprovalRoute steps={[
                {role: 'Pemohon', person: '', label: 'Pengajuan diterima', state: 'approved', time: '9 Des 2026, 10.12 WIB'},
                {role: 'SPV', person: 'Andi Saputra', state: 'approved', time: 'Disetujui 9 Des 2026, 14.40 WIB'},
                {role: 'SDH', person: 'Hendra (kamu)', state: 'active', mine: true, time: 'Menunggu sejak 9 Des 2026, 14.40 WIB'},
                {role: 'ADH', person: 'Rina Kusuma', state: 'upcoming', time: 'Belum sampai tahap ini'},
                {role: 'Cashier', person: '', label: 'ST diproses di aplikasi internal', state: 'upcoming', time: 'Belum sampai tahap ini'},
              ]} />
            </div>
            <div className="ut-panel" style={{padding: 'var(--space-6)', width: '26rem', maxWidth: '100%'}}>
              <ApprovalRoute steps={[
                {role: 'Pemohon', person: '', label: 'Pengajuan diterima', state: 'approved', time: '9 Des 2026, 10.12 WIB'},
                {role: 'PDH', person: 'Sari Wulandari', state: 'rejected', time: 'Ditolak 9 Des 2026, 15.30 WIB', reason: 'Tanggal berangkat bentrok dengan stock opname. Ajukan ulang untuk 16 Des.'},
                {role: 'ADH', person: 'Rina Kusuma', state: 'not-reached', time: 'Tidak dilanjutkan karena tahap sebelumnya ditolak'},
              ]} />
            </div>
            <div className="ut-panel" style={{padding: 'var(--space-6)', width: '26rem', maxWidth: '100%'}}>
              <ApprovalRoute steps={[
                {role: 'Pemohon', person: '', label: 'Pengajuan diterima', state: 'approved', time: '9 Des 2026, 10.12 WIB'},
                {role: 'SPV', person: 'Andi Saputra', state: 'active', time: 'Menunggu sejak 9 Des 2026, 10.12 WIB'},
                {role: 'SDH', person: 'Hendra Wijaya', state: 'upcoming', time: 'Belum sampai tahap ini'},
                {role: 'ADH', person: 'Rina Kusuma', state: 'upcoming', time: 'Belum sampai tahap ini'},
              ]} />
            </div>
          </div>
        </Section>

        <Section id="timeline" title="Timeline">
          <div className="ut-panel" style={{padding: 'var(--space-6)', maxWidth: '32rem'}}>
            <Timeline label="Riwayat" events={[
              {id: 'a', actor: 'Hendra Wijaya', sentence: 'menyetujui pengajuan.', at: '2026-12-10T07:05:00Z', reason: 'Lanjutkan, jadwal aman.'},
              {id: 'b', actor: 'Andi Saputra', sentence: 'menyetujui pengajuan.', at: '2026-12-09T07:40:00Z'},
              {id: 'c', actor: 'Rudi Hartono', sentence: 'mengirim pengajuan.', at: '2026-12-09T03:12:00Z', evidence: [{label: 'Lampiran surat', href: '#bukti'}]},
            ]} />
          </div>
        </Section>

        <Section id="reminder-line" title="ReminderLine">
          <ReminderLine age="9 Des 2026 (hari ke-2)" departure="12 Des 2026 (H-2)" target="ADH sebelum 10 Des, 16.00 WIB" nextReminder="16.00 WIB" />
          <ReminderLine age="9 Des 2026 (hari ke-2)" stoppedAt="Kam 10 Des, 14.05 WIB" />
        </Section>

        <Section id="field" title="Field">
          <div className="ut-gallery-row ut-gallery-top">
            <Field label="Alasan penolakan" hint="Tulis 30 sampai 500 karakter."><textarea maxLength={500} value={field} onChange={(event) => setField(event.target.value)} /></Field>
            <Field label="Nomor referensi" optional hint="Contoh: KK-0912"><input defaultValue="" /></Field>
            <Field label="Tujuan" error="Isi tujuan perjalanan."><input defaultValue="" /></Field>
            <Field label="Jenis perangkat"><select defaultValue="laptop"><option value="laptop">Laptop</option><option value="printer">Printer</option></select></Field>
          </div>
        </Section>

        <Section id="reason-dialog" title="ReasonDialog">
          <div className="ut-gallery-row">
            <Button variant="secondary" onClick={() => setOpen(true)}>Tolak dengan alasan</Button>
          </div>
          <ReasonDialog open={open} title="Tolak pengajuan ST-2612-0012?" consequence="Pengajuan berhenti di sini dan tidak diteruskan ke ADH." confirmLabel="Tolak pengajuan" hint="Jelaskan hal yang perlu diperbaiki." onCancel={() => setOpen(false)} onConfirm={async () => { await new Promise((resolve) => setTimeout(resolve, 500)); setOpen(false); }} />
        </Section>

        <Section id="inline-alert" title="InlineAlert">
          <div className="ut-gallery-stack">
            <InlineAlert tone="info" title="Daftar diperbarui 14.05 WIB" />
            <InlineAlert tone="success" title="Keputusan tersimpan" text="Kamu menyetujui pada 10 Des 2026, 14.05 WIB. Sekarang menunggu Rina Kusuma (ADH)." />
            <InlineAlert tone="warning" title="Koneksi terputus" text="Daftar ini mungkin belum terbaru." action={{label: 'Coba lagi', onClick: () => undefined}} />
            <InlineAlert tone="error" title="Keputusan belum terkirim" text="Alasan yang kamu tulis masih ada. Kirim lagi, keputusan kamu tidak akan tercatat dua kali." />
          </div>
        </Section>

        <Section id="empty-state" title="EmptyState">
          <div className="ut-panel"><EmptyState icon="inbox" title="Belum ada pekerjaan" text="Pengajuan dan laporan kamu muncul di sini." action={{label: 'Buka Layanan', href: '#layanan'}} /></div>
        </Section>

        <Section id="nav-bar" title="NavBar">
          <div className="ut-gallery-row ut-gallery-top">
            <div style={{width: '24rem', maxWidth: '100%'}}>
              <NavBar shape="bottom" items={[
                {label: 'Beranda', icon: 'house', href: '#beranda', current: true, count: 3, countLabel: 'perlu tindakan'},
                {label: 'Pekerjaan', icon: 'clipboard-list', href: '#pekerjaan'},
                {label: 'Layanan', icon: 'square-plus', href: '#layanan'},
                {label: 'Kotak masuk', icon: 'inbox', href: '#kotak', count: 120, countLabel: 'belum dibaca'},
                {label: 'Lainnya', icon: 'ellipsis', onSelect: () => undefined},
              ]} />
            </div>
            <NavBar shape="rail" items={[
              {label: 'Beranda', icon: 'house', href: '#beranda', current: true, count: 3, countLabel: 'perlu tindakan'},
              {label: 'Pekerjaan', icon: 'clipboard-list', href: '#pekerjaan'},
              {label: 'Layanan', icon: 'square-plus', href: '#layanan'},
              {label: 'Kotak masuk', icon: 'inbox', href: '#kotak', count: 2, countLabel: 'belum dibaca'},
              {label: 'Lainnya', icon: 'ellipsis', onSelect: () => undefined},
            ]} />
          </div>
        </Section>

        <Section id="scan-result" title="ScanResult">
          <div className="ut-gallery-row ut-gallery-top">
            <div className="ut-gallery-pos"><ScanResult result="valid" direction="keluar" plate="BG 1234 AB" borrower="Rudi Hartono" nrp="80123456" unit="Service" expiresText="08.42 WIB (sisa 18 menit)" onRecord={async () => undefined} onMismatch={() => undefined} /></div>
            <div className="ut-gallery-pos"><ScanResult result="invalid" plate="BG 1234 AB" reason="Bukti sudah dipakai." onRetry={() => undefined} onShowSop={() => undefined} /></div>
            <div className="ut-gallery-pos"><ScanResult result="unverified" reason="Server tidak menjawab. Tidak ada izin yang disimpan di perangkat ini." onRetry={() => undefined} onShowSop={() => undefined} /></div>
          </div>
        </Section>

        <Section id="konsentris" title="Sudut konsentris">
          <div className="ut-gallery-row ut-gallery-top">
            {['space-1', 'space-2', 'space-4', 'space-8'].map((space) => (
              <div key={space} className="ut-panel ut-konsentris-demo" data-konsentris={space} style={{'--konsentris-luar': 'var(--radius-panel)', '--konsentris-garis': '1px', '--konsentris-isi': `var(--${space})`} as CSSProperties}>
                <div className="ut-konsentris ut-gallery-pos" style={{width: '8rem'}} />
              </div>
            ))}
          </div>
        </Section>
      </main>
    </div>
  );
}
