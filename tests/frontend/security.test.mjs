import {test} from 'node:test';
import assert from 'node:assert/strict';
import {permitState,date} from '../../resources/js/lib/display.ts';
const today='2026-10-01';
const vehicle={condition:'normal',valid_p2h_on:today,current_request:{status:'approved',inspection_on:'2026-10-01T00:00:00Z'}};
test('Security hanya mengizinkan izin sah untuk tanggal operasional',()=>{
 assert.equal(permitState(vehicle,today).allowed,true);
 assert.equal(permitState({...vehicle,current_request:null},today).allowed,false);
 assert.equal(permitState({...vehicle,current_request:{status:'pending',inspection_on:today}},today).allowed,false);
 assert.equal(permitState(vehicle,'2026-10-02').allowed,false);
});
test('Kondisi bermasalah mengatasi izin terakhir',()=>{
 for(const condition of ['problem','maintenance'])assert.equal(permitState({...vehicle,condition},today).allowed,false);
});
test('Waktu UTC ditampilkan setelah pergantian tanggal WIB',()=>{
 assert.match(date('2026-10-01T17:01:00Z'),/02 Okt 2026/);
});

test('Edit master atau pembatalan P2H membuat izin lama tidak berlaku',()=>{
 for(const valid_p2h_on of [null,'2026-09-30'])assert.equal(permitState({...vehicle,valid_p2h_on},today).allowed,false);
});
