import { el } from "../ui/dom.js";
import { state } from "../state.js";
import { composeSVG } from "./compose.js";
import { buildRenderContext } from "./context.js";
import { startLightAnim, stopLightAnim } from "../ui/anim.js";
import { setStatsSummary } from "../ui/kpis.js";

let renderQueued=false;
export function scheduleRender(){
  if(renderQueued) return;
  renderQueued=true;
  requestAnimationFrame(()=>{ renderQueued=false; render(); });
}

export function render(){
  const host = el("svgHost");
  if(!state.gpx.profile){
    host.innerHTML = `<div class="muted">Upload a GPX file to render.</div>`;
    state.lastSvg = "";
    if(state.dbg.show) el("dbg").textContent = "";
    const note = el("autoNote");
    if(note){
      note.textContent = "";
      note.style.display = "none";
    }
    return;
  }

  const ctx = buildRenderContext();

  const svg = composeSVG({
    geom: ctx.geom,
    paletteKey: ctx.paletteKey,
    defsId: ctx.defsId,
    gridOn: ctx.gridOn,
    grid: ctx.grid,
    profileStyle: ctx.profileStyle,
    styleParams: ctx.styleParams,
    underlay: ctx.underlay,
    transparentBg: ctx.transparentBg,
    modulation: ctx.modulation,
    boundary: ctx.boundary,
    artDirection: ctx.artDirection,
    annotations: ctx.annotations,
    header: ctx.header,
    statsBox: ctx.statsBox,
    svgSize: ctx.svgSize,
    bgColor: ctx.bgColor
  });

  // For preview: keep responsive (no width/height attrs).
  host.innerHTML = svg;
  state.lastSvg = svg;
  state.lastSize = ctx.svgSize;

  if(state.dbg.show) el("dbg").textContent = svg;

  setStatsSummary(ctx.statsBox?.stats || null, ctx.units, ctx.statsBox?.enabled);

  if(ctx.profileStyle==="shaded" && ctx.profileStyleAnim.animLight) startLightAnim();
  else stopLightAnim();

  const note = el("autoNote");
  if(note){
    note.textContent = ctx.busyNote || "";
    note.style.display = ctx.busyNote ? "block" : "none";
  }
}
