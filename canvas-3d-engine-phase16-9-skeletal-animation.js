/* Engine Phase 16.9 — skeletal clip-to-rig runtime, synchronized blending and deterministic timeline controls. */
(function(root,factory){const api=factory(root.TROZAL_ENGINE_PHASE15);if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.TROZAL_ENGINE_PHASE16_9=api;})(typeof globalThis!=='undefined'?globalThis:this,function(animation){
'use strict';
if(!animation||typeof animation.createPlayer!=='function')throw Error('Engine Phase 15 animation core is required');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),clone=v=>JSON.parse(JSON.stringify(v));
const qz=deg=>{const h=deg*Math.PI/360;return[0,0,Math.sin(h),Math.cos(h)];};
function createDemoClips(){
 const times=[0,.3,.6,.9,1.2],swing=[-24,0,24,0,-24],arm=[18,0,-18,0,18],zero=[0,0,0,0,0];
 const track=(target,path,values)=>({target,path,keys:times.map((time,i)=>({time,value:path==='rotation'?qz(values[i]):[0,values[i],0]}))});
 const walk={name:'Walk Cycle',duration:1.2,tracks:[track('upperLegL','rotation',swing),track('upperLegR','rotation',swing.map(v=>-v)),track('upperArmL','rotation',arm),track('upperArmR','rotation',arm.map(v=>-v)),track('forearmL','rotation',zero),track('forearmR','rotation',zero),track('spine','translation',[.52,.538,.52,.538,.52])],events:[{time:.3,name:'left-foot-contact'},{time:.9,name:'right-foot-contact'}]};
 const idle={name:'Idle',duration:2.4,tracks:[{target:'spine',path:'translation',keys:[{time:0,value:[0,.52,0]},{time:1.2,value:[0,.56,0]},{time:2.4,value:[0,.52,0]}]},{target:'upperArmL',path:'rotation',keys:[{time:0,value:qz(2)},{time:1.2,value:qz(0)},{time:2.4,value:qz(2)}]},{target:'upperArmR',path:'rotation',keys:[{time:0,value:qz(-2)},{time:1.2,value:qz(0)},{time:2.4,value:qz(-2)}]}],events:[]};
 return[idle,walk];
}
function createRigAnimator(workspace,clips,options={}){
 if(!workspace||typeof workspace.getState!=='function'||typeof workspace.updateBoneTransform!=='function')throw Error('A live Phase 16.8 rig workspace is required');
 if(!Array.isArray(clips)||!clips.length)throw Error('At least one skeletal clip is required');
 clips.forEach(animation.validateClip);const rig=workspace.getState().rig,bones=new Set(rig.bones.map(b=>b.id));
 for(const clip of clips)for(const t of clip.tracks)if(!bones.has(t.target))throw Error('Animation target bone not found: '+t.target);
 const byName=new Map(clips.map(c=>[c.name,c]));if(byName.size!==clips.length)throw Error('Animation clip names must be unique');
 const base=clone(workspace.getPoseOverrides()),player=animation.createPlayer(clips,options);let blendName=null,blendWeight=0;
 function compose(sample){let source=sample;if(blendName&&blendWeight>0){const other=byName.get(blendName),time=sample.duration?sample.time/sample.duration*other.duration:0;source=animation.blendSamples(sample,animation.sampleClip(other,time,{loop:true}),blendWeight);}const pose=clone(base);for(const item of Object.values(source.values||{})){if(!pose[item.target])throw Error('Rig pose target disappeared: '+item.target);pose[item.target][item.path]=clone(item.value);}for(const [id,value] of Object.entries(pose))workspace.updateBoneTransform(id,{translation:value.translation,rotation:value.rotation,scale:value.scale});return workspace.getPoseOverrides();}
 function result(r){return{...r,pose:compose(r.sample)};}
 return Object.freeze({play(){return result({sample:player.play(),playing:true,time:player.getState().time});},pause(){return result({sample:player.pause(),playing:false,time:player.getState().time});},stop(){return result({sample:player.stop(),playing:false,time:0});},seek(time){return result({sample:player.seek(time),playing:player.getState().playing,time:player.getState().time});},update(delta){return result(player.update(delta));},select(name){return result({sample:player.select(name),playing:false,time:0});},setSpeed(v){return player.setSpeed(v);},setLoop(v){return player.setLoop(v);},setBlend(name,weight){if(name!==null&&!byName.has(name))throw Error('Unknown blend clip '+name);blendName=name;blendWeight=clamp(Number(weight),0,1);if(!Number.isFinite(blendWeight))throw Error('Blend weight must be finite');return{clip:blendName,weight:blendWeight};},getState(){return{...player.getState(),blendClip:blendName,blendWeight};},getClips(){return clips.map(c=>({name:c.name,duration:c.duration,trackCount:c.tracks.length}));}});
}
return Object.freeze({version:'16.9.0',createDemoClips,createRigAnimator});
});
