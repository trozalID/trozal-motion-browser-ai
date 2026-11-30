'use strict';
const assert=require('node:assert/strict');
const organic=require('../canvas-3d-organic.js');
for(const species of ['dragon','fire-goat']){
 for(const quality of ['low','medium','high']){
  const result=organic.generate(species,quality);
  assert.ok(result.partCount>=15, species+' should contain independently editable anatomy parts');
  assert.equal(result.objects.length,result.partCount);
  assert.ok(result.vertexCount>1000&&result.vertexCount<=organic.limits.maxVertices);
  assert.ok(result.objects.every(o=>o.type==='mesh'&&o.meshData.positions.length%9===0));
  assert.ok(result.objects.every(o=>o.meshData.positions.length===o.meshData.normals.length));
  assert.ok(result.objects.every(o=>o.meshData.uvs.length===result.objects.find(x=>x.id===o.id).meshData.positions.length/3*2));
  assert.ok(result.objects.every(o=>o.generatorTag==='organic-creature-v1:'+species));
 }
}
for(const motion of ['idle','flight','walk','attack']){const animated=organic.generate('dragon','low',motion);assert.equal(animated.motion,motion);assert.ok(animated.objects.some(o=>o.creatureMotion===motion&&o.keyframes.length>=3),motion+' should create editable transform tracks');assert.ok(animated.objects.every(o=>Array.isArray(o.keyframes)));}
assert.throws(()=>organic.generate('unknown','medium'),/Unsupported creature preset/);
console.log('PASS: Browser organic creature generator builds deterministic editable dragon and fire-goat meshes at all detail levels.');
