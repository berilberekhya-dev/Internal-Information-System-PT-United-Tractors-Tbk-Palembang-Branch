import {formatLocale} from './i18n.ts';

// Show WIB, store UTC (CLAUDE.md). Dates read "10 Des 2026" in lists and "10 Desember 2026" in sentences,
// times read "14.05 WIB", money reads "Rp1.250.000" and an empty amount stays empty, never Rp0.
const zone = 'Asia/Jakarta';
const toDate = (value: string | Date) => (value instanceof Date ? value : new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00+07:00` : value));

export function wibDate(value: string | Date, style: 'short' | 'long' | 'weekday' = 'short'): string {
  const options: Intl.DateTimeFormatOptions = style === 'weekday'
    ? {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: zone}
    : {day: 'numeric', month: style === 'long' ? 'long' : 'short', year: 'numeric', timeZone: zone};
  const text = new Intl.DateTimeFormat(formatLocale(), options).format(toDate(value));
  return style === 'weekday' ? text.replace(/^(\S+?),? /, '$1, ') : text;
}

export function wibTime(value: string | Date): string {
  return new Intl.DateTimeFormat(formatLocale(), {hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: zone}).format(toDate(value)).replace(':', '.') + ' WIB';
}

/** "10 Des 2026, 14.05 WIB" */
export const wibDateTime = (value: string | Date) => `${wibDate(value)}, ${wibTime(value)}`;

/** "Rp1.250.000"; null, undefined and empty strings stay empty. */
export function rupiah(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '';
  return 'Rp' + Number(value).toLocaleString('id-ID');
}
