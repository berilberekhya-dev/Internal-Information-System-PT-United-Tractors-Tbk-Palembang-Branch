import {Link} from '@inertiajs/react';
import {useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent} from 'react';
import {t} from '../../lib/i18n';
import ImageWithFallback from '../../components/ImageWithFallback';
import type {Services} from './Landing';
import {offset, paintCard, wrap} from './service-carousel';
import {serviceArt, serviceArtWebp, serviceIcon} from './service-art';
import {PublicTrackingLink} from './PublicTrackingLink';

const ringOrder = ['it', 'feedback', 'finding', 'vehicle'];
type Drag = {id: number; x: number; y: number; start: number; dragging: boolean};
type Motion = {position: number; target: number; velocity: number; frame: number; paintedAt: number};

export default function ServiceCarousel({services}: {services: Services}) {
    const keys = [...ringOrder.filter(key => key in services), ...Object.keys(services).filter(key => !ringOrder.includes(key))];
    const count = keys.length;
    const slots = 8;
    // Unbounded step: services follow the distance from the selection, so the five visible
    // positions show distinct services in ring order; only hidden rear cards repeat.
    const [turn, setTurn] = useState(0);
    const selected = wrap(turn, slots);
    const cards = useRef<(HTMLAnchorElement|null)[]>([]);
    const deck = useRef<HTMLDivElement>(null);
    const drag = useRef<Drag|null>(null);
    const suppressClick = useRef(0);
    const focusSelection = useRef(false);
    const reduced = useRef(false);
    const motion = useRef<Motion>({position: 0, target: 0, velocity: 0, frame: 0, paintedAt: 0});

    const paint = useCallback(() => {
        const {position} = motion.current;
        cards.current.forEach((card, slot) => {
            if (card) paintCard(card, offset(slot, position, slots));
        });
    }, [slots]);

    const snap = useCallback(() => {
        const state = motion.current;
        cancelAnimationFrame(state.frame);
        state.frame = 0;
        state.paintedAt = 0;
        state.velocity = 0;
        state.position = state.target;
        paint();
    }, [paint]);

    const animate = useCallback(function frame(now: number) {
        const state = motion.current;
        // Integrate substeps so dropped frames and interrupted gestures don't cause positional jumps.
        let remaining = Math.min((now - (state.paintedAt || now - 16)) / 1000, .05);
        state.paintedAt = now;
        while (remaining > 0) {
            const dt = Math.min(remaining, 1 / 120);
            state.velocity += ((state.target - state.position) * 118 - state.velocity * 22) * dt;
            state.position += state.velocity * dt;
            remaining -= dt;
        }
        if (Math.abs(state.target - state.position) < .001 && Math.abs(state.velocity) < .009) {
            snap();
            return;
        }
        paint();
        state.frame = requestAnimationFrame(frame);
    }, [paint, snap]);

    const settle = useCallback(() => {
        const state = motion.current;
        if (reduced.current) snap();
        else if (!state.frame) state.frame = requestAnimationFrame(animate);
    }, [animate, snap]);
    const move = useCallback((amount: number) => {
        if (!amount || slots < 2) return;
        motion.current.target += amount;
        setTurn(motion.current.target);
        settle();
    }, [slots, settle]);

    useEffect(() => {
        const handleArrow = (event: KeyboardEvent) => {
            if (deck.current?.closest('[inert]') || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable], [role="dialog"]')) return;
            event.preventDefault();
            if (event.repeat) return;
            focusSelection.current = deck.current?.contains(document.activeElement) ?? false;
            move(event.key === 'ArrowLeft' ? -1 : 1);
        };
        window.addEventListener('keydown', handleArrow);
        return () => window.removeEventListener('keydown', handleArrow);
    }, [move, slots]);

    useLayoutEffect(() => {
        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        const change = () => {
            reduced.current = preference.matches;
            if (preference.matches) snap();
        };
        change();
        paint();
        preference.addEventListener('change', change);
        return () => {
            preference.removeEventListener('change', change);
            cancelAnimationFrame(motion.current.frame);
            motion.current.frame = 0;
        };
    }, [paint, snap]);

    useLayoutEffect(() => {
        if (focusSelection.current) {
            cards.current[selected]?.focus({preventScroll: true});
            focusSelection.current = false;
        }
    }, [selected]);

    const pointerDown = (event: PointerEvent<HTMLDivElement>) => {
        if (!event.isPrimary || event.button !== 0) return;
        suppressClick.current = 0;
        drag.current = {id: event.pointerId, x: event.clientX, y: event.clientY, start: motion.current.position, dragging: false};
    };

    const pointerMove = (event: PointerEvent<HTMLDivElement>) => {
        const gesture = drag.current;
        if (!gesture || gesture.id !== event.pointerId) return;
        const dx = event.clientX - gesture.x;
        if (!gesture.dragging) {
            const dy = Math.abs(event.clientY - gesture.y);
            if (dy > 12 && dy > Math.abs(dx)) {
                drag.current = null;
                return;
            }
            if (Math.abs(dx) < 9 || dy > Math.abs(dx)) return;
            gesture.dragging = true;
            event.currentTarget.setPointerCapture(event.pointerId);
            const state = motion.current;
            cancelAnimationFrame(state.frame);
            state.frame = 0;
            state.paintedAt = 0;
            state.velocity = 0;
            gesture.start = state.position;
            event.currentTarget.dataset.dragging = 'true';
        }
        if (!reduced.current) {
            const width = deck.current?.clientWidth ?? 640;
            const distance = Math.max(170, width * .31);
            const shift = Math.max(-1.15, Math.min(1.15, dx / distance));
            motion.current.position = gesture.start - shift;
            paint();
        }
    };

    const pointerEnd = (event: PointerEvent<HTMLDivElement>) => {
        if (event.type === 'lostpointercapture' && event.target !== event.currentTarget) return;
        const gesture = drag.current;
        if (!gesture || gesture.id !== event.pointerId) return;
        drag.current = null;
        delete event.currentTarget.dataset.dragging;
        if (!gesture.dragging) return;
        suppressClick.current = performance.now() + 350;
        const dx = event.clientX - gesture.x;
        const cancelled = event.type === 'pointercancel' || event.type === 'lostpointercapture';
        if (!cancelled && Math.abs(dx) >= 42) move(dx < 0 ? 1 : -1);
        else settle();
    };

    if (!count) return null;
    return <section className="public-carousel" aria-label={t('Kartu layanan')}>
        <div className="public-slides" ref={deck}
            onPointerDown={pointerDown} onPointerMove={pointerMove}
            onPointerUp={pointerEnd} onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd}
            onPointerLeave={event => {
                if (drag.current?.id === event.pointerId && !drag.current.dragging) drag.current = null;
            }}
            onClickCapture={event => {
                if (event.detail > 0 && performance.now() < suppressClick.current) {
                    event.preventDefault();
                    event.stopPropagation();
                }
            }}>
            {Array.from({length: slots}, (_, slot) => {
                const distance = offset(slot, turn, slots);
                const key = keys[wrap(turn + distance, count)];
                const [name, , art] = services[key];
                const Icon = serviceIcon(key);
                const active = distance === 0;
                const rear = Math.abs(distance) > 2;
                const position = active ? 'center' : Math.abs(distance) === 1 ? 'front' : rear ? 'rear' : 'side';
                return <Link key={slot} ref={element => { cards.current[slot] = element instanceof HTMLAnchorElement ? element : null; }}
                    href={'/public/services/'+key}
                    className={'public-card'+(active ? ' active-card' : '')}
                    data-art={art} data-service={key} data-slot={slot} data-position={position}
                    aria-hidden={rear || undefined} tabIndex={rear ? -1 : 0}
                    aria-label={active ? t(name) : t('Tampilkan :name', {name: t(name)})}
                    aria-current={active || undefined}
                    draggable={false}
                    onClick={event => {
                        if (!active && !(event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)) {
                            event.preventDefault();
                            if (!rear) move(distance);
                        }
                    }}>
                    <span className="public-card-front">
                        <ImageWithFallback src={serviceArt(art)} webp={serviceArtWebp(art)} frameClassName="public-card-art"
                            fallback={<span className="public-service-glyph"><Icon/></span>} draggable={false}/>
                        <span className="public-card-caption">{t(name)}</span>
                    </span>
                    <span className="public-card-back" aria-hidden="true"/>
                </Link>;
            })}
        </div>
        <div className="public-carousel-nav">
            <div className="public-carousel-controls" role="group" aria-label={t('Pilih layanan')}>
                {keys.map((key, index) => <button key={key} type="button" className="public-carousel-dot"
                    aria-label={t(services[key][0])} title={t(services[key][0])} aria-pressed={wrap(turn, count) === index}
                    onClick={() => {
                        const step = wrap(index - turn, count);
                        move(step > count / 2 ? step - count : step);
                    }}>
                    <span aria-hidden="true"/>
                </button>)}
            </div>
            <PublicTrackingLink/>
        </div>
        <p className="sr-only" aria-live="polite">{t(services[keys[selected % count]][0])}</p>
    </section>;
}
