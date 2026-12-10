import {usePreferences} from './Preferences';
import ImageWithFallback from './ImageWithFallback';

export default function BrandLogo({inverse=false, variant='full', className=''}:{
    inverse?: boolean; variant?: 'full'|'mark'; className?: string;
}) {
    const {resolvedTheme} = usePreferences();
    const mark = variant === 'mark';
    const dark = inverse || resolvedTheme === 'dark';
    const src = mark ? '/branding/ut-icon.png' : dark ? '/branding/ut-white.png' : '/branding/ut-logo.png';

    return <ImageWithFallback src={src}
        frameClassName={'ut-logo-frame'+(mark ? ' ut-mark-frame' : '')+(dark ? ' ut-logo-inverse' : '')}
        className={['ut-logo', mark ? 'ut-mark' : '', className].filter(Boolean).join(' ')}
        label={mark ? 'United Tractors' : 'United Tractors — member of ASTRA'}
        width={mark ? 100 : dark ? 250 : 274} height={mark ? 100 : dark ? 50 : 55}
        fallback={<>
            <span className="ut-fallback-mark">UT</span>
            {!mark && <span className="ut-fallback-wordmark">
                <strong>UNITED TRACTORS</strong>
                <span>member of ASTRA</span>
            </span>}
        </>}/>;
}
