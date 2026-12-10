import type {ComponentProps} from 'react';
import StList from '../StList';
import Shell from './Shell';
export default function PublicStList(props:ComponentProps<typeof StList>){return <Shell trackingHref="/public/st/history"><StList {...props} guest/></Shell>;}
