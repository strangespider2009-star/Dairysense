import test from 'node:test';
import assert from 'node:assert/strict';
import {pointerPose,targetAngles,smoothAngle,MAX_YAW,MAX_PITCH} from '../src/lib/portrait-motion.ts';

const rect={left:50,top:20,width:400,height:300};
test('center looks straight ahead',()=>assert.deepEqual(pointerPose(250,170,rect),{x:0,y:0,active:true}));
test('cursor position clamps outside the portrait',()=>assert.deepEqual(pointerPose(900,-50,rect),{x:1,y:1,active:true}));
test('invalid viewport returns neutral pose',()=>assert.deepEqual(pointerPose(0,0,{...rect,width:0}),{x:0,y:0,active:false}));
test('maximum movement is subtle and bounded',()=>assert.deepEqual(targetAngles({x:4,y:-4,active:true},false),{yaw:MAX_YAW,pitch:MAX_PITCH}));
test('pointer leave and reduced motion return to neutral',()=>{
 assert.deepEqual(targetAngles({x:1,y:1,active:false},false),{yaw:0,pitch:0});
 assert.deepEqual(targetAngles({x:1,y:1,active:true},true),{yaw:0,pitch:0});
});
test('damping is monotonic and independent of frame rate',()=>{
 let a=0,b=0;for(let i=0;i<60;i++)a=smoothAngle(a,1,1/60);for(let i=0;i<30;i++)b=smoothAngle(b,1,1/30);
 assert.ok(a>0&&a<1);assert.ok(Math.abs(a-b)<1e-10);
 assert.equal(smoothAngle(.25,1,0),.25);
});
