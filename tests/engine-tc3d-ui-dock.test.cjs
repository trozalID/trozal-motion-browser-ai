const fs = require('node:fs');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
const start = html.indexOf('TROZAL MOTION — Independent Engine Phase');
const end = html.indexOf('</script>', start);
assert.ok(start >= 0 && end > start, 'independent Canvas 3D dock installer exists');
const dock = html.slice(start, end);

assert.match(dock, /getElementById\('trozalCanvas3DOverlay'\)/);
assert.match(dock, /getElementById\('trozal3DMain'\)/);
assert.match(dock, /getElementById\('trozal3DViewport'\)/);
assert.match(dock, /viewport\.insertAdjacentElement\('afterend',host\)/, 'dock inserted directly after center preview');
assert.match(dock, /#trozal3DStageDock\{grid-column:3!important;grid-row:2!important/, 'desktop dock is in the center preview column directly below the preview');
assert.match(dock, /#trozal3DWorkspace\{grid-column:3!important;grid-row:3!important/, 'workspace moves below the dock');
assert.match(dock, /#trozal3DStageDock\{grid-column:1!important;grid-row:2!important/, 'mobile dock follows the preview');
assert.match(dock, /#trozal3DMain>#trozal3DLeft\{grid-column:1!important;grid-row:4!important/, 'portrait object list follows preview and dock');
assert.match(dock, /class="ted-panels"/);
assert.match(dock, /document\.createElement\('details'\)/, 'each discovered panel has its own disclosure');
assert.match(dock, /item\.appendChild\(panel\);\s*list\.appendChild\(item\)/, 'panels are independently wrapped');
assert.doesNotMatch(dock, /data-ted-group|ted-groups|ted-group-body/, 'no grouped Engine/TC3D accordions');
assert.doesNotMatch(dock, /details\.ted-stage\[open\]|other\.open=false/, 'opening one panel does not close another');
assert.match(dock, /phase16|engine.?phase/i, 'Engine Phase headings are recognized');
assert.match(dock, /tc3d|stage.\?2/i, 'TC3D Stage headings are recognized');
assert.match(dock, /observe\(left,\{childList:true,subtree:true\}\)/);
assert.match(dock, /observe\(right,\{childList:true,subtree:true\}\)/);
assert.match(dock, /observe\(host,\{childList:true,subtree:true\}\)/, 'dock observes directly mounted module panels');
assert.match(dock, /boot\(\);/, 'dock exists before deferred feature modules run');
assert.match(dock, /new MutationObserver/);
for (const slot of ['engine-16-25', 'engine-16-26', 'tc3d-stage-31', 'tc3d-stage-32']) {
 assert.ok(dock.includes('data-ted-placeholder="' + slot + '"'), slot + ' individual placeholder exists');
}
const expected = [
 'canvas-3d-engine-phase16-15-animation-controller.js',
 'canvas-3d-engine-phase16-16-physics-completion.js',
 'canvas-3d-engine-phase16-17-advanced-character-motion.js',
 'canvas-3d-engine-phase16-18-ai-motion-reconstruction.js',
 'canvas-3d-engine-phase16-19-multi-character-interaction.js',
 'canvas-3d-engine-phase16-20-cinematic-animation.js',
 'canvas-3d-engine-phase16-21-complex-motion-graph.js',
 'canvas-3d-engine-phase16-22-live-runtime.js',
 'canvas-3d-engine-phase16-23-adaptive-motion.js',
 'canvas-3d-engine-phase16-24-full-body-constraints.js',
  'canvas-3d-engine-phase16-25-multi-character-choreography.js',
  'canvas-3d-engine-phase16-26-quality-bake.js',
 'tc3d-stage21-renderer-interchange.js',
 'tc3d-stage22-universal-import.js',
 'tc3d-stage23-animation-validation-recovery.js',
 'tc3d-stage24-cinematic-scene-interchange.js',
 'tc3d-stage25-universal-animation-package.js',
 'tc3d-stage26-cinematic-sequence-interchange.js',
 'tc3d-stage27-complex-motion-graph.js',
 'tc3d-stage28-motion-graph-runtime.js',
 'tc3d-stage29-animation-portability.js',
 'tc3d-stage30-multi-character-choreography.js',
  'tc3d-stage31-multi-character-runtime-interchange.js',
  'tc3d-stage32-universal-interchange.js'
];
for (const asset of expected) {
 assert.ok(html.includes(asset), 'index loads ' + asset);
 const source = fs.readFileSync(asset, 'utf8');
 assert.match(source, /mountPanel|trozal3DStageDock/, asset + ' provides a Canvas 3D panel mount');
}
assert.match(dock, /mountRegisteredPanels\(\)/, 'lazy Canvas 3D startup remounts feature panels after the dock appears');
for (const globalName of ['TROZAL_ENGINE_PHASE16_25', 'TROZAL_ENGINE_PHASE16_26', 'TROZAL_TC3D_STAGE31', 'TROZAL_TC3D_STAGE32']) {
  assert.ok(dock.includes('window.' + globalName), globalName + ' is mounted through the explicit feature registry');
}
assert.match(dock, /host\\.dataset\\.featureMountStatus=JSON\\.stringify\\(mountStatus\\)/, 'dock records actual feature mount results');
console.log('Independent Engine/TC3D panels below preview: PASS');
