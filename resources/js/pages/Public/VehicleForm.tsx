import type {ComponentProps} from 'react';
import VehicleForm from '../VehicleForm';
import PublicShell from './Shell';

export default function PublicVehicleForm(props: ComponentProps<typeof VehicleForm>) {
    return <PublicShell><VehicleForm {...props}/></PublicShell>;
}
