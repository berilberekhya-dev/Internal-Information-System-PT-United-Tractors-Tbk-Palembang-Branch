import type {ComponentProps} from 'react';
import StForm from '../StForm';
import Shell from './Shell';
export default function PublicStForm(props:ComponentProps<typeof StForm>){return <Shell trackingHref="/public/st/history"><StForm {...props} guest/></Shell>;}
