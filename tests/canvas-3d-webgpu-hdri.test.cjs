'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '..', 'canvas-3d-studio.js'), 'utf8');
const shaderStart = source.indexOf('const GPU_WGSL=[');
const shaderEnd = source.indexOf("].join('\\n');", shaderStart);
assert.ok(shaderStart >= 0 && shaderEnd > shaderStart, 'WebGPU shader array must be present.');
const shader = source.slice(shaderStart, shaderEnd);
for (const [needle, label] of [
  ['@group(2) @binding(0) var environmentTexture: texture_2d<f32>', 'environment texture binding'],
  ['@group(2) @binding(1) var environmentSampler: sampler', 'environment sampler binding'],
  ['textureSample(environmentTexture,environmentSampler,envUv)', 'equirectangular environment sampling'],
  ['reflect(-v,n)', 'view-space reflection vector'],
  ['diffuseEnv*base*0.22*(1.0-u.material.x)', 'diffuse environment illumination'],
  ['reflectionEnv*base*mix(0.12,0.72,u.material.x)', 'metallic environment reflections'],
  ['u.power.w', 'HDRI intensity uniform']
]) assert.ok(shader.includes(needle), 'Missing '+label+'.');
for (const [needle, label] of [
  ['environmentLayout=device.createBindGroupLayout(', 'environment bind group layout'],
  ['bindGroupLayouts:[bindLayout,textureLayout,environmentLayout,shadowLayout,skinLayout]', 'environment pipeline layout'],
  ['addressModeU:\'repeat\',addressModeV:\'clamp-to-edge\'', 'equirectangular sampler addressing'],
  ['function gpuEnvironmentBindGroup()', 'GPU environment texture cache'],
  ['copyExternalImageToTexture({source:image},{texture:entry.texture}', 'HDRI image upload to GPU'],
  ['pass.setBindGroup(2,gpuEnvironmentBindGroup())', 'environment bind group in render pass'],
  ['d[79]=state.hdriEnabled&&state.hdriDataUrl?clamp(state.hdriIntensity,0,3):0', 'HDRI intensity gated by the HDRI enable toggle in per-object uniform']
]) assert.ok(source.includes(needle), 'Missing '+label+'.');
const ui = [
  ['trozal3DHdriFile', 'existing HDRI image upload control'],
  ['trozal3DHdriIntensity', 'existing HDRI intensity control'],
  ['trozal3DHdriRemove', 'existing HDRI remove control']
];
for (const [needle, label] of ui) assert.ok(source.includes(needle), 'Missing '+label+'.');
console.log('CANVAS 3D WebGPU HDRI environment pipeline guards passed.');
