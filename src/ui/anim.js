import { el } from "./dom.js";
import { state } from "../state.js";
import { scheduleRender } from "../render/render.js";

export function startLightAnim(){
  if(state.raf.id) return;
  state.raf.last = performance.now();
  const tick = (t)=>{
    state.raf.id = requestAnimationFrame(tick);
    const dt = t - state.raf.last;
    state.raf.last = t;
    const v = (+el("lightAngle").value||0) + dt*0.015;
    el("lightAngle").value = (v%360).toFixed(0);
    scheduleRender();
  };
  state.raf.id = requestAnimationFrame(tick);
}

export function stopLightAnim(){
  if(!state.raf.id) return;
  cancelAnimationFrame(state.raf.id);
  state.raf.id = null;
}
