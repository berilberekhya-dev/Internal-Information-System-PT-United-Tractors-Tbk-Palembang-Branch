import {test} from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {uuid} from '../../resources/js/lib/uuid.ts';

test('HTTP fallback produces valid, distinct v4 UUIDs without randomUUID',()=>{
 const httpCrypto={getRandomValues:webcrypto.getRandomValues.bind(webcrypto)};
 const values=Array.from({length:100},()=>uuid(httpCrypto));
 for(const value of values)assert.match(value,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
 assert.equal(new Set(values).size,100);
 assert.equal(uuid({randomUUID:()=> 'native-value',getRandomValues:()=>{throw Error('Should use native UUID');}}),'native-value');
});
