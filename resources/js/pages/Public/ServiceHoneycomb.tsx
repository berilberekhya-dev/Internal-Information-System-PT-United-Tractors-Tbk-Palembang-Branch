import {Link, router} from '@inertiajs/react';
import {useLayoutEffect, useRef, useState, type PointerEvent} from 'react';
import {t} from '../../lib/i18n';
import type {Services} from './Landing';
import {PublicTrackingLink} from './PublicTrackingLink';
import {serviceIcon} from './service-art';

const home = {x: 0, y: 0};
const row = Math.sqrt(3) / 2;
const positions = [
    home,
    {x: -.5, y: -row}, {x: .5, y: -row},
    {x: 1, y: 0}, {x: .5, y: row},
    {x: -.5, y: row}, {x: -1, y: 0},
];

type Point = {x: number; y: number};
type Gesture = {id: number; start: Point; startedAt: number; origin: Point; dragging: boolean; tile: HTMLAnchorElement|null};

function closestTile(position: Point, count: number) {
    let index = 0;
    let nearest = Infinity;
    for (const [slot, tile] of positions.slice(0, count).entries()) {
        const distance = Math.hypot(position.x + tile.x, position.y + tile.y);
        if (distance < nearest) {
            nearest = distance;
            index = slot;
        }
    }
    return index;
}

function dragOffset(drag: Gesture, dx: number, dy: number, pitch: number) {
    return {
        x: Math.max(-1, Math.min(1, drag.origin.x + dx / pitch)),
        y: Math.max(-row, Math.min(row, drag.origin.y + dy / pitch)),
    };
}

export default function ServiceHoneycomb({services}: {services: Services}) {
    const items = Object.entries(services);
    const tiles = items.length > 1
        ? [items[0], ...positions.slice(1).map((_, index) => items[1 + index % (items.length - 1)])]
        : items;
    const viewport = useRef<HTMLDivElement>(null);
    const gesture = useRef<Gesture|null>(null);
    const suppressClick = useRef(0);
    const [geometry, setGeometry] = useState({pitch: 88, diameter: 76});
    const [selected, setSelected] = useState(0);
    const [dragPosition, setDragPosition] = useState<Point|null>(null);
    const selectedTile = positions[selected];
    const origin = {x: -selectedTile.x, y: -selectedTile.y};
    const position = dragPosition ?? origin;
    const active = closestTile(position, tiles.length);

    useLayoutEffect(() => {
        const stage = viewport.current;
        if (!stage) return;
        const measure = () => {
            const pitch = Math.max(52, Math.min(108, (stage.clientWidth - 20) / 3, (stage.clientHeight - 12) / 2.8));
            setGeometry({pitch, diameter: Math.max(52, pitch * .87)});
        };
        const resize = new ResizeObserver(measure);
        resize.observe(stage);
        measure();
        return () => resize.disconnect();
    }, []);

    const pointerDown = (event: PointerEvent<HTMLDivElement>) => {
        if (!event.isPrimary || event.button !== 0) return;
        suppressClick.current = 0;
        const tile = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a.honeycomb-tile') : null;
        gesture.current = {
            id: event.pointerId, start: {x: event.clientX, y: event.clientY},
            startedAt: event.timeStamp, origin, dragging: false, tile,
        };
    };

    const pointerMove = (event: PointerEvent<HTMLDivElement>) => {
        const drag = gesture.current;
        if (!drag || drag.id !== event.pointerId) return;
        const dx = event.clientX - drag.start.x;
        const dy = event.clientY - drag.start.y;
        if (!drag.dragging) {
            if (Math.hypot(dx, dy) < 8) return;
            drag.dragging = true;
            event.currentTarget.setPointerCapture(event.pointerId);
        }
        setDragPosition(dragOffset(drag, dx, dy, geometry.pitch));
    };

    const finishGesture = (event: PointerEvent<HTMLDivElement>) => {
        if (event.type === 'lostpointercapture' && event.target !== event.currentTarget) return;
        const drag = gesture.current;
        if (!drag || drag.id !== event.pointerId) return;
        gesture.current = null;
        if (!drag.dragging) {
            // Touch browsers can suppress the native click immediately after a pan.
            if (event.type === 'pointerup' && event.pointerType === 'touch' && drag.tile
                && event.timeStamp - drag.startedAt < 500
                && drag.tile.contains(document.elementFromPoint(event.clientX, event.clientY))) {
                suppressClick.current = performance.now() + 350;
                router.visit(drag.tile.pathname);
            }
            return;
        }
        suppressClick.current = performance.now() + 350;
        if (event.type === 'pointerup') {
            const end = dragOffset(drag, event.clientX - drag.start.x, event.clientY - drag.start.y, geometry.pitch);
            setSelected(closestTile(end, tiles.length));
        }
        setDragPosition(null);
    };

    if (!tiles.length) return null;
    const activeName = t(tiles[active][1][0]);

    return <section className="public-honeycomb" aria-label={t('Pilih layanan')}>
        <div className="honeycomb-viewport" ref={viewport} data-dragging={dragPosition ? 'true' : undefined}
            onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={finishGesture}
            onPointerCancel={finishGesture} onLostPointerCapture={finishGesture}
            onPointerLeave={event => {
                if (gesture.current?.id === event.pointerId && !gesture.current.dragging) gesture.current = null;
            }}
            onClickCapture={event => {
                if (event.detail === 0 || performance.now() >= suppressClick.current) return;
                event.preventDefault();
                event.stopPropagation();
            }}>
            <div className="honeycomb-board"
                style={{transform: `translate3d(${position.x * geometry.pitch}px, ${position.y * geometry.pitch}px, 0)`}}>
                {tiles.map(([key, [name]], slot) => {
                    const tile = positions[slot];
                    const distance = Math.hypot(position.x + tile.x, position.y + tile.y);
                    const scale = Math.max(.7, 1.13 - distance * .31, 44 / geometry.diameter);
                    const Icon = serviceIcon(key);
                    const repeated = slot >= items.length;
                    return <Link key={slot} href={'/public/services/'+key} className="honeycomb-tile"
                        style={{width: geometry.diameter, height: geometry.diameter, left: tile.x * geometry.pitch,
                            top: tile.y * geometry.pitch, transform: `translate(-50%, -50%) scale(${scale})`}}
                        data-service={key} data-centered={slot === active ? 'true' : undefined} data-filler={repeated || undefined}
                        draggable={false} tabIndex={repeated ? -1 : undefined} aria-hidden={repeated || undefined}
                        aria-label={t(name)} title={t(name)}
                        onMouseDown={event => { if (repeated) event.preventDefault(); }}
                        onFocus={event => {
                            if (event.currentTarget.matches(':focus-visible')) setSelected(slot);
                        }}>
                        {/* DEC-068: filler slots repeat a service; they stay blank unless centered so no icon appears twice. */}
                        {(!repeated || slot === active) && <Icon aria-hidden="true" size={34} strokeWidth={1.7}/>}
                    </Link>;
                })}
            </div>
        </div>
        <div className="honeycomb-nav">
            <h2 className="honeycomb-selection" aria-live={dragPosition ? 'off' : 'polite'}>{activeName}</h2>
            <span className="honeycomb-instruction">{t('Geser untuk melihat layanan')}</span>
            <PublicTrackingLink/>
        </div>
    </section>;
}
