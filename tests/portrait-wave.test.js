import test from "node:test";
import assert from "node:assert/strict";
import { getPortraitFinPose, buildPortraitFin } from "../src/features/hero/portraitWaveGeometry.js";
test("approved portrait wave follows an open curved path rather than a horizontal row",()=>{
  const poses=Array.from({length:46},(_,i)=>getPortraitFinPose(i));
  assert.ok(Math.min(...poses.map(p=>p.x)) < -1.7 && Math.max(...poses.map(p=>p.x))>1.7);
  assert.ok(poses[0].y>1.5 && poses[23].y< -1.6);
  assert.ok(poses.some(p=>p.z<-.15)&&poses.some(p=>p.z>.5));
});
test("the shared sculptural geometry is finite and wave depth is animated",()=>{
  assert.ok(buildPortraitFin().flat(2).every(Number.isFinite));
  assert.notEqual(getPortraitFinPose(20,46,0).z,getPortraitFinPose(20,46,1).z);
});
