'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const pageErrors=[];page.on('pageerror',e=>pageErrors.push(e.message));
  await page.goto('http://127.0.0.1:4173/index.html',{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#trozalCanvas3DOpen',{timeout:15000});
  await page.evaluate(()=>window.TROZAL_CANVAS_3D.open({initializeRenderer:false}));
  await page.waitForFunction(()=>document.getElementById('trozalCanvas3DOverlay')?.style.display==='block',null,{timeout:10000});
  await page.evaluate(async()=>{await window.TROZAL_CANVAS_3D.setRenderer('webgl2');});
  await page.waitForSelector('#trozal3DCanvas',{state:'visible',timeout:10000});
  await page.waitForFunction(()=>window.TROZAL_CANVAS_3D?.status?.webgl===true,null,{timeout:15000});
  await page.waitForTimeout(700);
  const result=await page.evaluate(()=>{
   const canvas=document.getElementById('trozal3DCanvas');
   const gl=canvas?.getContext('webgl2');
   if(!gl)return {context:false};
   const w=canvas.width,h=canvas.height,pixels=new Uint8Array(w*h*4);
   gl.finish();gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   let visible=0,unique=new Set(),nonBackground=0;
   for(let i=0;i<pixels.length;i+=4){
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2],a=pixels[i+3];
    if(a>0)visible++;
    const key=(r>>3)+','+(g>>3)+','+(b>>3);
    unique.add(key);
    if(Math.abs(r-6)+Math.abs(g-11)+Math.abs(b-19)>24)nonBackground++;
   }
   return {context:true,version:gl.getParameter(gl.VERSION),shading:gl.getParameter(gl.SHADING_LANGUAGE_VERSION),width:w,height:h,visiblePixels:visible,nonBackgroundPixels:nonBackground,uniqueColorBins:unique.size,glError:gl.getError(),renderer:window.TROZAL_CANVAS_3D.status.renderer||null};
  });
  console.log('WEBGL2_PIXEL_DIAGNOSTIC',JSON.stringify(result));
  assert.equal(result.context,true,'WebGL2 context must be created');
  assert.match(result.version,/WebGL 2/i,'Renderer must use WebGL 2');
  assert.ok(result.width>0&&result.height>0,'Canvas must have non-zero drawing buffer');
  assert.ok(result.nonBackgroundPixels>100,'WebGL2 must draw visible scene content, not a dark/blank frame');
  assert.ok(result.uniqueColorBins>8,'Scene must contain varied shaded pixels');
  assert.equal(result.glError,0,'WebGL2 must finish without GL errors');
  assert.deepEqual(pageErrors,[],'No uncaught browser page errors');
  console.log(JSON.stringify({result:'PASS',...result,pageErrors:pageErrors.length},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
