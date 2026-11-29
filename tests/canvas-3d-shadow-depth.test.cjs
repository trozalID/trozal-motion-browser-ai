const fs = require('node:fs');
const source = fs.readFileSync('canvas-3d-studio.js', 'utf8');
const checks = [
  ['function contactShadowVertices(m)', 'shared directional contact shadow geometry'],
  ['Math.min(height*.28,1.25)', 'height-based light-direction offset'],
  ['Math.exp(-height*.34)', 'height-aware shadow fade'],
  ['const shadowVerts=contactShadowVertices(m);verts.push(...shadowVerts);', 'WebGPU uses shared shadow geometry'],
  ['const shadowVerts=contactShadowVertices(m);verts.push(...shadowVerts);', 'WebGL uses shared shadow geometry'],
  ['state.contactShadows.softness', 'existing softness control retained'],
  ['state.contactShadows.intensity', 'existing intensity control retained']
];
for (const [needle, label] of checks) assert.ok(source.includes(needle), 'Missing ' + label);
assert.ok((source.match(/contactShadowVertices\(m\)/g)||[]).length >= 3, 'Shadow geometry must be shared by WebGPU and WebGL paths.');
console.log('CANVAS 3D Stage 7C directional shadow guards passed.');
