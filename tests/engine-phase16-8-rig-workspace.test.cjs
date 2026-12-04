const test=require('node:test');
const assert=require('node:assert/strict');
const core=require('../canvas-3d-engine-phase16-skeletal-rig.js');
global.TROZAL_ENGINE_PHASE16=core;
const editor=require('../canvas-3d-engine-phase16-2-rig-editor.js');
global.TROZAL_ENGINE_PHASE16_2=editor;
const api=require('../canvas-3d-engine-phase16-8-rig-workspace.js');

test('procedural humanoid fixture has a valid rig and weighted triangle geometry',()=>{
 const fixture=api.createHumanoidFixture();
 assert.equal(core.validateRig(fixture.rig).valid,true);
 const stats=api.validateGeometry(fixture.geometry);
 assert.equal(stats.vertexCount,fixture.geometry.positions.length/3);
 assert.equal(stats.triangleCount,stats.vertexCount/3);
 assert.equal(stats.boneCount,undefined);
 assert.equal(fixture.rig.bones.length,11);
});
test('workspace exposes selected bone and updates pose overrides',()=>{
 const fixture=api.createHumanoidFixture(),workspace=api.createWorkspace(fixture.rig,fixture.geometry);
 workspace.selectBone('upperArmL');
 const pose=workspace.updateBoneTransform('upperArmL',{translation:[-.4,.25,0],rotation:[0,0,.258819,.965926]});
 assert.deepEqual(pose.upperArmL.translation,[-.4,.25,0]);
 assert.equal(workspace.stats.selectedBoneId,'upperArmL');
 workspace.dispose();
 assert.throws(()=>workspace.getPoseOverrides(),/disposed/);
});
test('reset restores the original bind transforms and export remains valid',()=>{
 const fixture=api.createHumanoidFixture(),workspace=api.createWorkspace(fixture.rig,fixture.geometry);
 workspace.updateBoneTransform('head',{translation:[0,.8,0]});
 workspace.resetPose();
 const exported=workspace.exportRig();
 assert.deepEqual(exported.bones.find(b=>b.id==='head').translation,[0,.55,0]);
 assert.equal(core.validateRig(exported).valid,true);
});
test('geometry validation rejects missing influences and invalid positions',()=>{
 assert.throws(()=>api.validateGeometry({positions:[0,0,0],influences:[]}),/one influence/i);
 assert.throws(()=>api.validateGeometry({positions:[0,0],influences:[]}),/xyz triples/i);
});
