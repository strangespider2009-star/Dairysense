// Portrait interaction in radians, independent of renderer or React.
export const MAX_YAW = .16;
export const MAX_PITCH = .10;
export type PointerPose = {x:number;y:number;active:boolean};
export function pointerPose(clientX:number,clientY:number,rect:{left:number;top:number;width:number;height:number}):PointerPose {
 if(rect.width<=0||rect.height<=0||!Number.isFinite(clientX)||!Number.isFinite(clientY))return {x:0,y:0,active:false};
 const clamp=(v:number)=>Math.max(-1,Math.min(1,v));
 return {x:clamp((clientX-rect.left)/rect.width*2-1),y:clamp(1-(clientY-rect.top)/rect.height*2),active:true};
}
export function targetAngles(pointer:PointerPose,reducedMotion:boolean){
 return !pointer.active||reducedMotion?{yaw:0,pitch:0}:{yaw:Math.max(-1,Math.min(1,pointer.x))*MAX_YAW,pitch:-Math.max(-1,Math.min(1,pointer.y))*MAX_PITCH};
}
export function smoothAngle(current:number,target:number,dt:number){
 return current+(target-current)*(1-Math.exp(-6*Math.max(0,Math.min(dt,.1))));
}
