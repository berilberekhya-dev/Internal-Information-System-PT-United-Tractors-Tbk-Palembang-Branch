const illustrations = import.meta.glob<string>('./art/*.png', {
    eager: true,
    import: 'default',
    query: '?url',
});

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
