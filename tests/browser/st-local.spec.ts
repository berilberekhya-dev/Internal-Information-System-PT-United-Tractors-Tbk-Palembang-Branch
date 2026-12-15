import {expect as playwrightExpect, test, type BrowserContext, type Page} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';

type Applicant = {name: string; nrp: string; email: string; branch: string; reports_to: Record<string, string>};
type RouteCode = 'MEK-A'|'MEK-B'|'PART'|'ADM'|'BC';
type FixturePack = {accounts: Record<string, Record<string, string>>; applicants: Record<string, Record<RouteCode, Applicant>>};
type RequestRecord = {id: string; reference: string};

test.skip(process.env.PORTAL_ST_BROWSER !== 'true', 'Gunakan launcher QA Surat Tugas yang terisolasi.');

const expect = playwrightExpect.configure({timeout: 20_000});
const expectPage = (page: Page, title: string) => expect(page.getByRole('heading', {name: title, exact: true})).toBeVisible();
const daysAhead = (days: number) => new Date(Date.now() + (24 * days + 7) * 3_600_000).toISOString().slice(0, 10);
const stepName = (stage: string) => stage === 'SUPERVISOR' ? 'SPV' : stage;

async function verifyIdentity(page: Page, applicant: Applicant, submit: boolean) {
    await expectPage(page, submit ? 'Identitas pemohon' : 'Cek pengajuan saya');
    if (submit) {
        await page.getByLabel('Nama lengkap').fill(applicant.name);
        await page.getByLabel('NRP', {exact: true}).fill(applicant.nrp);
    }
    await page.getByLabel('Email', {exact: true}).fill(applicant.email);
    await page.getByRole('button', {name: 'Kirim kode', exact: true}).click();
    const otp = page.getByTestId('simulation-code');
    await expect(otp).toHaveText(/^\d{6}$/);
    await page.getByLabel('Kode verifikasi').fill((await otp.innerText()).trim());
    await page.getByRole('button', {name: 'Verifikasi email', exact: true}).click();
}

async function submit(page: Page, applicant: Applicant, code: RouteCode, marker: string): Promise<RequestRecord> {
    await expectPage(page, 'Ajukan Surat Tugas');
    await expect(page.getByText(applicant.nrp, {exact: false}).first()).toBeVisible();
    await page.getByLabel('Tanggal berangkat').fill(daysAhead(code === 'BC' ? 2 : 7));
    await page.getByLabel('Tanggal kembali').fill(daysAhead(9));
    await page.getByLabel('Tujuan', {exact: false}).fill('Kunjungan simulasi ' + marker);
    await page.getByLabel('Keperluan').fill('Memeriksa alur pengajuan dan konfirmasi perjalanan dinas fiktif.');
    await page.getByLabel('Uang muka', {exact: false}).first().fill(code === 'PART' || code === 'BC' ? '500000' : '0');
    if (code === 'PART') {
        await page.getByLabel('BBM (opsional)').fill('200000');
        await page.getByLabel('HOTEL (opsional)').fill('0');
    }
    if (code === 'BC') {
        await page.getByRole('checkbox', {name: /estimasi kasar/}).check();
        await page.getByLabel('TIKET (opsional)').fill('700000');
        await expect(page.getByText(/Total rincian lebih besar dari estimasi kasar/)).toBeVisible();
    }
    await page.getByRole('button', {name: 'Lanjut ke periksa jawaban'}).click();
    await expectPage(page, 'Periksa jawaban');
    const stages = page.locator('.ut-block').filter({has: page.getByRole('heading', {name: 'Rute persetujuan'})}).locator('li');
    await expect(stages).toHaveCount(Object.keys(applicant.reports_to).length);
    for (const [index, stage] of Object.keys(applicant.reports_to).entries()) {
        await expect(stages.nth(index)).toContainText('(' + stepName(stage) + ')');
    }
    if (!['PART', 'BC'].includes(code)) await expect(page.getByText('Belum dirinci', {exact: true})).toBeVisible();
    await page.getByRole('button', {name: 'Kirim pengajuan'}).click();
    await expectPage(page, 'Detail pengajuan Surat Tugas');
    const id = new URL(page.url()).pathname.split('/').at(-1)!;
    const reference = (await page.locator('.page-heading p').innerText()).trim();
    expect(id).toMatch(/^\d+$/);
    expect(reference).toMatch(/^ST-/);
    return {id, reference};
}

// Workspace pages only (the public door is redone in gz-public): no serious or critical axe finding on the approver and Cashier views.
async function expectNoSeriousAxe(page: Page, where: string) {
    const result = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    const serious = result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id + ': ' + v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | '));
    expect(serious, where).toEqual([]);
}

// The tracker's last stop is "Administrasi selesai" and it is checked once both Cashier confirmations are recorded.
async function expectAdministrationDone(page: Page) {
    const last = page.locator('.ut-route-step').last();
    await expect(last).toContainText('Administrasi selesai');
    await expect(last).toHaveAttribute('data-state', 'approved');
}

async function confirm(page: Page, button: string, confirmation = button) {
    await page.getByRole('button', {name: button, exact: true}).click();
    await page.getByRole('dialog').getByRole('button', {name: confirmation, exact: true}).click();
}

test('empat rute Surat Tugas selesai melalui browser lokal, dengan otorisasi, PDF, dan pelacakan', async ({browser, browserName, baseURL}, info) => {
    test.setTimeout(720_000);
    expect(baseURL).toBe('http://127.0.0.1:8097');
    const ready = await fetch(baseURL + '/health');
    expect(ready.headers.get('X-Portal-ST-Preview')).toBe('ut_portal_st_browser');
    const pack = browserName.toUpperCase();
    const fixture: FixturePack = JSON.parse(await fs.readFile('.runtime/st-local/browser/fixtures.json', 'utf8'));
    const applicants = fixture.applicants[pack];
    const accounts = fixture.accounts[pack];
    const password = process.env.ST_LOCAL_FIXTURE_PASSWORD;
    if (!password) throw Error('Kredensial fixture browser belum tersedia.');
    const contexts: BrowserContext[] = [];
    const staff = new Map<string, Page>();
    const results: Record<string, unknown> = {};
    const marker = Date.now().toString(36);
    const newPage = async (mobile = false) => {
        const context = await browser.newContext({
            baseURL, reducedMotion: 'reduce', acceptDownloads: true,
            viewport: mobile ? {width: 390, height: 844} : {width: 1366, height: 900},
        });
        contexts.push(context);
        const page = await context.newPage();
        page.setDefaultTimeout(25_000);
        page.setDefaultNavigationTimeout(45_000);
        return page;
    };
    const auth = async (account: string) => {
        const known = staff.get(account);
        if (known) return known;
        const page = await newPage();
        await page.goto('/masuk', {waitUntil: 'domcontentloaded'});
        const signIn = page.getByRole('button', {name: 'Masuk', exact: true});
        await expect(signIn).toBeVisible();
        await page.locator('.portal-entry-intro').waitFor({state:'detached'});await page.getByLabel('ID pegawai').fill(account);
        await page.getByLabel('Password', {exact: true}).fill(password);
        await signIn.click();
        await expect(page).toHaveURL(/\/beranda$/);
        staff.set(account, page);
        return page;
    };
    const task = async (page: Page, record: RequestRecord) => {
        await page.goto('/st/tasks?q=' + encodeURIComponent(record.reference), {waitUntil: 'domcontentloaded'});
        const link = page.locator('a[href^="/pekerjaan/"]:visible').first();
        await expect(link).toBeVisible();
        await link.click();
        await expectPage(page, 'Detail pengajuan Surat Tugas');
        await expectNoSeriousAxe(page, 'Surat Tugas detail for ' + record.reference);
    };
    const checkPending = (page: Page, stage: string, timeout = 10_000) =>
        expect(page.locator('li[aria-current="step"]')).toContainText(stepName(stage) + ': ', {timeout});
    const park = (page: Page) => page.goto('about:blank');

    try {
        for (const code of ['MEK-A', 'PART', 'ADM', 'BC'] as const) {
            await test.step(applicants[code].nrp + ' sampai administrasi selesai', async () => {
                const employee = applicants[code];
                let applicantPage: Page;
                if (code === 'ADM') {
                    applicantPage = await auth(accounts.ADM);
                    // The five-item frame keeps "Pengajuan Surat Tugas" under Lainnya, or in the account menu when the bar has no Lainnya.
                    const more = applicantPage.locator('nav.ut-nav:visible button.ut-nav-item');
                    if (await more.count()) await more.click(); else await applicantPage.locator('.ut-account:visible').click();
                    await applicantPage.getByRole('dialog').getByRole('link', {name: 'Pengajuan Surat Tugas', exact: true}).click();
                    await expectPage(applicantPage, 'Riwayat pengajuan saya');
                } else {
                    const mobile = code === 'MEK-A' && browserName === 'webkit';
                    applicantPage = await newPage(mobile);
                    if (code === 'MEK-A') {
                        await applicantPage.goto('/');
                        await expectPage(applicantPage, 'Layanan UT Palembang');
                        if (mobile) {
                            await applicantPage.getByRole('link', {name: 'Pengajuan Surat Tugas', exact: true}).click();
                        } else {
                            await applicantPage.getByRole('button', {name: 'Pengajuan Surat Tugas', exact: true}).click();
                            await applicantPage.locator('.active-card[data-service="surat-tugas"]').click();
                        }
                        await expectPage(applicantPage, 'Pengajuan Surat Tugas');
                        expect(await applicantPage.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
                        await applicantPage.screenshot({path: info.outputPath('entry.png')});
                    } else {
                        await applicantPage.goto('/public/services/surat-tugas');
                    }
                }
                await applicantPage.getByRole('link', {name: 'Ajukan Surat Tugas', exact: true}).click();
                if (code !== 'ADM') await verifyIdentity(applicantPage, employee, true);
                const record = await submit(applicantPage, employee, code, marker);
                const stages = Object.entries(employee.reports_to);
                const cashier = await auth(accounts.CASHIER);
                await task(cashier, record);
                await expect(cashier.locator('nav.ut-nav:visible a[href="/st/tasks"]')).toBeVisible();
                await expect(cashier.locator('nav.ut-nav:visible a[href="/st/mine"]')).toHaveCount(0);
                await expect(cashier.getByRole('link', {name: 'Unduh PDF'})).toHaveCount(0);
                expect((await cashier.request.get(`/st/tasks/${record.id}/pdf/download`)).status()).toBe(409);
                await park(cashier);

                if (code === 'MEK-A') {
                    const peer = await auth(accounts['SPV-B']);
                    const early = await auth(accounts.ADH);
                    expect((await peer.request.get(`/st/tasks/${record.id}`)).status()).toBe(404);
                    expect((await early.request.get(`/st/tasks/${record.id}`)).status()).toBe(404);
                    await Promise.all([park(peer), park(early)]);
                }
                for (const [index, [stage, approver]] of stages.entries()) {
                    await checkPending(applicantPage, stage);
                    const actor = await auth(approver);
                    await task(actor, record);
                    await confirm(actor, 'Setujui', 'Setujui pengajuan');
                    await expect(actor.getByRole('button', {name: 'Setujui pengajuan', exact: true})).toHaveCount(0);
                    await park(actor);
                    if (code === 'MEK-A' && index === 0) {
                        await applicantPage.bringToFront();
                        // Observer stays on the detail page. Inertia must pick up the handoff by polling.
                        await checkPending(applicantPage, 'SDH', 30_000);
                    } else {
                        await applicantPage.reload();
                        await expectPage(applicantPage, 'Detail pengajuan Surat Tugas');
                    }
                }
                await expect(applicantPage.getByText('Siap diproses Cashier', {exact: true})).toBeVisible();
                await task(cashier, record);
                const download = cashier.getByRole('link', {name: 'Unduh PDF'});
                if (code === 'MEK-A') {
                    const [downloaded] = await Promise.all([cashier.waitForEvent('download'), download.click()]);
                    expect(downloaded.suggestedFilename()).toBe('Permohonan-ST-' + record.reference + '.pdf');
                    expect(await downloaded.failure()).toBeNull();
                }
                const pdf = await cashier.request.get((await download.getAttribute('href'))!);
                expect(pdf.ok()).toBe(true);
                expect(pdf.headers()['content-type']).toContain('application/pdf');
                expect(pdf.headers()['content-disposition']).toContain('attachment');
                expect(pdf.headers()['cache-control']).toContain('no-store');
                const print = await cashier.request.get((await cashier.getByRole('link', {name: 'Cetak formulir ST'}).getAttribute('href'))!);
                expect(print.ok()).toBe(true);
                expect(print.headers()['content-disposition']).toMatch(/^inline/);
                const bytes = await pdf.body();
                expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
                await fs.writeFile(info.outputPath(code + '.pdf'), bytes);
                await expect(cashier.getByText('Siap diproses Cashier', {exact: true})).toBeVisible();
                await expect(cashier.getByRole('button', {name: 'Catat kas keluar'})).toHaveCount(0);

                await cashier.getByLabel('Nomor ST resmi (opsional)').fill('SIM-' + record.reference);
                await cashier.getByRole('button', {name: 'Konfirmasi ST diproses', exact: true}).click();
                await expect(cashier.getByText(/ST telah diproses · Menunggu kas keluar/).first()).toBeVisible();
                await cashier.getByRole('button', {name: 'Catat kas keluar', exact: true}).click();
                await expectAdministrationDone(cashier);
                await park(cashier);
                await applicantPage.reload();
                await expectAdministrationDone(applicantPage);
                results[code] = {reference: record.reference, id: record.id, stages: stages.map(([stage]) => stage), execution: 'completed'};

                if (code === 'ADM') {
                    const tracking = await newPage();
                    await tracking.goto('/public/services/surat-tugas');
                    await tracking.getByRole('link', {name: 'Lacak Pengajuan', exact: true}).click(); // the button; the header link (Lacak pengajuan) leads to the same list
                    await verifyIdentity(tracking, employee, false);
                    await expectPage(tracking, 'Riwayat pengajuan saya');
                    await tracking.locator(`a[href="/public/st/history/${record.id}"]`).first().click();
                    await expectAdministrationDone(tracking);
                    const other = results['MEK-A'] as {id: string};
                    expect((await tracking.request.get('/public/st/history/' + other.id)).status()).toBe(404);
                    expect((await applicantPage.request.get('/st/tasks')).status()).toBe(403);
                    await tracking.screenshot({path: info.outputPath('tracking-completed.png')});
                    await park(tracking);
                }
                await park(applicantPage);
                console.log(code + ' → selesai ' + record.reference);
            });
        }

        await test.step('mekanik kedua ditolak oleh SPV yang ditugaskan dan dapat mengajukan perbaikan', async () => {
            const page = await newPage(true);
            await page.goto('/public/st/new');
            const employee = applicants['MEK-B'];
            await verifyIdentity(page, employee, true);
            const record = await submit(page, employee, 'MEK-B', marker);
            const peer = await auth(accounts['SPV-A']);
            expect((await peer.request.get('/st/tasks/' + record.id)).status()).toBe(404);
            const owner = await auth(accounts['SPV-B']);
            await task(owner, record);
            await owner.getByRole('button', {name: 'Tolak dengan alasan', exact: true}).click();
            const sheet = owner.getByRole('dialog');
            const note = sheet.getByLabel('Alasan penolakan');
            await note.fill('Kurang jelas');
            await sheet.getByRole('button', {name: 'Tolak pengajuan', exact: true}).click();
            await expect(sheet.getByText(/Alasan masih kurang/)).toBeVisible();
            const reason = 'Mohon lengkapi alamat tujuan dan jadwal kunjungan pelanggan pada pengajuan berikutnya.';
            await note.fill(reason);
            await sheet.getByRole('button', {name: 'Tolak pengajuan', exact: true}).click();
            await expect(owner.getByRole('dialog')).toHaveCount(0);
            await park(owner);
            await page.reload();
            await expect(page.getByText(reason, {exact: false}).first()).toBeVisible();
            await expect(page.getByText('Tidak dilanjutkan', {exact: true})).toHaveCount(5);
            await page.getByRole('link', {name: 'Buat pengajuan perbaikan'}).click();
            const corrected = await submit(page, employee, 'MEK-B', marker + '-perbaikan');
            expect(corrected.reference).not.toBe(record.reference);
            await checkPending(page, 'SUPERVISOR');
            results['MEK-B'] = {reference: record.reference, status: 'rejected', correction: corrected.reference};
            await page.screenshot({path: info.outputPath('correction.png')});
        });
        await fs.writeFile(info.outputPath('journeys.json'), JSON.stringify(results, null, 2) + '\n');
    } finally {
        await Promise.all(contexts.map(context => context.close()));
    }
});
