const illustrations = import.meta.glob<string>('./art/*.png', {
    eager: true,
    import: 'default',
    query: '?url',
});

const webp = import.meta.glob<string>('./art/*.webp', {
    eager: true,
    import: 'default',
    query: '?url',
});

/** DEC-069 P3.3: WebP copy of the PNG (about 85% smaller); the PNG stays as the fallback. */
export function serviceArtWebp(art: string) {
    return webp[`./art/${art}.webp`];
}

export function serviceArt(art: string) {
    return illustrations[`./art/${art}.png`] ?? `/branding/services/${art}.webp`;
}
import {BriefcaseBusiness, CarFront, MessageSquareText, Search, Ticket, type LucideIcon} from 'lucide-react';


const serviceIcons: Record<string, LucideIcon> = {
    'surat-tugas': BriefcaseBusiness,
    it: Ticket,
    vehicle: CarFront,
    finding: Search,
    feedback: MessageSquareText,
};

export function serviceIcon(key: string) {
    return serviceIcons[key] ?? Search;
}
