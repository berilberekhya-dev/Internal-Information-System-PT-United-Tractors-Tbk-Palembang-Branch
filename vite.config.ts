import {defineConfig} from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({plugins:[laravel({input:['resources/css/app.css','resources/js/app.tsx'],refresh:true}),react(),tailwindcss()],build:{rolldownOptions:{output:{codeSplitting:{groups:[{
 // Recovery may load a fresh bootstrap URL; pages must share helpers/context without importing it.
 name:'portal-shared',test:id=>{const path=id.replaceAll('\\','/');return (/\/resources\/js\/(components|lib)\//.test(path)&&!/(QRScanner|ExitProof)\.tsx$/.test(path))||id.includes('vite/preload-helper');},
}]}}}}});
