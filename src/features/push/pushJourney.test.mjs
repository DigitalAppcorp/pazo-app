import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {journeyDevice,journeyEnvironment,journeyPermission,parseSignupPermission,SIGNUP_PERMISSION_TTL_MS} from './pushJourneyCore.ts'

const migration=readFileSync(new URL('../../../supabase/migrations/20261211120000_pazo_push_journey.sql',import.meta.url),'utf8')

test('every environment maps to a closed category',()=>{
 assert.equal(journeyEnvironment('in-app-browser'),'in_app_browser')
 assert.equal(journeyEnvironment('ios-needs-install'),'ios_needs_install')
 assert.equal(journeyEnvironment('unsupported'),'unsupported')
 assert.equal(journeyEnvironment('denied'),'denied')
 assert.equal(journeyEnvironment('available'),'available')
})

test('device state says where alerts stand once signed in',()=>{
 const base={environment:'available',permission:'default',subscribed:false,turnedOffHere:false}
 assert.equal(journeyDevice(base),'prompt')
 assert.equal(journeyDevice({...base,permission:'granted',subscribed:true}),'subscribed')
 assert.equal(journeyDevice({...base,permission:'granted'}),'granted_not_subscribed')
 assert.equal(journeyDevice({...base,permission:'granted',subscribed:true,turnedOffHere:true}),'turned_off')
 assert.equal(journeyDevice({...base,environment:'in-app-browser',permission:null}),'in_app_browser')
 assert.equal(journeyDevice({...base,environment:'denied',permission:'denied'}),'denied')
})

test('permission answers are closed categories',()=>{
 assert.equal(journeyPermission('granted'),'granted')
 assert.equal(journeyPermission('denied'),'denied')
 assert.equal(journeyPermission('default'),'dismissed')
})

test('a stored signup answer is used only while fresh and well formed',()=>{
 const now=Date.UTC(2026,11,11)
 assert.equal(parseSignupPermission(JSON.stringify({outcome:'granted',at:now-1000}),now),'granted')
 assert.equal(parseSignupPermission(JSON.stringify({outcome:'granted',at:now-SIGNUP_PERMISSION_TTL_MS-1}),now),undefined)
 assert.equal(parseSignupPermission(JSON.stringify({outcome:'granted',at:now+1000}),now),undefined)
 assert.equal(parseSignupPermission(JSON.stringify({outcome:'Mozilla/5.0',at:now}),now),undefined)
 assert.equal(parseSignupPermission('not json',now),undefined)
 assert.equal(parseSignupPermission(null,now),undefined)
})

test('the browser and the database accept the same categories',()=>{
 for(const value of ['in_app_browser','ios_needs_install','unsupported','denied','available','prompt','subscribed',
  'granted_not_subscribed','turned_off','granted','dismissed','shown','tapped','active','failed','started','care','lost_alert','bell','first_pet'])
  assert.ok(migration.includes(`'${value}'`),value)
 assert.match(migration,/enabled boolean NOT NULL DEFAULT false/)
 assert.match(migration,/ON DELETE CASCADE/)
 assert.match(migration,/behavior_suppression/)
})

test('the privacy notice describes this measurement in both languages',()=>{
 const legal=readFileSync(new URL('../legal/legalCopy.ts',import.meta.url),'utf8')
 for(const text of ['Cómo llegan los avisos a tu teléfono','mientras exista tu cuenta','no los enviamos a Meta','Global Privacy Control: si los usas',
  'How alerts reach your phone','kept while your account exists','we do not send it to Meta','if you use them, we do not record these steps'])
  assert.ok(legal.includes(text),text)
})

test('Administration reads only well-formed account totals',async()=>{
 const {parsePushJourneySummary,pushStateLabel}=await import('../admin/adminPushJourney.ts')
 assert.equal(parsePushJourneySummary({enabled:false}),'off')
 const ok={enabled:true,accounts:2,left_social_browser:1,device_now:{subscribed:1},steps:[{step:'offer',context:'care',outcome:'shown',accounts:1}]}
 assert.equal(parsePushJourneySummary(ok).accounts,2)
 assert.throws(()=>parsePushJourneySummary({...ok,accounts:-1}))
 assert.throws(()=>parsePushJourneySummary({...ok,device_now:{subscribed:'many'}}))
 assert.throws(()=>parsePushJourneySummary({...ok,steps:[{step:'offer'}]}))
 assert.throws(()=>parsePushJourneySummary(null))
 assert.equal(pushStateLabel({signup:'in_app_browser',device:'subscribed'},'es'),'activos en el teléfono · se registró en Instagram o Facebook')
 assert.equal(pushStateLabel({signup:null,device:null},'en'),'no data yet')
})
