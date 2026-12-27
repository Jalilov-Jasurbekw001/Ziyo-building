import test from 'node:test';
import assert from 'node:assert/strict';
import {getSeason} from '../src/season.js';

test('New Year mode starts on December 15 in Tashkent and uses the next year',()=>{
 assert.equal(getSeason({},new Date('2026-12-14T18:59:59Z')).active,false);
 const season=getSeason({},new Date('2026-12-14T19:00:00Z'));
 assert.equal(season.active,true);assert.equal(season.year,2027);
});
test('New Year mode remains through January 15 and turns off at midnight',()=>{
 const season=getSeason({},new Date('2027-01-15T18:59:59Z'));
 assert.equal(season.active,true);assert.equal(season.year,2027);
 assert.equal(getSeason({},new Date('2027-01-15T19:00:00Z')).active,false);
});
test('Administrator overrides and custom greeting work outside the date range',()=>{
 const now=new Date('2027-07-01T12:00:00Z');
 assert.equal(getSeason({holidayMode:'on',holidayGreeting:'Bayram muborak!'},now).greeting,'Bayram muborak!');
 assert.equal(getSeason({holidayMode:'on'},now).active,true);
 assert.equal(getSeason({holidayMode:'off'},new Date('2026-12-27T12:00:00Z')).active,false);
});
