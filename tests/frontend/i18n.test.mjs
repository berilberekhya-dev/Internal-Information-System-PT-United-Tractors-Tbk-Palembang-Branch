import {test} from 'node:test';
import assert from 'node:assert/strict';
import {t,setLocale,notificationText} from '../../resources/js/lib/i18n.ts';
import {date,label,permitState,caseStage} from '../../resources/js/lib/display.ts';

test('language switch updates system text and keeps unknown/user text literal',()=>{
 setLocale('en');assert.equal(t('Pinjam kendaraan'),'Request a vehicle');assert.equal(label('pending'),'Awaiting approval');
 assert.equal(t('Deskripsi yang saya ketik'),'Deskripsi yang saya ketik');
 assert.equal(t('Selamat datang kembali, :name!',{name:'Fajar'}),'Welcome back, Fajar!');
 setLocale('id');assert.equal(label('pending'),'Menunggu izin');
});
test('notification translation preserves original body, broadcasts and legacy payloads',()=>{
 setLocale('en');assert.equal(notificationText({title:'Laporan baru untuk tim',body:'Printer di gudang',title_key:'Laporan baru untuk tim'},'title'),'New report for the team');
 assert.equal(notificationText({title:'Judul asli',body:'Tulisan asli'},'title'),'Judul asli');
 assert.equal(notificationText({title:'Status',body:'BG 2010 UT',body_key:':vehicle · pengajuan ditahan',parameters:{vehicle:'BG 2010 UT'}},'body'),'BG 2010 UT · request on hold');
 setLocale('id');
});
test('English date formatting still uses the operational WIB date',()=>{
 setLocale('en');assert.match(date('2026-10-01T17:01:00Z'),/02 Oct 2026/);setLocale('id');
});

test('case stage explains responsibility without mislabelling assignment history',()=>{
 setLocale('id');assert.equal(caseStage('assigned'),'Menunggu penunjukan PIC');assert.equal(label('assigned'),'Penugasan');
 setLocale('en');assert.equal(caseStage('assigned'),'Awaiting PIC assignment');assert.equal(label('assigned'),'Assigned');assert.equal(caseStage('awaiting_verification'),'Awaiting reporter verification');setLocale('id');
});

test('Security permit labels follow English and preserve the same permit decision',()=>{
 setLocale('en');
 const vehicle={condition:'normal',valid_p2h_on:null,current_request:null};
 assert.equal(permitState(vehicle,'2026-10-02').label,'No valid permit today');
 assert.equal(permitState({...vehicle,condition:'maintenance'},'2026-10-02').label,'Under maintenance');
 setLocale('id');
});
