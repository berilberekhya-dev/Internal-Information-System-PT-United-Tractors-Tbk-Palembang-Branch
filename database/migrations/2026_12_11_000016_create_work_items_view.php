<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// work_items_v (spec 02, plan section 4): one read projection over the seven module tables, so lists and counts use one
// query and one vocabulary (eight statuses, a stage code, a holder). It only reads: no business table, policy or rule
// changes. The module tables stay the source of truth and every detail page keeps calling its module's service.
//
// Holder columns say who must act next. A person matches a row when pemegang_user_id or pemegang_user2_id is theirs
// (a PIC must also belong to syarat_tim_id), when pemegang_tim_id is one of their teams, when they hold pemegang_kemampuan
// (a capability), or when their Surat Tugas duty and branch are pemegang_tugas and pemegang_cabang. The server policies
// still decide every action: WorkItems drops a row from "Perlu tindakan" when the policy disagrees.
return new class extends Migration
{
    public function up(): void
    {
        // Latest event per case is read for the "Dikerjakan ulang" stage; the foreign key alone does not index it in PostgreSQL.
        DB::statement('CREATE INDEX IF NOT EXISTS case_events_case_latest ON case_events (case_record_id, id DESC)');

        $today = "(now() AT TIME ZONE 'Asia/Jakarta')::date";
        $cases = "
            SELECT (CASE c.kind WHEN 'it' THEN 'tiket-it' ELSE 'temuan' END)::text AS kind, c.id AS record_id, w.nomor::text AS nomor, c.title::text AS judul,
                COALESCE(ru.name, g.name)::text AS pemohon, c.reporter_id AS pemohon_id, ru.department::text AS departemen,
                (CASE WHEN c.status <> 'open' THEN 'selesai' WHEN c.stage = 'in_progress' THEN 'diproses' ELSE 'menunggu' END)::text AS status,
                (CASE WHEN c.status <> 'open' THEN 'selesai'
                      WHEN c.stage = 'assigned' THEN 'menunggu-pic'
                      WHEN c.stage = 'awaiting_verification' THEN 'cek-hasil'
                      WHEN (SELECT e.action FROM case_events e WHERE e.case_record_id = c.id ORDER BY e.id DESC LIMIT 1) = 'rejected' THEN 'dikerjakan-ulang'
                      ELSE 'dikerjakan' END)::text AS tahap,
                NULL::int AS tahap_urutan, NULL::int AS tahap_total, NULL::text AS tahap_peran,
                (CASE WHEN c.status <> 'open' THEN NULL
                      WHEN c.stage = 'assigned' THEN t.name
                      WHEN c.stage = 'awaiting_verification' THEN COALESCE(ru.name, g.name)
                      ELSE pu.name END)::text AS pemegang_nama,
                (CASE WHEN c.status = 'open' AND c.stage = 'in_progress' THEN c.pic_id
                      WHEN c.status = 'open' AND c.stage = 'awaiting_verification' THEN c.reporter_id END)::bigint AS pemegang_user_id,
                NULL::bigint AS pemegang_user2_id,
                (CASE WHEN c.status = 'open' AND c.stage = 'assigned' THEN c.team_id END)::bigint AS pemegang_tim_id,
                NULL::text AS pemegang_kemampuan, NULL::text AS pemegang_tugas, NULL::text AS pemegang_cabang,
                (CASE WHEN c.status = 'open' AND c.stage = 'in_progress' THEN c.team_id END)::bigint AS syarat_tim_id,
                c.team_id::bigint AS tim_id,
                c.created_at AS diajukan, NULL::date AS berangkat, NULL::int AS lewat_target, c.updated_at AS diperbarui, (c.status = 'open') AS terbuka
            FROM case_records c
            LEFT JOIN work_refs w ON w.kind = (CASE c.kind WHEN 'it' THEN 'tiket-it' ELSE 'temuan' END) AND w.record_id = c.id
            LEFT JOIN users ru ON ru.id = c.reporter_id
            LEFT JOIN guest_applicants g ON g.id = c.guest_applicant_id
            LEFT JOIN users pu ON pu.id = c.pic_id
            LEFT JOIN teams t ON t.id = c.team_id";

        $vehicles = "
            SELECT 'pinjam-kendaraan'::text, r.id, w.nomor::text, (v.plate || ' · ' || v.name)::text,
                COALESCE(ru.name, g.name)::text, r.user_id, ru.department::text,
                (CASE r.status WHEN 'held' THEN 'ditahan' WHEN 'pending' THEN 'menunggu'
                    WHEN 'approved' THEN (CASE WHEN r.inspection_on >= {$today} THEN 'diproses' ELSE 'selesai' END)
                    WHEN 'rejected' THEN 'ditolak' WHEN 'cancelled' THEN 'dibatalkan' WHEN 'stale' THEN 'kedaluwarsa' ELSE 'menunggu' END)::text,
                (CASE r.status WHEN 'held' THEN 'ditahan-tidak-layak' WHEN 'pending' THEN 'menunggu-persetujuan'
                    WHEN 'approved' THEN (CASE WHEN r.inspection_on >= {$today} THEN 'disetujui-hari-ini' ELSE 'izin-berakhir' END)
                    WHEN 'rejected' THEN 'ditolak' WHEN 'cancelled' THEN 'dibatalkan' WHEN 'stale' THEN 'perlu-diperbarui' ELSE 'menunggu-persetujuan' END)::text,
                NULL::int, NULL::int, NULL::text,
                (CASE r.status WHEN 'pending' THEN au.name WHEN 'stale' THEN COALESCE(ru.name, g.name) END)::text,
                (CASE WHEN r.status = 'pending' AND v.kind = 'shared' AND v.portal_enabled THEN v.approver_id WHEN r.status = 'stale' THEN r.user_id END)::bigint,
                (CASE WHEN r.status = 'pending' AND v.kind = 'shared' AND v.portal_enabled THEN v.backup_approver_id END)::bigint,
                NULL::bigint, NULL::text, NULL::text, NULL::text, NULL::bigint, NULL::bigint,
                r.created_at, NULL::date, NULL::int, r.updated_at,
                (v.kind = 'shared' AND v.portal_enabled AND (r.status IN ('pending', 'held', 'stale') OR (r.status = 'approved' AND r.inspection_on >= {$today})))
            FROM vehicle_requests r
            JOIN vehicles v ON v.id = r.vehicle_id
            LEFT JOIN work_refs w ON w.kind = 'pinjam-kendaraan' AND w.record_id = r.id
            LEFT JOIN users ru ON ru.id = r.user_id
            LEFT JOIN guest_applicants g ON g.id = r.guest_applicant_id
            LEFT JOIN users au ON au.id = v.approver_id";

        $claims = "
            SELECT 'klaim-aset'::text, a.id, w.nomor::text, ('Klaim aset ' || a.asset_number)::text,
                ru.name::text, a.user_id, ru.department::text,
                (CASE a.status WHEN 'approved' THEN 'selesai' WHEN 'rejected' THEN 'ditolak' WHEN 'stale' THEN 'kedaluwarsa' ELSE 'menunggu' END)::text,
                (CASE a.status WHEN 'approved' THEN 'alokasi-disetujui' WHEN 'rejected' THEN 'ditolak' WHEN 'stale' THEN 'perlu-diajukan-ulang'
                    ELSE (CASE WHEN ast.id IS NOT NULL AND (ast.user_id IS DISTINCT FROM a.user_id) AND (ast.user_id IS NOT NULL OR ast.external_name IS NOT NULL) THEN 'bentrok-alokasi' ELSE 'menunggu-tim-it' END) END)::text,
                NULL::int, NULL::int, NULL::text,
                (CASE WHEN a.status = 'pending' THEN 'Tim IT' END)::text,
                NULL::bigint, NULL::bigint, NULL::bigint,
                (CASE WHEN a.status = 'pending' THEN 'manage_assets' END)::text,
                NULL::text, NULL::text, NULL::bigint, NULL::bigint,
                a.created_at, NULL::date, NULL::int, a.updated_at, (a.status = 'pending')
            FROM asset_claims a
            LEFT JOIN work_refs w ON w.kind = 'klaim-aset' AND w.record_id = a.id
            LEFT JOIN users ru ON ru.id = a.user_id
            LEFT JOIN assets ast ON ast.id = a.asset_id";

        $feedback = "
            SELECT 'feedback'::text, f.id, w.nomor::text, f.title::text,
                COALESCE(ru.name, g.name)::text, f.reporter_id, ru.department::text,
                (CASE f.status WHEN 'closed' THEN 'selesai' WHEN 'blocked' THEN 'ditahan' WHEN 'backlog' THEN 'menunggu' WHEN 'ready_for_test' THEN 'menunggu' ELSE 'diproses' END)::text,
                (CASE f.status WHEN 'closed' THEN 'selesai' WHEN 'blocked' THEN 'ditahan' WHEN 'backlog' THEN 'antre-pengembang' WHEN 'ready_for_test' THEN 'siap-diuji'
                    WHEN 're_open' THEN 'dibuka-lagi' ELSE 'dikerjakan-pengembang' END)::text,
                NULL::int, NULL::int, NULL::text,
                (CASE f.status WHEN 'ready_for_test' THEN COALESCE(ru.name, g.name) WHEN 'closed' THEN NULL ELSE 'Tim pengembang' END)::text,
                (CASE WHEN f.status = 'ready_for_test' THEN f.reporter_id END)::bigint, NULL::bigint, NULL::bigint,
                NULL::text, NULL::text, NULL::text, NULL::bigint, NULL::bigint,
                f.created_at, NULL::date, NULL::int, f.updated_at, (f.status <> 'closed')
            FROM feedback_reports f
            LEFT JOIN work_refs w ON w.kind = 'feedback' AND w.record_id = f.id
            LEFT JOIN users ru ON ru.id = f.reporter_id
            LEFT JOIN guest_applicants g ON g.id = f.guest_applicant_id
            WHERE f.archived_at IS NULL";

        $letters = "
            SELECT 'nomor-surat'::text, l.id, w.nomor::text, l.subject::text,
                COALESCE(l.applicant_name, cu.name)::text, l.created_by, COALESCE(l.department, cu.department)::text,
                (CASE WHEN l.voided_at IS NOT NULL THEN 'dibatalkan' ELSE 'selesai' END)::text,
                (CASE WHEN l.voided_at IS NOT NULL THEN 'nomor-dibatalkan' WHEN l.revision > 1 THEN 'nomor-dikoreksi' ELSE 'nomor-terbit' END)::text,
                NULL::int, NULL::int, NULL::text, NULL::text,
                NULL::bigint, NULL::bigint, NULL::bigint, NULL::text, NULL::text, NULL::text, NULL::bigint, NULL::bigint,
                l.created_at, NULL::date, NULL::int, l.updated_at, false
            FROM letters l
            LEFT JOIN work_refs w ON w.kind = 'nomor-surat' AND w.record_id = l.id
            LEFT JOIN users cu ON cu.id = l.created_by";

        $trips = "
            SELECT 'surat-tugas'::text, s.id, w.nomor::text, (s.name || ' ke ' || s.destination)::text,
                s.name::text, p.user_id, s.department::text,
                (CASE WHEN s.approval = 'rejected' THEN 'ditolak' WHEN s.approval = 'pending' THEN 'menunggu'
                      WHEN s.execution = 'completed' THEN 'selesai' ELSE 'diproses' END)::text,
                (CASE WHEN s.approval = 'rejected' THEN 'ditolak' WHEN s.approval = 'pending' THEN 'menunggu-persetujuan'
                      WHEN s.execution = 'completed' THEN 'administrasi-selesai' WHEN s.execution = 'awaiting_cashout' THEN 'menunggu-kas-keluar'
                      ELSE 'siap-diproses' END)::text,
                cur.sequence::int, cur.total::int, cur.role::text,
                (CASE WHEN s.approval = 'pending' THEN cur.assigned_name WHEN s.approval = 'approved' AND s.execution IN ('ready', 'awaiting_cashout') THEN 'Cashier' END)::text,
                (CASE WHEN s.approval = 'pending' THEN cur.user_id END)::bigint, NULL::bigint, NULL::bigint, NULL::text,
                (CASE WHEN s.approval = 'approved' AND s.execution IN ('ready', 'awaiting_cashout') THEN 'CASHIER' END)::text,
                (CASE WHEN s.approval = 'approved' AND s.execution IN ('ready', 'awaiting_cashout') THEN s.branch END)::text,
                NULL::bigint, NULL::bigint,
                s.submitted_at, s.departure,
                (CASE WHEN s.approval <> 'rejected' AND s.execution <> 'completed' AND s.departure < {$today} THEN ({$today} - s.departure) END)::int,
                COALESCE((SELECT max(e.created_at) FROM st_events e WHERE e.request_id = s.id), s.submitted_at),
                (s.approval = 'pending' OR (s.approval = 'approved' AND s.execution IN ('ready', 'awaiting_cashout')))
            FROM st_requests s
            JOIN st_people p ON p.id = s.person_id
            LEFT JOIN work_refs w ON w.kind = 'surat-tugas' AND w.record_id = s.id
            LEFT JOIN LATERAL (
                SELECT x.sequence, x.role, x.user_id, x.assigned_name, (SELECT count(*) FROM st_steps y WHERE y.request_id = s.id) AS total
                FROM st_steps x WHERE x.request_id = s.id AND x.status = 'pending' ORDER BY x.sequence LIMIT 1
            ) cur ON s.approval = 'pending'";

        DB::statement("CREATE VIEW work_items_v AS {$cases} UNION ALL {$vehicles} UNION ALL {$claims} UNION ALL {$feedback} UNION ALL {$letters} UNION ALL {$trips}");
    }

    public function down(): void
    {
        DB::statement('DROP VIEW IF EXISTS work_items_v');
        DB::statement('DROP INDEX IF EXISTS case_events_case_latest');
    }
};
