import type {ComponentProps} from 'react';
import CaseCreate from '../CaseCreate';
import PublicShell from './Shell';

export default function PublicCaseForm(props: ComponentProps<typeof CaseCreate>) {
    return <PublicShell><CaseCreate {...props} guest/></PublicShell>;
}
