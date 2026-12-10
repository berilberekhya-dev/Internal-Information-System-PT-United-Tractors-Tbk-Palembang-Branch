import {defineConfig} from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
const unix = (id: string) => id.replaceAll('\\', '/');
export default defineConfig({plugins:[laravel({input:['resources/css/app.css','resources/js/app.tsx'],refresh:true}),react(),tailwindcss()],build:{rolldownOptions:{output:{codeSplitting:{groups:[{
 // Recovery may load a fresh bootstrap URL; pages must share helpers/context without importing it.
 name:'portal-shared',priority:10,test:id=>(/\/resources\/js\/lib\//.test(unix(id))&&!unix(id).endsWith('/messages.json'))||id.includes('vite/preload-helper'),
},{
 // DEC-069 P3.3: framework code and the translation table change rarely, so they cache apart from app code.
 name:'vendor',priority:30,test:id=>/\/node_modules\/(react|react-dom|scheduler|@inertiajs|axios|qs|es-toolkit)\//.test(unix(id)),
},{
 name:'messages',priority:20,test:id=>unix(id).endsWith('/resources/js/lib/messages.json'),
},{
 // Shared UI stays one chunk so no page imports the bootstrap entry; pages themselves stay per route.
 name:'portal-ui',priority:5,test:id=>/\/resources\/js\/components\//.test(unix(id))&&!/(QRScanner|ExitProof)\.tsx$/.test(id),
}]}}}}});
