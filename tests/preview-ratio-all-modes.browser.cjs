'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:900}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:4173/index.html',{waitUntil:'domcontentloaded'});
    const dock=page.locator('#trozalGlobalRatioDock');
    await dock.waitFor({state:'visible'});
    const ratio=page.locator('#trozalGlobalPreviewRatio');
    const expectedRatios=['16:9','9:16','1:1','4:5','3:4','2:3','1:2','3:2','4:3','5:4','5:3','16:10','18.7:9','9:19','9:19.5','9:20','2:1','21:9','2.35:1','2.39:1','32:9','custom'];
    const ratioOptions=await ratio.locator('option').evaluateAll(options=>options.map(option=>option.value));
    assert.deepEqual(ratioOptions,expectedRatios,'The full legacy ratio preset list and Custom option must remain available.');
    const controllerReady=await page.evaluate(()=>Boolean(window.TROZAL_PREVIEW_RATIO_CONTROLLER&&typeof window.TROZAL_PREVIEW_RATIO_CONTROLLER.register==='function'&&typeof window.TROZAL_PREVIEW_RATIO_CONTROLLER.refresh==='function'));
    const visualOptions=await page.locator('#visualMotionRatio option').evaluateAll(options=>options.map(option=>option.value));
    assert.deepEqual(visualOptions,expectedRatios,'Visual Motion Composer must expose the complete shared ratio choices.');
    const svgAiOptions=await page.locator('#svgAiRatio option').evaluateAll(options=>options.map(option=>option.value));
    assert.deepEqual(svgAiOptions,expectedRatios,'SVG AI prompt canvas must expose the complete shared ratio choices.');
    assert.ok(controllerReady,'Every Browser mode must use the shared Preview Ratio Controller API.');
    await ratio.selectOption('9:16');
    // CSSOM canonicalizes aspect-ratio serialization with optional spaces.
    // Compare normalized values rather than relying on browser-specific formatting.
    try {
      await page.waitForFunction(()=>{
        const value=document.getElementById('stage')?.style.aspectRatio||'';
        return value.replace(/\s+/g,'')==='9/16';
      }, undefined, {timeout:8000});
    } catch (error) {
      const snapshot=await page.evaluate(()=>{
        const stage=document.getElementById('stage');
        const select=document.getElementById('trozalGlobalPreviewRatio');
        const dock=document.getElementById('trozalGlobalRatioDock');
        return {
          selectedRatio:select?.value||null,
          controllerInitialized:Boolean(window.__TROZAL_GLOBAL_RATIO__),
          applyBridge:typeof window.__TROZAL_APPLY_GLOBAL_RATIO__,
          stageExists:Boolean(stage),
          stageAspectRatio:stage?.style.aspectRatio||null,
          stageStyle:stage?.getAttribute('style')||null,
          stageParent:stage?.parentElement?.className||null,
          dockParent:dock?.parentElement?.className||dock?.parentElement?.tagName||null,
          ratioStatus:document.getElementById('trozalGlobalRatioStatus')?.textContent||null
        };
      });
      throw new Error(error.message+' | ratio diagnostic='+JSON.stringify(snapshot)+' | pageErrors='+JSON.stringify(errors));
    }
    const stageRatio=await page.locator('#stage').evaluate(el=>el.style.aspectRatio.replace(/\s+/g,''));
    assert.equal(stageRatio,'9/16','Main preview must adopt portrait ratio.');
    await page.waitForFunction(()=>document.getElementById('visualMotionRatio')?.value==='9:16'&&document.getElementById('svgAiRatio')?.value==='9:16');
    const secondaryPreviews=await page.evaluate(()=>{
      const ids=['itcvPreview','visualMotionPreview'];
      return ids.map(id=>{const el=document.getElementById(id);if(!el)return{id,exists:false};const r=el.getBoundingClientRect();return{id,exists:true,ratio:r.width/Math.max(1,r.height),styleRatio:el.style.aspectRatio.replace(/\s+/g,'')};});
    });
    for(const preview of secondaryPreviews.filter(item=>item.exists)){
      if(preview.ratio>0)assert.ok(Math.abs(preview.ratio-9/16)<.04,preview.id+' must follow the shared portrait ratio; actual='+JSON.stringify(preview));
      else assert.equal(preview.styleRatio,'9/16',preview.id+' must retain the selected portrait ratio while its mode is hidden.');
    }
    await page.locator('#visualMotionRatio').selectOption('9:19');
    await page.waitForFunction(()=>document.getElementById('trozalGlobalPreviewRatio')?.value==='9:19'&&document.getElementById('svgAiRatio')?.value==='9:19');
    await page.evaluate(()=>window.TROZAL_PREVIEW_RATIO_CONTROLLER.set('16:10'));
    await page.waitForFunction(()=>document.getElementById('visualMotionRatio')?.value==='16:10'&&document.getElementById('svgAiRatio')?.value==='16:10');
    await page.locator('#itcvModeBtn').click();
    await page.waitForFunction(()=>{const el=document.getElementById('itcvPreview'),r=el?.getBoundingClientRect();return r&&r.width>0&&r.height>0;});
    await page.waitForSelector('#itcvRatio',{timeout:15000});
    const mode5Options=await page.locator('#itcvRatio option').evaluateAll(options=>options.map(option=>option.value));
    assert.deepEqual(mode5Options,expectedRatios,'Mode 5 must expose the same complete legacy ratio choices as the global controller.');
    await page.locator('#itcvRatio').selectOption('3:4');
    await page.waitForFunction(()=>document.getElementById('trozalGlobalPreviewRatio')?.value==='3:4'&&Math.abs((()=>{const r=document.getElementById('itcvPreview').getBoundingClientRect();return r.width/r.height;})()-3/4)<.04);
    await page.evaluate(()=>window.TROZAL_PREVIEW_RATIO_CONTROLLER.set('2.39:1'));
    await page.waitForFunction(()=>document.getElementById('itcvRatio')?.value==='2.39:1');
    const mode5WideRatio=await page.locator('#itcvPreview').evaluate(el=>{const r=el.getBoundingClientRect();return{ratio:r.width/Math.max(1,r.height),width:r.width,height:r.height,styleWidth:el.style.width,styleHeight:el.style.height};});
    assert.ok(Math.abs(mode5WideRatio.ratio-2.39)<.06,'Mode 5 iframe must physically adopt the global wide ratio; actual='+JSON.stringify(mode5WideRatio));
    await page.locator('#itcvBack').click();
    await page.waitForFunction(()=>document.querySelector('.app')?.style.display!=='none');

    // The ratio dock must stay directly above Live Preview in every editor mode.
    const placement=await dock.evaluate(el=>({
      parent:el.parentElement?.className||'',
      dockBottom:el.getBoundingClientRect().bottom,
      previewTop:document.querySelector('.app > main.main .stagewrap')?.getBoundingClientRect().top||0
    }));
    assert.ok(placement.previewTop>=placement.dockBottom-2,'Global ratio controls must sit above Live Preview.');
    assert.ok(await dock.isVisible(),'Global ratio control must remain visible in the editor.');
    await ratio.selectOption('9:16');
    await page.waitForFunction(()=>document.getElementById('trozalGlobalPreviewRatio')?.value==='9:16');
    await page.waitForSelector('#trozalCanvas3DOpen',{timeout:15000});
    await page.locator('#trozalCanvas3DOpen').click();
    await page.waitForFunction(()=>document.getElementById('trozalCanvas3DOverlay')?.style.display==='block',undefined,{timeout:10000}).catch(async error=>{const d=await page.evaluate(()=>({buttonError:document.getElementById('trozalCanvas3DOpen')?.dataset.openError||null,overlayError:document.getElementById('trozalCanvas3DOverlay')?.dataset.openError||null,api:typeof window.TROZAL_CANVAS_3D,viewport:!!document.getElementById('trozal3DViewport')}));throw new Error(error.message+' | openDiagnostic='+JSON.stringify(d)+' | pageErrors='+JSON.stringify(errors));});
    await page.waitForSelector('#trozal3DViewport',{timeout:10000});
    try {
      await page.waitForFunction(()=>{
        const v=document.getElementById('trozal3DViewport');if(!v)return false;
        const r=v.getBoundingClientRect();return r.width>0&&r.height>0&&Math.abs(r.width/r.height-9/16)<0.03;
      }, undefined, {timeout:8000});
    } catch (error) {
      const snapshot=await page.evaluate(()=>{
        const v=document.getElementById('trozal3DViewport');
        const r=v?.getBoundingClientRect();
        const s=v?getComputedStyle(v):null;
        const stage=document.getElementById('stage');
        return {
          selectedRatio:document.getElementById('trozalGlobalPreviewRatio')?.value||null,
          globalStageAspect:stage?.style.aspectRatio||null,
          viewportExists:Boolean(v),
          viewportRect:r?{x:r.x,y:r.y,width:r.width,height:r.height,ratio:r.width/r.height}:null,
          viewportInlineStyle:v?.getAttribute('style')||null,
          viewportAspectRatio:s?.aspectRatio||null,
          viewportParent:v?.parentElement?.className||null,
          viewportParentRect:v?.parentElement?(()=>{const p=v.parentElement.getBoundingClientRect();return {width:p.width,height:p.height}})():null,
          canvas3DVisible:Boolean(v&&r&&r.width>0&&r.height>0)
        };
      });
      throw new Error(error.message+' | canvas3DRatioDiagnostic='+JSON.stringify(snapshot)+' | pageErrors='+JSON.stringify(errors));
    }
    const portrait=await page.locator('#trozal3DViewport').evaluate(el=>{const r=el.getBoundingClientRect();return r.width/r.height;});
    assert.ok(Math.abs(portrait-9/16)<0.03,'Canvas 3D viewport must honor the selected portrait aspect ratio.');
    await page.locator('#trozal3DPreviewRatio').selectOption('9:20');
    await page.waitForFunction(()=>document.getElementById('trozalGlobalPreviewRatio')?.value==='9:20');
    await page.evaluate(()=>window.TROZAL_PREVIEW_RATIO_CONTROLLER.set('21:9'));
    await page.waitForFunction(()=>document.getElementById('trozal3DPreviewRatio')?.value==='21:9');
    await ratio.selectOption('21:9');
    await page.waitForFunction(()=>{
      const r=document.getElementById('trozal3DViewport')?.getBoundingClientRect();
      return r&&r.width>0&&r.height>0&&Math.abs(r.width/r.height-21/9)<0.04;
    });
    await ratio.selectOption('custom');
    await page.locator('#trozalGlobalRatioWidth').fill('1000');
    await page.locator('#trozalGlobalRatioHeight').fill('1000');
    await page.waitForFunction(()=>{const r=document.getElementById('trozal3DViewport').getBoundingClientRect();return Math.abs(r.width/r.height-1)<0.03;});
    await page.locator('#trozal3DClose').click();
    await page.waitForFunction(()=>document.getElementById('trozalCanvas3DOverlay')?.style.display==='none');
    await page.waitForSelector('#trozalJsMotionBtn',{timeout:15000});
    await page.locator('#trozalJsMotionBtn').click();
    await page.waitForSelector('#trozalJsMotionOverlay',{state:'visible',timeout:10000});
    const mode3Options=await page.locator('#trozalJsPreviewRatio option').evaluateAll(options=>options.map(option=>option.value));
    assert.deepEqual(mode3Options,expectedRatios,'Mode 3 must expose the same complete legacy ratio choices as the global controller.');
    const mode3PromptOptions=await page.locator('#trozalJsPromptRatio option').evaluateAll(options=>options.map(option=>option.value));
    assert.deepEqual(mode3PromptOptions,expectedRatios,'Mode 3 AI prompt ratio control must retain the complete shared preset list.');
    await page.locator('#trozalJsPreviewRatio').selectOption('9:19');
    await page.waitForFunction(()=>{const el=document.getElementById('trozalJsMotionCanvasFrame'),r=el?.getBoundingClientRect();return r&&Math.abs(r.width/r.height-9/19)<.04&&document.getElementById('trozalGlobalPreviewRatio')?.value==='9:19';});
    await page.evaluate(()=>window.TROZAL_PREVIEW_RATIO_CONTROLLER.set('4:5'));
    await page.waitForFunction(()=>document.getElementById('trozalJsPreviewRatio')?.value==='4:5'&&document.getElementById('trozalJsMotionCanvasFrame')?.style.aspectRatio.replace(/\s+/g,'')==='4/5');
    assert.deepEqual(errors,[],'Aspect ratio switching must not introduce browser runtime errors.');
    console.log('PASS: global preview ratios remain visible and apply to main + Canvas 3D modes.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exit(1);});
