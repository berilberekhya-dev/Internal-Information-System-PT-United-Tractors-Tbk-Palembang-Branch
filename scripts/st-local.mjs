import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {connection, pg, php, phpServerArguments, root, runtime} from './local-environment.mjs';
import {launchHidden, runHidden} from './windows-process.mjs';

const args = new Set(process.argv.slice(2));
const options = ['--browser', '--rebuild', '--backend', '--stop'];
if ([...args].some(option => !options.includes(option)) || (args.has('--backend') && args.size !== 1)
    || (args.has('--stop') && args.has('--rebuild'))) {
    throw Error('Gunakan --browser, --rebuild, --backend, atau --stop.');
}

const base = path.join(runtime, 'st-local');
const postgres = path.join(base, 'postgres');
const profile = args.has('--backend') ? 'backend' : args.has('--browser') ? 'browser' : 'manual';
const database = profile === 'manual' ? 'ut_portal_st_local' : 'ut_portal_st_browser';
const address = profile === 'manual' ? '127.0.0.1:8096' : '127.0.0.1:8097';
const url = 'http://' + address;
const folder = path.join(base, profile);
const publicDir = path.join(folder, 'public');
const artisanPath = path.join(root, 'scripts/artisan.php');
const services = ['http', 'worker', 'scheduler'];
const tempMarker = 'sys_temp_dir=' + path.join(folder, 'temp');
const pidFile = name => path.join(folder, name + '.pid');
const exists = file => fs.access(file).then(() => true, () => false);
const execute = (file, argv, env) => runHidden(file, argv, {cwd: root, env, maxBuffer: 8 * 1024 * 1024});

// Windows PowerShell 5.1 ships with Windows; PowerShell 7 does not exist on every host (this one has none), and both run these two -Command calls.
const shell = process.platform === 'win32' ? 'powershell.exe' : 'pwsh';

async function ownedPid(name) {
    const pid = Number(await fs.readFile(pidFile(name), 'utf8').catch(() => ''));
    if (!Number.isSafeInteger(pid) || pid <= 0) return null;
    const quote = value => "'" + value.replaceAll("'", "''") + "'";
    const query = `$service = Get-CimInstance Win32_Process -Filter "ProcessId=${pid}"; if ($service.ExecutablePath -eq ${quote(php)} -and $service.CommandLine -like ('*' + ${quote(tempMarker)} + '*')) { $service.ProcessId }`;
    const result = await execute(shell, ['-NoProfile', '-Command', query], process.env);
    return Number(result.stdout.trim()) === pid ? pid : null;
}

async function stopProfile() {
    for (const name of services) {
        const pid = await ownedPid(name);
        if (pid) await execute(shell, ['-NoProfile', '-Command', 'Stop-Process -Id ' + pid], process.env);
    }
    console.log('Preview Surat Tugas ' + profile + ' dihentikan. Database simulasi tersedia untuk sesi berikutnya.');
}

async function jsonOrCreate(file, create) {
    try {
        return JSON.parse(await fs.readFile(file, 'utf8'));
    } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        const contents = create();
        await fs.writeFile(file, JSON.stringify(contents, null, 2) + '\n', {flag: 'wx'});
        return contents;
    }
}

async function findPython() {
    const bundled = path.join(os.homedir(), '.cache', 'codex-runtimes', 'codex-primary-runtime', 'dependencies', 'python', 'python.exe');
    const choices = process.env.ST_PDF_PYTHON ? [process.env.ST_PDF_PYTHON] : [bundled, 'python'];
    for (const executable of choices) {
        try {
            await execute(executable, ['-c', 'import reportlab'], process.env);
            return executable;
        } catch {
            // Try the next installed Python.
        }
    }
    throw Error('Python dengan ReportLab diperlukan untuk uji PDF. Tetapkan ST_PDF_PYTHON ke instalasi yang sesuai.');
}

async function databaseEnvironment() {
    await fs.mkdir(base, {recursive: true});
    const secret = await jsonOrCreate(path.join(base, 'postgres.json'), () => ({
        password: crypto.randomBytes(24).toString('base64url'),
    }));
    const pgEnv = {...process.env, PGPASSWORD: secret.password, PGCONNECT_TIMEOUT: '2'};
    const vars = {DB_HOST: '127.0.0.1', DB_PORT: '55441', DB_USERNAME: 'postgres', DB_PASSWORD: secret.password};
    const options = connection(vars);
    const admin = (sql) => execute(pg('psql'), [...options, '-d', 'postgres', '-XtAc', sql], pgEnv);
    if (!(await exists(path.join(postgres, 'PG_VERSION')))) {
        const pwfile = path.join(base, 'initdb-password.txt');
        await fs.writeFile(pwfile, secret.password + '\n', {flag: 'wx'});
        try {
            await execute(pg('initdb'), ['-D', postgres, '-U', 'postgres', '-A', 'scram-sha-256', '--pwfile', pwfile,
                '--encoding=UTF8', '--no-instructions'], pgEnv);
        } finally {
            await fs.rm(pwfile, {force: true});
        }
    }
    const reachable = await execute(pg('pg_isready'), ['-h', vars.DB_HOST, '-p', vars.DB_PORT, '-q', '-t', '2'], pgEnv)
        .then(() => true, error => error.code === 1);
    if (!reachable) {
        await launchHidden(pg('postgres'), ['-D', postgres, '-h', vars.DB_HOST, '-p', vars.DB_PORT],
            {env: pgEnv, directory: base, name: 'postgres', pidFile: path.join(base, 'postgres.pid')});
    }
    const deadline = Date.now() + 180_000;
    let identity;
    while (!identity && Date.now() < deadline) {
        identity = await admin('SHOW data_directory').then(result => result.stdout.trim(), () => null);
        if (!identity) await wait(1500);
    }
    if (!identity || path.resolve(identity).toLowerCase() !== postgres.toLowerCase()) {
        throw Error('Penyimpanan PostgreSQL Surat Tugas tidak terverifikasi. Periksa .runtime/st-local/postgres-error.log.');
    }
    const target = args.has('--backend') ? 'ut_portal_test' : database;
    if ((await admin(`SELECT 1 FROM pg_database WHERE datname='${target}'`)).stdout.trim() !== '1') {
        await execute(pg('createdb'), [...options, target], pgEnv);
    }
    return {...vars, DB_DATABASE: target};
}

async function appEnvironment(db, python) {
    const storage = path.join(folder, 'storage');
    const cache = path.join(folder, 'bootstrap-cache');
    const cacheFile = name => path.relative(root, path.join(cache, name));
    await Promise.all([
        'app/private', 'app/public', 'framework/views', 'framework/cache/data', 'framework/sessions', 'logs',
    ].map(relative => fs.mkdir(path.join(storage, relative), {recursive: true})));
    await Promise.all([cache, path.join(folder, 'temp'), publicDir].map(dir => fs.mkdir(dir, {recursive: true})));
    const keys = await jsonOrCreate(path.join(folder, 'keys.json'), () => ({
        app: 'base64:' + crypto.randomBytes(32).toString('base64'),
        fixtures: crypto.randomBytes(20).toString('base64url'),
    }));
    const env = {...process.env, ...db,
        APP_ENV: 'local', APP_DEBUG: 'false', APP_URL: url, APP_KEY: keys.app, APP_PREVIOUS_KEYS: '',
        ASSET_URL: '', DB_CONNECTION: 'pgsql', DB_URL: '', DB_SSLMODE: 'disable',
        LARAVEL_STORAGE_PATH: storage, APP_CONFIG_CACHE: cacheFile('config.php'),
        APP_ROUTES_CACHE: cacheFile('routes.php'), APP_EVENTS_CACHE: cacheFile('events.php'),
        APP_SERVICES_CACHE: cacheFile('services.php'), APP_PACKAGES_CACHE: cacheFile('packages.php'),
        VIEW_COMPILED_PATH: path.join(storage, 'framework', 'views'),
        SESSION_DRIVER: 'database', SESSION_CONNECTION: 'pgsql', SESSION_COOKIE: 'ut_st_' + profile,
        SESSION_DOMAIN: '', SESSION_SECURE_COOKIE: 'false', CACHE_STORE: 'database', CACHE_PREFIX: 'ut_st_' + profile,
        DB_CACHE_CONNECTION: 'pgsql', DB_CACHE_LOCK_CONNECTION: 'pgsql', QUEUE_CONNECTION: 'database', DB_QUEUE_CONNECTION: 'pgsql',
        FILESYSTEM_DISK: 'local', PORTAL_PRIVATE_STORAGE_ROOT: path.join(storage, 'app', 'private'), LOG_CHANNEL: 'single',
        PORTAL_DEMO_MODE: 'true', PORTAL_PUBLIC_SIMULATION: 'true', PORTAL_PUBLIC_MAIL_ENABLED: 'false',
        PORTAL_PUBLIC_URL: url, PORTAL_EMAIL_ENABLED: 'false', ST_MAIL_ENABLED: 'false', MAIL_MAILER: 'array',
        ST_PDF_PYTHON: python, ST_LOCAL_FIXTURE_PASSWORD: keys.fixtures,
    };
    return env;
}

async function build(env) {
    const active = path.join(publicDir, 'build');
    const manifest = path.join(active, 'manifest.json');
    if ((await exists(manifest)) && !args.has('--rebuild')) return;
    const stage = await fs.mkdtemp(path.join(folder, 'build-'));
    await execute(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), 'build', '--outDir', stage, '--base=/build/'], env);
    await execute(process.execPath, [path.join(root, 'scripts/check-build-graph.mjs'), path.join(stage, 'manifest.json')], env);
    await fs.cp(path.join(stage, 'assets'), path.join(active, 'assets'), {recursive: true});
    await fs.cp(path.join(root, 'public/branding'), path.join(publicDir, 'branding'), {recursive: true});
    await fs.copyFile(path.join(root, 'public/favicon.ico'), path.join(publicDir, 'favicon.ico'));
    const pending = path.join(active, `manifest.${process.pid}.pending`);
    await fs.copyFile(path.join(stage, 'manifest.json'), pending);
    await fs.rename(pending, manifest);
    console.log('Build Surat Tugas siap dan graph aset terverifikasi.');
}

async function artisan(argv, env) {
    const {stdout} = await execute(php, ['-d', tempMarker, artisanPath, ...argv], env);
    if (stdout.trim()) console.log(stdout.trim());
}

async function health() {
    return fetch(url + '/health', {signal: AbortSignal.timeout(3000)}).catch(() => null);
}

async function start() {
    if (args.has('--stop')) return stopProfile();
    const python = await findPython();
    const env = await appEnvironment(await databaseEnvironment(), python);
    if (args.has('--backend')) {
        const testEnvironment = {...env, APP_ENV: 'testing'};
        // PHPUnit also forces ut_portal_test. This dedicated cluster cannot reach demo or prepilot.
        await artisan(['migrate', '--env=testing', '--force', '--no-ansi'], testEnvironment);
        const result = await execute(php, ['-d', tempMarker, path.join(root, 'vendor/bin/phpunit'), '--no-progress',
            'tests/Unit', 'tests/Feature', 'tests/Concurrency'], testEnvironment);
        await fs.writeFile(path.join(folder, 'phpunit-result.log'), result.stdout);
        console.log(result.stdout.trim());
        return;
    }
    await build(env);
    await artisan(['migrate', '--force', '--no-ansi'], env);
    const catalog = path.join(folder, 'fixtures.json');
    if (!await exists(catalog)) {
        const result = await execute(php, ['-d', tempMarker, path.join(root, 'scripts/st-local-fixtures.php')], env);
        console.log(result.stdout.trim());
    }
    if (profile === 'manual') {
        const {accounts} = JSON.parse(await fs.readFile(catalog, 'utf8'));
        const credentials = path.join(folder, 'credentials.txt');
        if (!await exists(credentials)) {
            await fs.writeFile(credentials, [
                'Akun fiktif Surat Tugas untuk ' + url + '/login',
                'Password awal seluruh akun: ' + env.ST_LOCAL_FIXTURE_PASSWORD,
                '',
                ...Object.entries(accounts.LAB).map(([role, id]) => role + '  ' + id),
                '',
            ].join('\n'), {flag: 'wx'});
        }
    }
    const response = await health();
    if (response?.headers.get('X-Portal-ST-Preview') !== database) {
        if (response) throw Error('Port ' + address + ' sedang dipakai aplikasi lain.');
        if (!await ownedPid('http')) {
            const http = await phpServerArguments(address, {
                publicDirectory: publicDir, router: path.join(root, 'scripts/st-local-router.php'),
            });
            await launchHidden(php, ['-d', tempMarker, ...http], {env, directory: folder, name: 'http', pidFile: pidFile('http')});
        }
    }
    for (const [name, command] of [['worker', ['queue:work', '--sleep=2', '--tries=3', '--timeout=60']], ['scheduler', ['schedule:work']]]) {
        if (!await ownedPid(name)) {
            await launchHidden(php, ['-d', tempMarker, artisanPath, ...command],
                {env, directory: folder, name, pidFile: pidFile(name)});
        }
    }
    for (let attempt = 0; attempt < 20; attempt++) {
        const ready = await health();
        if (ready?.ok && ready.headers.get('X-Portal-ST-Preview') === database) {
            console.log('Surat Tugas ' + profile + ': ' + url + '/public/services/surat-tugas');
            if (profile === 'manual') console.log('Katalog akun: ' + path.join(folder, 'credentials.txt'));
            return;
        }
        await wait(1000);
    }
    throw Error('Preview belum sehat. Periksa ' + path.join(folder, 'http-error.log'));
}

try {
    await start();
} catch (error) {
    // ExecFile's default error string can contain arguments. Keep persisted credentials out of output.
    const details = [error.stdout, error.stderr].filter(Boolean).join('\n').trim();
    console.error(details || error.message);
    process.exitCode = 1;
}
