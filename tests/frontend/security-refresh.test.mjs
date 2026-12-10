import {test} from 'node:test';import assert from 'node:assert/strict';
import {securityFresh} from '../../resources/js/lib/security-refresh.ts';
test('cached Security permits never remain verified after failure, offline, or the freshness deadline',()=>{
 assert.equal(securityFresh(1000,45999,true,false),true);assert.equal(securityFresh(1000,46000,true,false),false);
 assert.equal(securityFresh(1000,1001,false,false),false);assert.equal(securityFresh(1000,1001,true,true),false);
 assert.equal(securityFresh(47000,47001,true,false),true);
});
