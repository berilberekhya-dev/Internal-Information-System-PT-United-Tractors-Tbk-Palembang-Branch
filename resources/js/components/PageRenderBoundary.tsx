import {Component,type ReactNode} from 'react';
import {t} from '../lib/i18n';
import {retryPage} from '../lib/retry-page';

export default class PageRenderBoundary extends Component<{children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){
  if(!this.state.failed)return this.props.children;
  return <section className="panel panel-body stack" role="alert">
   <h1>{t('Halaman belum dapat dimuat')}</h1>
   <p>{t('Periksa koneksi, lalu coba lagi. Draft yang sudah tersimpan tetap dapat dilanjutkan dari beranda.')}</p>
   <button type="button" className="button primary" onClick={retryPage}>{t('Coba lagi')}</button>
   <a className="button" href="/beranda">{t('Ke beranda')}</a>
  </section>;
 }
}
