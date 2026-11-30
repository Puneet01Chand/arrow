import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {phoneCountry,diallingCode,displayPhone}=require('/tmp/aerovate-firebase-tests/lib/phone-country.js');
test('country hints use valid ISO codes and fall back to India without a location',()=>{
 assert.equal(phoneCountry('us'),'US');assert.equal(diallingCode(phoneCountry('US')),'+1');
 assert.equal(diallingCode(phoneCountry('GB')),'+44');assert.equal(diallingCode(phoneCountry('AE')),'+971');
 for(const hint of [undefined,null,'XX','India','',123])assert.equal(diallingCode(phoneCountry(hint)),'+91');
});

test('display phone separates calling code without changing the national number',()=>{
 assert.equal(displayPhone('+919015013356'),'+91 9015013356');
 assert.equal(displayPhone('+14155552671'),'+1 4155552671');
 assert.equal(displayPhone('+442079460018'),'+44 2079460018');
 assert.equal(displayPhone(undefined),'');
 assert.equal(displayPhone('unavailable'),'unavailable');
});
