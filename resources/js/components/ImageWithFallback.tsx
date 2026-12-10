import {useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode} from 'react';

type Props = Omit<ComponentProps<'img'>, 'src' | 'alt' | 'onLoad' | 'onError' | 'style'> & {
    src: string;
    /** Optional WebP source; browsers that cannot show it keep using `src`. */
    webp?: string;
    label?: string;
    fallback: ReactNode;
    frameClassName: string;
};

export default function ImageWithFallback({src, label, fallback, frameClassName, ...imageProps}: Props) {
    return <ImageFrame key={src} src={src} label={label} fallback={fallback}
        frameClassName={frameClassName} {...imageProps}/>;
}

function ImageFrame({src, webp, label, fallback, frameClassName, ...imageProps}: Props) {
    const image = useRef<HTMLImageElement>(null);
    const [state, setState] = useState<'pending'|'ready'|'failed'>('pending');

    function fail(element: HTMLImageElement) {
        if (image.current === element) setState('failed');
    }

    async function reveal(element: HTMLImageElement) {
        try {
            await element.decode();
            if (!element.naturalWidth) return fail(element);
            if (image.current === element) setState('ready');
        } catch {
            fail(element);
        }
    }

    useLayoutEffect(() => {
        const element = image.current;
        if (element?.complete) {
            if (element.naturalWidth) void reveal(element);
            else fail(element);
        }
    }, []);

    const img = <img {...imageProps} ref={image} src={src} alt="" aria-hidden="true" decoding="async"
        style={{opacity: state === 'ready' ? 1 : 0}}
        onLoad={event => { void reveal(event.currentTarget); }}
        onError={event => fail(event.currentTarget)}/>;
    return <span className={'image-frame '+frameClassName} data-image-state={state}
        role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
        {state !== 'ready' && <span className="image-frame-fallback" aria-hidden="true">{fallback}</span>}
        {webp ? <picture><source type="image/webp" srcSet={webp}/>{img}</picture> : img}
    </span>;
}
