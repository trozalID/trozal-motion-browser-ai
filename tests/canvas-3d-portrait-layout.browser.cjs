'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({headless:true,args:[
    '--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist'
  ]});
  try {
    const page = await browser.newPage({viewport:{width:360,height:800}});
    await page.goto('http://127.0.0.1:4173/index.html',{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#trozalCanvas3DOpen',{timeout:15000});
    const pageErrors=[];page.on('pageerror',e=>pageErrors.push(e.message));
    await page.locator('#trozalCanvas3DOpen').click();
    await page.waitForFunction(()=>document.getElementById('trozalCanvas3DOverlay')?.style.display==='block',undefined,{timeout:10000}).catch(async error=>{const d=await page.evaluate(()=>({buttonError:document.getElementById('trozalCanvas3DOpen')?.dataset.openError||null,overlayError:document.getElementById('trozalCanvas3DOverlay')?.dataset.openError||null,api:typeof window.TROZAL_CANVAS_3D,viewport:!!document.getElementById('trozal3DViewport')}));throw new Error(error.message+' | openDiagnostic='+JSON.stringify(d)+' | pageErrors='+JSON.stringify(pageErrors));});
    await page.waitForSelector('#trozal3DViewport',{timeout:10000});

    async function verify(width,height,minWidth) {
      await page.setViewportSize({width,height});
      await page.waitForTimeout(200);
      const box=await page.locator('#trozal3DViewport').boundingBox();
      assert.ok(box && box.width>=minWidth && box.height>=180 && box.height<=240,
        'Portrait Canvas 3D preview size mismatch at '+width+'px: '+JSON.stringify(box));
      return {viewportWidth:width,previewWidth:Math.round(box.width),previewHeight:Math.round(box.height)};
    }

    const results=[];
    results.push(await verify(360,800,340));
    results.push(await verify(390,844,370));
    console.log(JSON.stringify({result:'PASS',test:'portrait-preview-dimensions-only',results},null,2));
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exit(1);});
