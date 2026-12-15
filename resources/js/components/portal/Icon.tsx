import {
  AlarmClock, BriefcaseBusiness, Car, ChartColumn, Check, ChevronDown, ChevronRight, CircleAlert, CircleCheck, CircleDot, CircleSlash,
  CircleX, ClipboardList, Clock, Ellipsis, FileText, HardHat, Hourglass, House, Inbox, Info, Laptop, LoaderCircle, LogIn, LogOut,
  MessageSquareWarning, OctagonAlert, Package, PencilLine, ReceiptText, RotateCw, ScanLine, Settings2, ShieldCheck, ShieldX, SquarePlus,
  TriangleAlert, WifiOff, X, Link as LinkIcon, CircleHelp,
} from 'lucide-react';
import {cx} from './cx';

// The icons the design system names (README, "Iconography"), plus the few the components themselves need.
const icons = {
  'alarm-clock': AlarmClock, 'briefcase-business': BriefcaseBusiness, car: Car, 'chart-column': ChartColumn, check: Check,
  'chevron-down': ChevronDown, 'chevron-right': ChevronRight, 'circle-alert': CircleAlert, 'circle-check': CircleCheck,
  'circle-dot': CircleDot, 'circle-help': CircleHelp, 'circle-slash': CircleSlash, 'circle-x': CircleX, 'clipboard-list': ClipboardList,
  clock: Clock, ellipsis: Ellipsis, 'file-text': FileText, 'hard-hat': HardHat, hourglass: Hourglass, house: House, inbox: Inbox,
  info: Info, laptop: Laptop, 'loader-circle': LoaderCircle, 'log-in': LogIn, 'log-out': LogOut, link: LinkIcon,
  'message-square-warning': MessageSquareWarning, 'octagon-alert': OctagonAlert, package: Package, 'pencil-line': PencilLine,
  'receipt-text': ReceiptText, 'rotate-cw': RotateCw, 'scan-line': ScanLine, 'settings-2': Settings2, 'shield-check': ShieldCheck, 'shield-x': ShieldX,
  'square-plus': SquarePlus, 'triangle-alert': TriangleAlert, 'wifi-off': WifiOff, x: X,
} as const;

export type IconName = keyof typeof icons;

export function Icon({name, className}: {name: IconName; className?: string}) {
  const Component = icons[name];
  return <Component className={cx('ut-icon', className)} aria-hidden="true" focusable="false" />;
}
