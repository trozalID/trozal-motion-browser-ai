const test=require('node:test'),assert=require('node:assert/strict'),P=require('../canvas-3d-engine-phase9-gpu-skinning.js');
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],M=[1,0,0,0,0,1,0,0,0,0,1,0,2,0,0,1];
test('CPU fallback skins weighted vertices deterministically',()=>{const x={positions:[0,0,0],joints:[0,1,0,0],weights:[.5,.5,0,0],boneMatrices:[I,M]};assert.deepEqual(P.cpuSkin(x),[1,0,0]);});
test('shader contract exposes bounded WebGL2 skinning inputs',()=>{const s=P.shaderContract();assert.equal(s.backend,'webgl2');assert.equal(s.maxBones,128);assert.match(s.vertexShader,/uBones\[128\]/);});
test('parity checker reports tolerance and mismatch',()=>{assert.equal(P.compareParity([1,2],[1,2.00001]).valid,true);assert.equal(P.compareParity([1],[2]).valid,false);});
test('invalid joint indices are rejected',()=>{assert.throws(()=>P.cpuSkin({positions:[0,0,0],joints:[3,0,0,0],weights:[1,0,0,0],boneMatrices:[I]}),/out of range/);});
