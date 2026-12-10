export function wrap(value: number, length: number) {
    return ((value % length) + length) % length;
}

export function offset(slot: number, position: number, slots: number) {
    return wrap(slot - position + slots / 2, slots) - slots / 2;
}

// X and Y are in card widths. The last pose is shared as the ring wraps behind the stage.
const octagon = [
    [0, 0, 1, 0],
    [1.11, -.04, .82, 29],
    [1.59, -.19, .65, 63],
    [.87, -.40, .50, 138],
    [0, -.49, .47, 180],
] as const;

export function paintCard(card: HTMLElement, distance: number) {
    const depth = Math.min(Math.abs(distance), octagon.length - 1);
    const index = Math.floor(depth);
    const ratio = depth - index;
    const from = octagon[index];
    const to = octagon[Math.min(index + 1, octagon.length - 1)];
    const [x, y, scale, yaw] = from.map((value, i) => value + (to[i] - value) * ratio);
    const side = Math.sign(distance);

    card.style.setProperty('--x', (x * side).toFixed(4));
    card.style.setProperty('--y', y.toFixed(4));
    card.style.setProperty('--scale', scale.toFixed(4));
    card.style.setProperty('--yaw', (yaw * side).toFixed(2) + 'deg');
    // Select the face explicitly so the reverse never paints above a forward caption in WebKit.
    card.dataset.face = yaw > 90 ? 'back' : 'front';
    card.style.zIndex = String(Math.round((4 - depth) * 100));
}
