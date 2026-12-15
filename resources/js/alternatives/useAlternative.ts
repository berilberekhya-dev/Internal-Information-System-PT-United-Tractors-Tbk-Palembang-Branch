import {usePage} from '@inertiajs/react';

// Alternative screens live beside the current ones: ?tampilan=<name> turns one on, ?tampilan=biasa turns it off.
// `remember` keeps it on for this tab, for flows that move between pages (the Surat Tugas letter).
export function useAlternative(name: 'kartu' | 'loket' | 'surat', remember = false): boolean {
    const asked = new URLSearchParams(usePage().url.split('?')[1] ?? '').get('tampilan');
    if (!remember) return asked === name;
    const key = 'ut-alternatif-' + name;
    try {
        if (asked === name) sessionStorage.setItem(key, '1');
        if (asked === 'biasa') sessionStorage.removeItem(key);
        return asked !== 'biasa' && sessionStorage.getItem(key) === '1';
    } catch {
        return asked === name;
    }
}
