import type {ComponentProps} from 'react';
import StDetail from '../StDetail';
import Shell from './Shell';
export default function PublicStDetail(props:ComponentProps<typeof StDetail>){return <Shell trackingHref="/public/st/history"><StDetail {...props} guest/></Shell>;}
