import {expect, test, type Page} from '@playwright/test';

async function identify(page: Page, email: string, profile = true) {
    await expect(page.getByRole('heading', {name: profile ? 'Identitas pemohon' : 'Cek pengajuan saya'})).toBeVisible();
    if (profile) {
        await page.getByLabel('Nama lengkap').fill('Pegawai Baru QA');
        await page.getByLabel('NRP', {exact: true}).fill('QA-731');
    }
    await page.getByLabel('Email', {exact: true}).fill(email);
    await page.getByRole('button', {name: 'Kirim kode', exact: true}).click();
    const code = page.getByTestId('simulation-code');
    await expect(code).toHaveText(/^\d{6}$/);
    await page.getByLabel('Kode verifikasi').fill(await code.innerText());
    await page.getByRole('button', {name: 'Verifikasi email', exact: true}).click();
}

test('brand and service images keep their placeholders until decoded or when unavailable', async ({page, browserName}, testInfo) => {
    await page.setViewportSize({width:1366, height:900});
    let releaseImages!: () => void;
    const held = new Promise<void>(resolve => { releaseImages = resolve; });
    await page.route(/\/branding\/(ut-white|ut-icon)\.png$|\/build\/assets\/ticket-[\w-]+\.(png|webp)$/, async route => {
        await held;
        await route.continue();
    });
    await page.route(/\/build\/assets\/feedback-[\w-]+\.(png|webp)$/, route => route.abort('failed'));
    try {
        await page.goto('/', {waitUntil:'domcontentloaded'});
        await expect(page.locator('.portal-entry-intro .ut-mark-frame')).toHaveAttribute('data-image-state','pending');
        await expect(page.locator('.portal-entry-intro .ut-fallback-mark')).toHaveText('UT');
        await expect(page.getByRole('heading', {name:'Layanan UT Palembang'})).toBeVisible();

        const logo = page.locator('.landing-header .ut-logo-frame');
        const ticket = page.locator('.active-card .public-card-art');
        const before = await logo.boundingBox();
        await expect(logo).toHaveAttribute('data-image-state','pending');
        await expect(logo.locator('.ut-fallback-wordmark')).toHaveText('UNITED TRACTORSmember of ASTRA');
        await expect(ticket).toHaveAttribute('data-image-state','pending');
        await expect(ticket.locator('.public-service-glyph svg')).toBeVisible();
        await expect(logo.locator('img')).toHaveCSS('opacity','0');
        await expect(ticket.locator('img')).toHaveCSS('opacity','0');
        // Evidence only: WebKit's screenshot waits for fonts, which never settle while the images are held.
        if (browserName !== 'webkit') await testInfo.attach('pending-images', {body: await page.screenshot(), contentType:'image/png'});

        releaseImages();
        await expect(logo).toHaveAttribute('data-image-state','ready');
        await expect(ticket).toHaveAttribute('data-image-state','ready');
        await expect(ticket.locator('img')).toHaveCSS('opacity','1');
        expect(await logo.boundingBox()).toEqual(before);

        await page.keyboard.press('ArrowRight');
        const feedback = page.locator('.active-card');
        await expect(feedback).toHaveAttribute('href','/public/services/feedback');
        await expect(feedback.locator('.public-card-art')).toHaveAttribute('data-image-state','failed');
        await expect(feedback.locator('.public-service-glyph svg')).toBeVisible();
        await expect(feedback.locator('img')).toHaveCSS('opacity','0');
        await page.getByRole('searchbox').fill('feedback');
        const result = page.locator('.landing-search-results').getByRole('link',{name:'Feedback & Bug'});
        await expect(result.locator('.landing-search-art')).toHaveAttribute('data-image-state','failed');
        await expect(result.locator('.public-service-glyph svg')).toBeVisible();
        await result.click();
        await expect(page).toHaveURL(/\/public\/identity$/);
    } finally {
        releaseImages();
    }
});

test('public home exposes five services with assets, keyboard controls and adaptive layout', async ({page}) => {
    test.setTimeout(100000);
    for (const [width, height] of [[320,568],[390,844],[600,900],[759,900],[760,900],[820,420],[1024,900],[1366,900],[1920,900]]) {
        await page.setViewportSize({width, height});
        await page.goto('/');
        await expect(page.getByRole('heading', {name: 'Layanan UT Palembang'})).toBeVisible();
        const activeCard = page.locator('.active-card');
        if (width < 760) {
            const icons = page.locator('.honeycomb-tile');
            await expect(icons).toHaveCount(7);
            await expect(page.locator('.honeycomb-viewport').getByRole('link')).toHaveCount(5);
            await expect(page.locator('.honeycomb-selection')).toHaveText('Tiket Pengaduan IT');
            await expect.poll(() => icons.evaluateAll(tiles => tiles.filter(tile => {
                const area = tile.getBoundingClientRect();
                const stage = tile.closest('.honeycomb-viewport')!.getBoundingClientRect();
                return area.left >= stage.left && area.right <= stage.right
                    && area.top >= stage.top && area.bottom <= stage.bottom
                    && area.width >= 43.9 && area.height >= 43.9;
            }).length)).toBe(7);
            await expect(activeCard).toHaveCount(0);
        } else {
            await expect(activeCard).toHaveAttribute('href', '/public/services/it');
            await expect(activeCard.locator('img')).toHaveAttribute('src', /\/build\/assets\/ticket-.*\.png$/);
            await expect.poll(() => activeCard.locator('img').evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
            await expect.poll(async () => Math.round((await page.locator('.public-slides').boundingBox())!.width)).toBe(width);
        }
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
        // DEC-068 amends DEC-061: phones scroll to reach the plain service list; wider screens stay one screen.
        if (width >= 760) await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(1);
        else await expect(page.locator('.landing-service-list').getByRole('link')).toHaveCount(5);
        if (width >= 760) {
            await page.keyboard.press('ArrowRight');
            await expect(activeCard).toHaveAttribute('href', '/public/services/feedback');
            await page.getByRole('button', {name: 'Temuan di Lapangan', exact: true}).click();
            await expect(activeCard).toHaveAttribute('href', '/public/services/finding');
        }
        await page.getByRole('searchbox').fill('feedback');
        await page.keyboard.press('ArrowLeft');
        if (width >= 760) await expect(activeCard).toHaveAttribute('href', '/public/services/finding');
        await expect(page.locator('.landing-search-results').getByRole('link', {name: 'Feedback & Bug'})).toHaveAttribute('href', '/public/services/feedback');
    }
    await page.getByRole('link', {name: 'Sign In', exact: true}).click();
    await expect(page).toHaveURL(/\/masuk$/);
});

test('guest forms accept finding evidence and feedback, and open the shared vehicle inspection', async ({page}) => {
    await page.setViewportSize({width: 390, height: 844});
    await page.goto('/public/services/finding');
    await identify(page, 'modules-'+Date.now()+'@example.test');
    await expect(page).toHaveURL(/\/public\/services\/finding$/);
    await page.getByLabel('Judul').fill('Lantai gudang licin QA');
    await page.getByLabel('Deskripsi').fill('Permukaan basah di dekat pintu gudang fiktif.');
    await page.getByLabel('Lokasi').fill('Gudang QA');
    await page.getByLabel('Tim tujuan').selectOption({index: 1});
    await page.locator('input[type=file][multiple]').setInputFiles({name:'bukti.png', mimeType:'image/png', buffer:Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMBAU69oFcAAAAASUVORK5CYII=', 'base64'
    )});
    await expect(page.getByRole('button', {name:'Lihat foto bukti.png'})).toBeVisible();
    await page.getByRole('button', {name:'Periksa jawaban'}).click();
    await expect(page.getByRole('heading', {name:'Periksa jawaban'})).toBeFocused();
    await expect(page.locator('.answer-review')).toContainText('Lantai gudang licin QA');
    await page.getByRole('button', {name:'Ubah jawaban'}).click();
    await expect(page.getByLabel('Judul')).toHaveValue('Lantai gudang licin QA');
    await page.getByRole('button', {name:'Periksa jawaban'}).click();
    await page.getByRole('button', {name:'Kirim laporan'}).click();
    await expect(page).toHaveURL(/\/public\/requests\/finding\/\d+$/);
    await expect(page.getByRole('button', {name:'Lihat foto bukti.png'})).toBeVisible();

    await page.goto('/public/services/feedback');
    await expect(page.getByRole('heading', {name:'Feedback & Bug'})).toBeVisible();
    await page.getByLabel('Jenis', {exact:true}).selectOption('idea');
    await page.getByLabel('Judul').fill('Ide untuk portal QA');
    await page.getByLabel('Halaman / modul').selectOption('/');
    await page.getByLabel('Uraian').fill('Tambahkan petunjuk untuk pengguna baru.');
    await page.getByRole('button', {name:'Periksa jawaban'}).click();
    await expect(page.locator('.answer-review')).toContainText('Ide untuk portal QA');
    await page.getByRole('button', {name:'Kirim feedback'}).click();
    await expect(page).toHaveURL(/\/public\/requests\/feedback\/\d+$/);
    await page.getByLabel('Komentar', {exact:true}).fill('Contoh komentar pemohon.');
    await page.getByRole('button', {name:'Kirim komentar'}).click();
    await expect(page.getByText('Contoh komentar pemohon.', {exact:true})).toBeVisible();

    await page.goto('/public/services/vehicle');
    await page.getByRole('link', {name:'Ajukan'}).first().click();
    await expect(page.getByRole('heading', {name:'Ajukan pemakaian'})).toBeVisible();
    await expect(page.getByText('QA-731')).toBeVisible();
});

test('guest sends an IT ticket, recovers it in another session and cannot enter the portal', async ({page, browser, baseURL}) => {
    const email = 'browser-'+Date.now()+'@example.test';
    await page.goto('/public/services/it');
    await identify(page, email);
    await expect(page).toHaveURL(/\/public\/services\/it$/);
    await page.getByLabel('Judul').fill('Komputer browser tidak menyala');
    await page.getByLabel('Deskripsi').fill('Perangkat QA tidak menyala setelah dinyalakan.');
    await page.getByLabel('Jenis Perangkat').selectOption('PC');
    await page.getByRole('button', {name:'Periksa jawaban'}).click();
    await expect(page.locator('.answer-review')).toContainText('PC');
    await page.getByRole('button', {name:'Kirim tiket IT'}).click();
    await expect(page).toHaveURL(/\/public\/requests\/it\/\d+$/);
    await expect(page.getByRole('status')).toContainText(/IT-\d+/);
    const url = page.url();
    await page.getByRole('button', {name:'Akhiri sesi'}).click();
    await expect(page).toHaveURL(new RegExp('/$'));
    await page.goBack();
    await expect(page).toHaveURL(/\/public\/identity$/);

    const other = await browser.newContext({baseURL});
    try {
        const second = await other.newPage();
        await second.goto('/public/requests');
        await identify(second, email, false);
        await second.getByRole('link', {name: /Komputer browser tidak menyala/}).click();
        await expect(second).toHaveURL(url);
        await second.goto('/dasbor');
        await expect(second).toHaveURL(/\/masuk$/);
    } finally {
        await other.close();
    }
});
test('carousel moves the same visible cards through the center and supports an interrupted drag', async ({page}) => {
    await page.setViewportSize({width: 1366, height: 800});
    await page.goto('/');
    await expect(page.getByRole('heading',{name:'Layanan UT Palembang'})).toBeVisible();
    await page.locator('.portal-entry-intro').waitFor({state:'detached'});
    const ticket = page.locator('[data-slot="0"]');
    const feedback = page.locator('[data-slot="1"]');
    await expect(ticket).toHaveClass(/active-card/);

    const frames = await page.evaluate(async () => {
        const ticket = document.querySelector<HTMLElement>('[data-slot="0"]')!;
        const feedback = document.querySelector<HTMLElement>('[data-slot="1"]')!;
        const pose = () => [ticket, feedback].map(card => ({
            x: Number(card.style.getPropertyValue('--x')), scale: Number(card.style.getPropertyValue('--scale')),
        }));
        const samples = [pose()];
        document.body.dispatchEvent(new KeyboardEvent('keydown', {key:'ArrowRight', bubbles:true, cancelable:true}));
        const start = performance.now();
        while (performance.now() - start < 900) {
            await new Promise(requestAnimationFrame);
            samples.push(pose());
        }
        return samples;
    });

    expect(frames[0]).toEqual([{x:0,scale:1}, {x:1.11,scale:.82}]);
    const moving = frames.filter(([outgoing, incoming]) => outgoing.x < -.05 && outgoing.x > -1.1 && incoming.x < 1.11 && incoming.x > .10);
    expect(new Set(moving.map(([outgoing]) => outgoing.x)).size).toBeGreaterThanOrEqual(4);
    expect(moving.some(([outgoing, incoming]) => outgoing.scale < .98 && incoming.scale > .92)).toBe(true);
    await expect.poll(() => ticket.evaluate(card => Number(card.style.getPropertyValue('--x')))).toBe(-1.11);
    await expect.poll(() => feedback.evaluate(card => Number(card.style.getPropertyValue('--x')))).toBe(0);
    await expect(feedback).toHaveClass(/active-card/);

    const box = (await feedback.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 115, y, {steps: 12});
    const dragX = await feedback.evaluate(card => Number(card.style.getPropertyValue('--x')));
    expect(dragX).toBeLessThan(-.10);
    expect(dragX).toBeGreaterThan(-1.21);
    await page.mouse.up();
    await expect(page.locator('.active-card')).toHaveAttribute('data-service', 'finding');
    await expect(page).toHaveURL(/\/$/);

    // Repeated direction changes keep all focus and link state on a single selected card.
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('.active-card')).toHaveCount(1);
    await expect(page.locator('.active-card')).toHaveAttribute('data-service', 'vehicle');
    await page.locator('.active-card').press('ArrowRight');
    await expect(page.locator('.active-card')).toHaveAttribute('data-service', 'surat-tugas');
    await expect.poll(() => page.locator('.active-card').evaluate(card => Number(card.style.getPropertyValue('--x')))).toBe(0);
});

test('carousel honors reduced motion while keeping selection and navigation usable', async ({page}) => {
    await page.setViewportSize({width: 1366, height: 800});
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.goto('/');
    await page.getByRole('link', {name: 'Tampilkan Feedback & Bug'}).click();
    const feedback = page.locator('.active-card');
    await expect(feedback).toHaveAttribute('data-service', 'feedback');
    expect(await feedback.evaluate(card => Number(card.style.getPropertyValue('--x')))).toBe(0);
    await feedback.click();
    await expect(page).toHaveURL(/\/public\/identity$/);
});
test('mobile honeycomb follows diagonal touch drag and opens a tapped service', async ({browser, browserName, baseURL}) => {
    test.skip(browserName !== 'chromium', 'Uses Chromium touch input through CDP.');
    const context = await browser.newContext({baseURL, viewport:{width:390,height:844}, hasTouch:true, isMobile:true, reducedMotion:'reduce'});
    try {
        const page = await context.newPage();
        await page.goto('/');
        await expect(page.getByRole('heading',{name:'Layanan UT Palembang'})).toBeVisible();
        await expect(page.locator('.public-card')).toHaveCount(0);
        const viewport = page.locator('.honeycomb-viewport');
        const box = (await viewport.boundingBox())!;
        const x = Math.round(box.x + box.width * .58);
        const y = Math.round(box.y + box.height * .58);
        const cdp = await context.newCDPSession(page);
        await cdp.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[{x,y}]});
        for (let step = 1; step <= 7; step++) {
            await cdp.send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:[{x:x-step*12,y:y-step*10}]});
        }
        const position = await page.locator('.honeycomb-board').evaluate(board => {
            const moved = new DOMMatrix(getComputedStyle(board).transform);
            return {x:moved.m41,y:moved.m42};
        });
        expect(position.x).toBeLessThan(-45);
        expect(position.y).toBeLessThan(-20);
        await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
        await expect(page).toHaveURL(/\/$/);
        const selected = viewport.locator('[data-centered="true"]');
        await expect(selected).not.toHaveAttribute('data-service', 'it');

        const centered = async () => selected.evaluate(tile => {
            const stage = tile.closest('.honeycomb-viewport')!.getBoundingClientRect();
            const icon = tile.getBoundingClientRect();
            return Math.hypot(icon.x + icon.width / 2 - stage.x - stage.width / 2,
                icon.y + icon.height / 2 - stage.y - stage.height / 2);
        });
        await expect.poll(centered).toBeLessThan(2);
        await selected.tap();
        await expect(page).toHaveURL(/\/public\/identity$/);
    } finally {
        await context.close();
    }
});

test('desktop octagon shows three front, two sides and three rear positions', async ({page}) => {
    await page.emulateMedia({reducedMotion:'reduce'});
    for (const width of [820, 1366]) {
        await page.setViewportSize({width,height:800});
        await page.goto('/');
        await expect(page.getByRole('heading',{name:'Layanan UT Palembang'})).toBeVisible();
        await expect(page.locator('.public-card')).toHaveCount(8);
        const options = page.getByRole('group',{name:'Pilih layanan'});
        await expect(options.getByRole('button')).toHaveCount(5);
        await expect(page.getByRole('button',{name:/Layanan sebelumnya|Layanan berikutnya/})).toHaveCount(0);
        const tracking = page.getByRole('link',{name:'Mau cek pengajuan kamu? Klik di sini'});
        const [dots,link] = [await options.boundingBox(),await tracking.boundingBox()];
        expect(Math.abs(dots!.x + dots!.width / 2 - width / 2)).toBeLessThan(1);
        expect(link!.y).toBeGreaterThanOrEqual(dots!.y + dots!.height);
        for (const name of ['Tiket Pengaduan IT','Feedback & Bug','Temuan di Lapangan','Pinjam Kendaraan','Pengajuan Surat Tugas']) {
            await options.getByRole('button',{name,exact:true}).click();
            const visibleGroups = await page.locator('.public-card').evaluateAll(cards => cards.map(card=>card.getAttribute('data-position')).sort());
            expect(visibleGroups).toEqual(['center','front','front','rear','rear','rear','side','side']);
            await expect(page.locator('.public-card[data-position="rear"][aria-hidden="true"]')).toHaveCount(3);
            await expect(page.locator('.active-card')).toHaveAttribute('aria-label',name);
            await expect(page.locator('.active-card .public-card-back')).toBeHidden();
            await expect(page.locator('.active-card .public-card-caption')).toHaveText(name);
            expect(await page.locator('.active-card .public-card-caption').evaluate(caption => {
                const bounds = caption.getBoundingClientRect();
                const hit = document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
                return caption.contains(hit);
            })).toBe(true);
        }
    }
    await page.getByRole('link',{name:'Mau cek pengajuan kamu? Klik di sini'}).click();
    await expect(page).toHaveURL(/\/public\/identity$/);
    await expect(page.getByRole('heading',{name:'Cek pengajuan saya'})).toBeVisible();
});

test('public identity uses a fixed screen and supports email and NRP simulation', async ({page}) => {
    await page.emulateMedia({colorScheme:'light'});
    await page.setViewportSize({width:390,height:844});
    await page.goto('/');
    await expect(page.getByRole('heading',{name:'Layanan UT Palembang'})).toBeVisible();
    const backdrop = await page.locator('.public-scene').evaluate(node=>getComputedStyle(node).backgroundColor);
    expect(backdrop).toBe('rgb(20, 20, 19)');
    const tile = page.locator('.honeycomb-tile[data-centered="true"]');
    await expect(tile).toHaveAttribute('data-service', 'it');
    await tile.click();
    await expect(page.getByRole('heading',{name:'Identitas pemohon'})).toBeVisible();
    expect(await page.locator('.public-scene').evaluate(node=>getComputedStyle(node).backgroundColor)).toBe(backdrop);
    expect(await page.locator('.public-shell').evaluate(node=>getComputedStyle(node).colorScheme)).toBe('dark');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(1);
    await page.getByRole('button',{name:'Isi data simulasi'}).click();
    await expect(page.getByLabel('NRP',{exact:true})).toHaveValue('001234');
    const email = page.getByLabel('Email',{exact:true});
    await expect(email).toHaveValue(/@example\.test$/);
    const exampleAddress = await email.inputValue();
    await email.fill('portal-prepilot-test-only@gmail.com');
    await page.getByRole('button',{name:'Kirim kode',exact:true}).click();
    await expect(page.getByText(/Pengiriman ke Gmail atau email kantor belum aktif/).first()).toBeVisible();
    await email.fill(exampleAddress);
    await page.getByRole('button',{name:'Kirim kode',exact:true}).click();
    const code = page.getByTestId('simulation-code');
    await expect(code).toHaveText(/^\d{6}$/);
    await page.getByLabel('Kode verifikasi').fill(await code.innerText());
    await page.getByRole('button',{name:'Verifikasi email',exact:true}).click();
    await expect(page).toHaveURL(/\/public\/services\/it$/);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(1);
});

test('a fresh visit can skip the intro, deep links open directly, and reduced motion never shows it', async ({browser}) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto('/');
    const intro = page.locator('.portal-entry-intro');
    await expect(intro).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(intro).toHaveCount(0,{timeout:1000});
    await expect(page.locator('#main-content')).toBeFocused();
    await context.close();
    // The intro belongs to the front door: a direct /login in a fresh browser opens the form at once.
    const direct = await browser.newContext();
    const login = await direct.newPage();
    await login.goto('/masuk');
    await expect(login.getByLabel(/ID pegawai|Employee ID/)).toBeEditable();
    await expect(login.locator('.portal-entry-intro')).toHaveCount(0);
    await direct.close();
    const calm = await browser.newContext({reducedMotion:'reduce'});
    const second = await calm.newPage();
    await second.goto('/');
    await expect(second.locator('#portal-boot-status')).toHaveCount(0);
    await expect(second.locator('.portal-entry-intro')).toHaveCount(0);
    await calm.close();
});

test('intro is a short brand moment once per 12 hours and Sign In opens the form directly', async ({page}) => {
    await page.goto('/');
    const intro = page.locator('.portal-entry-intro');
    await expect(intro).toBeVisible();
    await expect(intro.getByText('UNITED TRACTORS',{exact:true})).toBeVisible();
    await expect(intro.getByText('member of ASTRA',{exact:true})).toBeVisible();
    await expect(intro.getByText('Terbang Melesat, Lanjakke Nian!',{exact:true})).toBeVisible();
    await expect(intro.locator('.entry-progress')).toHaveCount(0);
    await expect(intro.getByRole('button')).toHaveCount(0);
    await expect(intro).toHaveCount(0,{timeout:2000});

    await page.reload();
    await expect(page.locator('#portal-boot-status')).toHaveCount(0);
    await expect(intro).toHaveCount(0);
    await page.getByRole('link',{name:'Sign In',exact:true}).click();
    await expect(page).toHaveURL(/\/masuk$/);
    await expect(page.getByLabel(/ID pegawai|Employee ID/)).toBeEditable();
    await expect(intro).toHaveCount(0);

    const submit = page.getByRole('button',{name:/^(Masuk|Sign in)$/i});
    await page.getByLabel(/ID pegawai|Employee ID/).fill('ar_officer.demo');
    await page.getByLabel('Password',{exact:true}).fill('invalid-test-password');
    await submit.click();
    await expect(page.locator('.form-errors')).toBeVisible();
    await expect(intro).toHaveCount(0);
    await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_PASSWORD!);
    await submit.click();
    await expect(page).toHaveURL(/\/beranda$/);
    await expect(page.locator('.ut-body')).toBeVisible({timeout:2800});
    await expect(intro).toHaveCount(0);
    await page.reload();
    await expect(page.locator('.ut-body')).toBeVisible();
    await expect(intro).toHaveCount(0);
});
