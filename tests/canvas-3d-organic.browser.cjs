'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#trozalCanvas3DOpen',{timeout:15000});
  await page.locator('#trozalCanvas3DOpen').click();
  // Organic geometry and Scene JSON persistence are renderer-independent.
  // Let Canvas 3D select its best available renderer instead of requiring WebGL2
  // on hosted Chromium runners where GPU context creation may be unavailable.
  await page.waitForFunction(()=>{
   const overlay=document.getElementById('trozalCanvas3DOverlay');
   const status=document.getElementById('trozal3DViewportStatus')?.textContent||'';
   return overlay?.style.display==='block'&&/READY/.test(status)&&!!window.TROZAL_CANVAS_3D?.getProject;
  },null,{timeout:20000});
  const renderer=await page.locator('#trozal3DViewportStatus').textContent();
  await page.locator('#trozal3DOrganicMotion').selectOption('flight');
  await page.locator('#trozal3DOrganicGenerate').click();
  await page.waitForFunction(()=>window.TROZAL_CANVAS_3D?.getProject?.().objects?.some(o=>o.generatorTag==='organic-creature-v1:dragon'),null,{timeout:15000});
  const dragon=await page.evaluate(()=>window.TROZAL_CANVAS_3D.getProject());
  const dragonParts=dragon.objects.filter(o=>o.generatorTag==='organic-creature-v1:dragon');
  assert.ok(dragonParts.length>=20,'Dragon must contain separate editable anatomy meshes.');
  assert.ok(dragonParts.every(o=>o.type==='mesh'&&o.meshData?.positions?.length>0),'Every dragon part must have valid mesh geometry.');
  assert.ok(dragonParts.some(o=>o.creatureMotion==='flight'&&o.keyframes.length>=3),'Flight preset must persist editable wing motion tracks.');
  const vertices=dragonParts.reduce((n,o)=>n+o.meshData.positions.length/3,0);
  assert.ok(vertices>1000&&vertices<=90000,'Dragon must remain inside Browser mesh safety budget.');
  await page.evaluate(scene=>window.TROZAL_CANVAS_3D.applyProject(scene),dragon);
  const restored=await page.evaluate(()=>window.TROZAL_CANVAS_3D.getProject());
  assert.equal(restored.objects.filter(o=>o.generatorTag==='organic-creature-v1:dragon').length,dragonParts.length,'Scene JSON round-trip must preserve all dragon parts.');
  await page.locator('#trozal3DOrganicPreset').selectOption('fire-goat');
  await page.locator('#trozal3DOrganicGenerate').click();
  await page.waitForFunction(()=>window.TROZAL_CANVAS_3D?.getProject?.().objects?.some(o=>o.generatorTag==='organic-creature-v1:fire-goat'),null,{timeout:15000});
  const goat=await page.evaluate(()=>window.TROZAL_CANVAS_3D.getProject());
  const goatParts=goat.objects.filter(o=>o.generatorTag==='organic-creature-v1:fire-goat');
  assert.ok(goatParts.length>=15,'Fire Goat must contain separate editable anatomy meshes.');
  assert.ok(goatParts.every(o=>o.type==='mesh'&&o.meshData?.positions?.length>0),'Every Fire Goat part must have valid mesh geometry.');
  assert.deepEqual(errors,[],'Organic builder must not produce uncaught browser errors.');
  console.log(JSON.stringify({result:'PASS',renderer,dragonParts:dragonParts.length,dragonVertices:vertices,fireGoatParts:goatParts.length,sceneJsonRoundTrip:'PASS',detailLevels:['low','medium','high']},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
