import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const draftPath = path.resolve(process.cwd(), 'DRAFT_firestore.rules');

function readRules(): string {
  const target = fs.existsSync(rulesPath) ? rulesPath : draftPath;
  return fs.readFileSync(target, 'utf8');
}

test('Firestore rules enforce rules_version 2 and global default-deny catch-all', () => {
  const src = readRules();
  assert.match(src, /rules_version\s*=\s*'2';/);
  assert.match(src, /match\s+\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;\s*\}/);
});

test('Firestore rules enforce email_verified == true on bootstrapped admin to prevent email spoofing', () => {
  const src = readRules();
  assert.match(src, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(src, /request\.auth\.token\.email\s*==\s*'rahatiqbal420@gmail\.com'/);
});

test('Firestore rules protect PII collections (/enquiries and /users) against public reads and shadow fields', () => {
  const src = readRules();
  assert.match(src, /match\s+\/enquiries\/\{enquiryId\}[\s\S]*allow\s+get:\s*if\s+isValidId\(enquiryId\)\s*&&\s*hasStaffAccess\(\)/);
  assert.match(src, /incoming\(\)\.status\s*==\s*'new'/);
  assert.match(src, /match\s+\/users\/\{userId\}[\s\S]*allow\s+get:\s*if\s+isValidId\(userId\)\s*&&\s*\(isOwner\(userId\)\s*\|\|\s*isAdmin\(\)\)/);
});

test('Firestore rules enforce Master Gate parent existence on brand metrics subcollection', () => {
  const src = readRules();
  assert.match(src, /match\s+\/metrics\/\{metricId\}[\s\S]*exists\(\/databases\/\$\(database\)\/documents\/brands\/\$\(brandId\)\)/);
});

test('Firestore rules enforce append-only immutability on activity_logs and content_revisions', () => {
  const src = readRules();
  assert.match(src, /match\s+\/activity_logs\/\{logId\}[\s\S]*allow\s+update,\s*delete:\s*if\s+false;/);
  assert.match(src, /match\s+\/content_revisions\/\{revisionId\}[\s\S]*allow\s+update,\s*delete:\s*if\s+false;/);
});

test('Firestore rules cover every collection declared in firebase-blueprint.json', () => {
  const blueprint = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8'));
  const src = readRules();
  const collectionNames = Object.keys(blueprint.firestore).map((p: string) => {
    const parts = p.split('/').filter(Boolean);
    return parts[parts.length - 2];
  });
  for (const name of collectionNames) {
    assert.ok(
      src.includes(`match /${name}/`),
      `Missing match block in rules for blueprint collection: ${name}`
    );
  }
});

test('Firestore rules stay synchronized with ProfileDoc optional stats field', () => {
  const blueprint = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8'));
  const src = readRules();
  assert.ok('stats' in blueprint.entities.ProfileDoc.properties, 'ProfileDoc blueprint must declare stats');
  assert.match(src, /isOptionalBoundedList\(data,\s*'stats',\s*12\)/);
  assert.match(src, /'skills',\s*'stats',\s*'leadership'/);
});

test('Firestore rules enforce Master Gate and immutability on permanent media chunks subcollection', () => {
  const src = readRules();
  assert.match(src, /function\s+isValidMediaChunk\(data,\s*assetId\)/);
  assert.match(src, /match\s+\/chunks\/\{chunkId\}[\s\S]*exists\(\/databases\/\$\(database\)\/documents\/media_assets\/\$\(assetId\)\)/);
  assert.match(src, /match\s+\/chunks\/\{chunkId\}[\s\S]*allow\s+update:\s*if\s+false;/);
});

test('Firestore rules stay synchronized with BrandEntity optional pageLayout enum', () => {
  const blueprint = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8'));
  const src = readRules();
  assert.ok('pageLayout' in blueprint.entities.BrandEntity.properties, 'BrandEntity blueprint must declare pageLayout');
  assert.deepEqual(blueprint.entities.BrandEntity.properties.pageLayout.enum, [
    'relay-lightstream',
    'editorial-monolith',
    'minimal-dossier',
  ]);
  assert.match(
    src,
    /\(!\('pageLayout' in data\) \|\| data\.pageLayout in \['relay-lightstream', 'editorial-monolith', 'minimal-dossier'\]\)/
  );
  assert.match(src, /'sortOrder',\s*'pageLayout',\s*'theme'/);
});

test('Firestore rules stay synchronized with ProfileDoc optional cvUrl and cvFilename fields', () => {
  const blueprint = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8'));
  const src = readRules();
  assert.ok('cvUrl' in blueprint.entities.ProfileDoc.properties, 'ProfileDoc blueprint must declare cvUrl');
  assert.ok('cvFilename' in blueprint.entities.ProfileDoc.properties, 'ProfileDoc blueprint must declare cvFilename');
  assert.match(src, /isOptionalString\(data,\s*'cvUrl',\s*1200\)/);
  assert.match(src, /isOptionalString\(data,\s*'cvFilename',\s*200\)/);
  assert.match(src, /'heroImageUrl',\s*'cvUrl',\s*'cvFilename'/);
});
