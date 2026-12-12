import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildF18Manifest} from '../../../scripts/f18-release-manifest.mjs'
test('F18 deployment review manifest matches the complete current Edge source closure and SQL bytes',()=>{
 const manifest=JSON.parse(readFileSync('docs/review/f18/SOURCE_MANIFEST.json','utf8'))
 assert.deepEqual(manifest,buildF18Manifest())
 assert.equal(manifest.entries.length,3)
 assert.equal(manifest.lineEndings,'git-lf')
 const pending=JSON.parse(readFileSync('docs/review/f18/NOT_APPLIED_MIGRATIONS.json','utf8'))
 assert.deepEqual(pending.versions,[])
 assert.equal(pending.installedVersion,manifest.sql.path.split('/').at(-1).slice(0,14))
 assert.equal(pending.status,'APPLIED_HOSTED')
 assert.equal(pending.productionPushAllowed,false)
 assert.ok(manifest.entries.every(entry=>entry.files.length>1))
})
// PO decision 12-dic-2026: Git deploys are back, but only main, and only when app files change.
// Work branches (F18 included) still cannot deploy through Git integration.
test('only main can deploy through Git integration, and only app changes spend a deployment',()=>{
 const config=JSON.parse(readFileSync('vercel.json','utf8'))
 assert.deepEqual(config.git.deploymentEnabled,{main:true})
 assert.equal(config.ignoreCommand,'sh scripts/vercel-ignore-build.sh')
 const script=readFileSync('scripts/vercel-ignore-build.sh','utf8')
 assert.match(script,/if \[ "\$VERCEL_GIT_COMMIT_REF" != "main" \]; then[\s\S]*?exit 0/)
 assert.match(script,/git diff --quiet "\$base" HEAD -- \\\n  src public api index\.html maintenance-admin\.html/)
})
