import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync,existsSync} from 'node:fs'
const root=new URL('../',import.meta.url)
const archive=JSON.parse(readFileSync(new URL('docs/PAZO_F17_PREHISTORY_ARCHIVE_MANIFEST_20261023.json',root),'utf8'))
const hosted=JSON.parse(readFileSync(new URL('docs/PAZO_F17_MIGRATION_HISTORY_CONTENT_INTEGRITY_20261023.json',root),'utf8'))
const active=new URL('supabase/migrations/',root)
const prepared=JSON.parse(readFileSync(new URL('docs/review/f18/NOT_APPLIED_MIGRATIONS.json',root),'utf8'))
const additional=prepared.additionalInstalledVersions??[]
const marketing=JSON.parse(readFileSync(new URL('../docs/evidence/marketing-e2e-20261026/prepared-migrations.json',import.meta.url),'utf8'))
const pendingMarketing=[...new Set([...marketing.records,...(marketing.pendingRecords??[]),...(marketing.installedRecords??[])].map(r=>r.version))]
const intelligence=JSON.parse(readFileSync(new URL('docs/product-intelligence/PREPARED_MIGRATIONS.json',root),'utf8'))
const directedAds2Expansion=['20261103130000'] // Reviewed new Ads2 allowlist migration, not a historical hosted source.
const pendingReengagement=['20261108130000','20261108131000','20261108132000','20261211120000'] // Reattraction candidates, gates default off; 20261211120000 = alerts roadmap step 1, not installed, GO reserved.
const pendingTestAccounts=['20261109090000'] // PO order 8-nov-2026: test accounts out of the figures; directed install only.
const pendingConfirmation=['20261106090005'] // Auth reminder candidate; not installed in hosted Supabase.
// PO GO 3-nov-2026 (Vigilante, installed OFF): six directed additive migrations, see docs/vigilante/VIGILANTE_RELEASE_RUNBOOK.md.
const directedVigilante=['20261103200000','20261103201000','20261103202000','20261103210000','20261103220000','20261103230000'].concat(['20261206104605']) // FDA fallback candidate: not installed; GO reserved.
const pendingIntelligence=intelligence.records.map(r=>r.version).concat(['20261103120000','20261103110000','20261103100000','20261103100100','20261101222418','20261101222522','20261101222649','20261102120000','20261102130000','20261029120000','20261029121000','20261031032812','20261101120000','20261101120100','20261101130000','20261101140000','20261106120000']) // Separate prepared admin reporting initiative; no hosted installation.
function sha(buffer) {
 const prefix=Buffer.concat([Buffer.from('blob '+buffer.length),Buffer.from([0])])
 return createHash('sha1').update(prefix).update(buffer).digest('hex')
}
test('legacy prehistory originals preserved byte-for-byte outside executable directory',()=>{
 assert.equal(archive.records.length,8)
 assert.equal(new Set(archive.records.map(r=>r.version)).size,8)
 for(const r of archive.records){
  assert.ok(r.original_path.startsWith('supabase/migrations/'))
  assert.equal(r.archived_path,r.original_path.replace('supabase/migrations/','supabase/history/pre_migration_untracked/'))
  assert.equal(existsSync(new URL(r.original_path,root)),false,'unrecorded local-only SQL remains executable: '+r.original_path)
  assert.equal(sha(readFileSync(new URL(r.archived_path,root))),r.original_git_blob_sha,'historical SQL mutated: '+r.archived_path)
 }
})
test('historical migration versions equal hosted snapshot; F18 individually installed; db push still forbidden',()=>{
 const names=readdirSync(active).filter(n=>/^20[0-9]{12}_[^/]+[.]sql$/.test(n))
 const actual=names.map(x=>x.slice(0,14)).sort()
 const expected=hosted.hosted_entries.map(x=>x.version).sort()
 assert.equal(prepared.productionPushAllowed,false)
 assert.equal(prepared.status,'APPLIED_HOSTED')
 assert.equal(prepared.installedVersion,'20261025073311')
 assert.equal(intelligence.productionPushAllowed,false)
 assert.ok(['INSTALLED_OFF','ACTIVATED'].includes(intelligence.status))
 assert.equal(intelligence.records[0].hostedVersion,'20261029005231')
 assert.equal(intelligence.newCollectionEnabled,intelligence.status==='ACTIVATED')
 assert.deepEqual(actual.filter(v=>v!==prepared.installedVersion&&!additional.includes(v)&&!prepared.versions.includes(v)&&!pendingMarketing.includes(v)&&!pendingIntelligence.includes(v)&&!directedAds2Expansion.includes(v)&&!directedVigilante.includes(v)&&!pendingConfirmation.includes(v)&&!pendingReengagement.includes(v)&&!pendingTestAccounts.includes(v)),expected,'historical hosted version inventory changed')
 assert.deepEqual(actual,expected.concat([prepared.installedVersion],additional,prepared.versions,pendingMarketing,pendingIntelligence,directedAds2Expansion,directedVigilante,pendingConfirmation,pendingReengagement,pendingTestAccounts).sort(),'unexpected new executable SQL source')
 assert.equal(new Set(actual).size,123+additional.length+prepared.versions.length+pendingMarketing.length+pendingIntelligence.length+directedAds2Expansion.length+directedVigilante.length+pendingConfirmation.length+pendingReengagement.length+pendingTestAccounts.length)
 assert.ok(hosted.hosted_entries.every(r=>existsSync(new URL(r.path,root))))
})
test('archive is deliberately non-deployable and remains fenced',()=>{
 const README=readFileSync(new URL('supabase/history/pre_migration_untracked/README.md',root),'utf8')
 assert.match(README,/NO_GO_DB_PUSH/)
 assert.match(README,/DO_NOT_EXECUTE_ARCHIVED_SQL/)
 assert.match(README,/SOURCE_BASELINE_PRE_20261005_UNAVAILABLE/)
})

test('reviewed marketing source bytes match their explicitly recorded targeted API installations',()=>{
 assert.equal(marketing.status,'HOSTED_TARGETED_MAPPED')
 assert.equal(marketing.productionPushAllowed,false)
 assert.deepEqual(marketing.records.map(r=>r.version),['20261024020632','20261024034549','20261026233828','20261026234503','20261027000301'])
 for(const r of marketing.records){
  assert.match(r.path,new RegExp('^supabase/migrations/'+r.version+'_pazo_marketing_[a-z_]+[.]sql$'))
  assert.equal(createHash('sha256').update(readFileSync(new URL(r.path,root))).digest('hex'),r.sha256)
  assert.match(r.hostedVersion,/^\d{14}$/)
  assert.ok(['','\r\n'].includes(r.transportSuffix))
  assert.equal(createHash('md5').update(Buffer.concat([readFileSync(new URL(r.path,root)),Buffer.from(r.transportSuffix)])).digest('hex'),r.hostedStatementMd5)
 }
})

test('first-utility targeted installation is byte-exact and additively mapped without enabling bulk push',()=>{
 assert.ok(!marketing.pendingRecords.some(r=>r.version==='20261028075145'),'installed utility cannot remain pending')
 for(const row of marketing.pendingRecords){
  assert.equal(row.status,'PREPARED_NOT_APPLIED');assert.equal(row.productionPushAllowed,false)
  assert.equal(createHash('sha256').update(readFileSync(new URL(row.path,root),'utf8').replace(/\r\n/g,'\n')).digest('hex'),row.sha256)
 }
 assert.deepEqual(marketing.installedRecords.map(r=>r.version),['20261028075145','20261028210000'])
 for(const r of marketing.installedRecords){
  assert.equal(r.status,'HOSTED_TARGETED_APPLIED');assert.equal(r.productionPushAllowed,false)
  if(r.version==='20261028075145'){
   assert.equal(r.utilityEnabledAtInstallation,false)
   assert.match(r.authorization,/issues\/147#issuecomment-6477690521$/)
  }else{
   assert.equal(r.behaviorEnabledAtInstallation,false)
   assert.match(r.authorization,/issues\/150$/)
  }
  assert.match(r.hostedVersion,/^\d{14}$/)
  const source=readFileSync(new URL(r.path,root))
  assert.equal(createHash('sha256').update(source).digest('hex'),r.sha256)
  assert.equal(createHash('md5').update(Buffer.concat([source,Buffer.from(r.transportSuffix)])).digest('hex'),r.hostedStatementMd5)
 }
 assert.equal(marketing.historicalPreparedRecords.find(r=>r.version==='20261028075145').status,'PREPARED_NOT_APPLIED')
})


test('GitHub workflows never automatically push or repair hosted migration history',()=>{
 const dir=new URL('.github/workflows/',root)
 const names=readdirSync(dir).filter(n=>/\.ya?ml$/.test(n))
 assert.ok(names.length>=10,'workflow coverage unexpectedly shrank')
 for(const name of names){
  const workflow=readFileSync(new URL(name,dir),'utf8')
  // Scope: direct Supabase CLI commands in GitHub Actions. Indirect deployments,
  // local operators and external host Git integrations need separate controls.
  assert.doesNotMatch(workflow,/\bsupabase\s+db\s+(?:push|reset)\b/i,'unsafe automatic database command in '+name)
  assert.doesNotMatch(workflow,/\bsupabase\s+migration\s+(?:repair|up)\b/i,'unsafe automatic migration command in '+name)
 }
})
