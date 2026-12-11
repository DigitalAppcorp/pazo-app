import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
const folder=new URL('../supabase/migrations/',import.meta.url)
const info=JSON.parse(readFileSync(new URL('../docs/PAZO_HISTORICAL_MIGRATION_PHASE2_MANIFEST_20261023.json',import.meta.url),'utf8'))
const unpaired=['20261005101300','20261005110000','20261005114500','20261005123000','20261005134000','20261005150000','20261005154500','20261005165500']
const prepared=JSON.parse(readFileSync(new URL('../docs/review/f18/NOT_APPLIED_MIGRATIONS.json',import.meta.url),'utf8'))
const additional=prepared.additionalInstalledVersions??[]
const marketing=JSON.parse(readFileSync(new URL('../docs/evidence/marketing-e2e-20261026/prepared-migrations.json',import.meta.url),'utf8'))
const pendingMarketing=[...new Set([...marketing.records,...(marketing.pendingRecords??[]),...(marketing.installedRecords??[])].map(r=>r.version))]
const intelligence=JSON.parse(readFileSync(new URL('../docs/product-intelligence/PREPARED_MIGRATIONS.json',import.meta.url),'utf8'))
const directedAds2Expansion=['20261103130000'] // New one-time additive allowlist migration; tracked separately from historical baseline.
const pendingReengagement=['20261108130000','20261108131000','20261108132000','20261211120000'] // Reattraction candidates, gates default off; 20261211120000 = alerts roadmap step 1, not installed, GO reserved.
const pendingTestAccounts=['20261109090000'] // PO order 8-nov-2026: test accounts out of the figures; directed install only.
const pendingConfirmation=['20261106090005'] // Auth reminder candidate; not installed in hosted Supabase.
// PO GO 3-nov-2026 (Vigilante, installed OFF): six directed additive migrations, see docs/vigilante/VIGILANTE_RELEASE_RUNBOOK.md.
const directedVigilante=['20261103200000','20261103201000','20261103202000','20261103210000','20261103220000','20261103230000'].concat(['20261206104605']) // FDA fallback candidate: not installed; GO reserved.
const pendingIntelligence=intelligence.records.map(r=>r.version).concat(['20261103120000','20261103110000','20261103100000','20261103100100','20261101222418','20261101222522','20261101222649','20261102120000','20261102130000','20261029120000','20261029121000','20261031032812','20261101120000','20261101120100','20261101130000','20261101140000','20261106120000']) // Separate prepared admin reporting initiative; no hosted installation.
test('25 canonical hosted SQL files match SHA-256 snapshot digests',()=>{
  assert.equal(info.records.length,25)
  assert.equal(info.records.filter(r=>r.kind==='hosted_only_reconstructed').length,20)
  assert.equal(info.records.filter(r=>r.kind==='token_equivalent_replacement').length,5)
  for(const r of info.records){
    assert.match(r.path,/^20[0-9]{12}_[a-z0-9_]+[.]sql$/)
    const p=new URL(r.path,folder)
    assert.ok(existsSync(p),'missing hosted migration: '+r.path)
    if(r.version==='20261010043307'){
      // Hosted SQL included a one-time row-specific trial; executable source is the
      // pre-reviewed structural redaction. Original remote digest is kept in the
      // immutable evidence manifest and must NOT be treated as executable replay.
      const safe=new URL('../supabase/history/f14_applied/20261010043307_f14_media_jwt_claim_compat_single_test.REDACTED.sql',import.meta.url)
      assert.deepEqual(readFileSync(p),readFileSync(safe),'one-time historical DML has reappeared in executable migration')
      assert.notEqual(createHash('sha256').update(readFileSync(p)).digest('hex'),r.sha256,'one-time hosted SQL must not be replayed in active directory')
    }else{
      assert.equal(createHash('sha256').update(readFileSync(p)).digest('hex'),r.sha256,'unexpected SQL edit: '+r.path)
    }
  }
})
test('original five local-only names no longer conflict with hosted versions',()=>{
  assert.equal(info.comparisons.length,5)
  for(const pair of info.comparisons){
    assert.equal(existsSync(new URL(pair.old,folder)),false,'obsolete filename: '+pair.old)
    assert.ok(existsSync(new URL(pair.target,folder)))
    assert.match(pair.originalBlob,/^[a-f0-9]{40}$/)
  }
})
test('eight prehistory SQL sources preserved in non-executable archive only (production push still BLOCKED)',()=>{
  assert.deepEqual(info.unresolved_local_versions,unpaired)
  const all=readdirSync(folder).filter(n=>/^20[0-9]{12}_.+[.]sql$/.test(n))
  const archived=new URL('../supabase/history/pre_migration_untracked/',import.meta.url)
  assert.equal(new Set(all.map(n=>n.slice(0,14))).size,all.length)
  assert.equal(prepared.status,'APPLIED_HOSTED')
  assert.equal(prepared.installedVersion,'20261025073311')
  assert.ok(all.some(n=>n.startsWith(prepared.installedVersion+'_')),'F18 installed migration missing')
  assert.ok(additional.every(v=>all.some(n=>n.startsWith(v+'_'))),'additional hosted migration source missing')
  assert.equal(prepared.productionPushAllowed,false)
  assert.ok(['INSTALLED_OFF','ACTIVATED'].includes(intelligence.status),'issue153 hosted status must be explicit')
  assert.equal(intelligence.productionPushAllowed,false)
  assert.equal(intelligence.newCollectionEnabled,intelligence.status==='ACTIVATED')
  for(const r of intelligence.records){
    assert.equal(r.hostedVersion,'20261029005231')
    assert.equal(createHash('sha256').update(readFileSync(new URL('../'+r.path,import.meta.url),'utf8').replaceAll('\r\n','\n')).digest('hex'),r.sha256NormalizedLF)
  }
  assert.equal(all.filter(n=>n.slice(0,14)!==prepared.installedVersion&&!additional.includes(n.slice(0,14))&&!prepared.versions.includes(n.slice(0,14))&&!pendingMarketing.includes(n.slice(0,14))&&!pendingIntelligence.includes(n.slice(0,14))&&!directedAds2Expansion.includes(n.slice(0,14))&&!directedVigilante.includes(n.slice(0,14))&&!pendingConfirmation.includes(n.slice(0,14))&&!pendingReengagement.includes(n.slice(0,14))&&!pendingTestAccounts.includes(n.slice(0,14))).length,122)
  assert.equal(all.length,123+additional.length+prepared.versions.length+pendingMarketing.length+pendingIntelligence.length+directedAds2Expansion.length+directedVigilante.length+pendingConfirmation.length+pendingReengagement.length+pendingTestAccounts.length)
  for(const version of unpaired){
    assert.ok(!all.some(n=>n.startsWith(version+'_')),'old SQL remains deployable: '+version)
    assert.ok(readdirSync(archived).some(n=>n.startsWith(version+'_')),'missing preserved historical SQL: '+version)
  }
})
