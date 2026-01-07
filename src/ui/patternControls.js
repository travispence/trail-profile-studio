import { el } from "./dom.js";
import { state } from "../state.js";
import { PATTERNS_ALL } from "../patterns/registry.js";
import { scheduleRender } from "../render/render.js";

export function initPatternSelect(){
  const sel = el("patternKey");
  sel.innerHTML = "";
  const entries = Object.entries(PATTERNS_ALL)
    .map(([k,v])=>({k, label:v.label}))
    .sort((a,b)=>a.label.localeCompare(b.label));
  for(const {k,label} of entries){
    const opt = document.createElement("option");
    opt.value = k;
    opt.textContent = label;
    sel.appendChild(opt);
  }
  // default pick
  const defaultKey = entries.find(x=>x.k==="dunes")?.k || entries[0]?.k;
  state.pattern.key = defaultKey;
  sel.value = defaultKey;
  setPatternDefaults(defaultKey);
  renderPatternControls();
}

export function setPatternDefaults(key){
  const P = PATTERNS_ALL[key];
  if(!P) return;
  state.pattern.key = key;
  state.pattern.params = {...P.defaults};
  // angle/mode UI mirrors patterns that support angle
  el("angle").value = P.supportsAngle ? (state.pattern.params.angle ?? 25) : 0;
  el("dirMode").value = P.supportsAngle ? (state.pattern.params.mode ?? "lean") : "lean";
}

export function renderPatternControls(){
  const box = el("patternControls");
  box.innerHTML = "";
  const P = PATTERNS_ALL[state.pattern.key];
  if(!P) return;

  el("angle").disabled = !P.supportsAngle;
  el("dirMode").disabled = !P.supportsAngle;

  // controls schema is [['key','Label',min,max,step], ...]
  for(const c of (P.controls || [])){
    const [key,label,min,max,step] = c;
    // skip built-in w/h because we force them to plot size (still allow display/edit? we keep controls but changes are overridden)
    const isWH = (key==="w" || key==="h");

    const wrap = document.createElement("div");
    wrap.className = "control";

    const top = document.createElement("div");
    top.className = "top";
    const lab = document.createElement("b");
    lab.textContent = label + (isWH ? " (auto)" : "");
    const val = document.createElement("span");
    const cur = state.pattern.params[key];
    val.textContent = String(cur);
    top.appendChild(lab);
    top.appendChild(val);

    const line = document.createElement("div");
    line.className = "inline2";
    const range = document.createElement("input");
    range.type = "range";
    range.min = min;
    range.max = max;
    range.step = step;
    range.value = cur;

    const num = document.createElement("input");
    num.type = "number";
    num.min = min;
    num.max = max;
    num.step = step;
    num.value = cur;

    function parseVal(v){
      return (String(step).includes(".") ? parseFloat(v) : parseInt(v,10));
    }

    function sync(v){
      const nv = parseVal(v);
      state.pattern.params[key] = nv;
      range.value = nv;
      num.value = nv;
      val.textContent = String(nv);
      scheduleRender();
    }

    range.addEventListener("input", e=>sync(e.target.value));
    num.addEventListener("input", e=>sync(e.target.value));

    // keep w/h visible but disabled (forced)
    if(isWH){
      range.disabled = true;
      num.disabled = true;
    }

    line.appendChild(range);
    line.appendChild(num);
    wrap.appendChild(top);
    wrap.appendChild(line);
    box.appendChild(wrap);
  }
}

export function bindRangePair(rangeId, numId){
  const range = el(rangeId);
  const num = el(numId);
  if(!range || !num) return;
  const sync = (src, dst)=>{ dst.value = src.value; };
  range.addEventListener("input", ()=>sync(range, num));
  num.addEventListener("input", ()=>sync(num, range));
}

export function applySizePreset(key){
  const map = {
    "story-9x16": {w:1080, h:1920},
    "story-lower-third": {w:1080, h:640},
    "story-upper-third": {w:1080, h:640},
    "story-half": {w:1080, h:960},
    "story-photo-rem": {w:1080, h:1312},
    "story-safe-lower-third": {w:1080, h:473},
    "story-safe-photo-rem": {w:1080, h:812}
  };
  const preset = map[key];
  if(!preset) return;
  el("w").value = preset.w;
  el("h").value = preset.h;
  scheduleRender();
}

export function updateStyleConditionalUI(){
  const style = el("style").value;
  el("shadedBox").style.display = (style==="shaded") ? "block" : "none";
  const warpMode = el("modWarpMode").value;
  el("modWarpStrength").disabled = (warpMode === "none");
  el("modWarpQuality").disabled = (warpMode !== "follow");
  const transparent = el("pngMode").value === "transparent";
  el("pngBg").disabled = transparent;
  const headerOn = !!el("headerOn").checked;
  const headerTitle = el("headerTitle");
  const headerSubtitle = el("headerSubtitle");
  const headerTitleAdv = el("headerTitleAdv");
  const headerSubtitleAdv = el("headerSubtitleAdv");
  if(headerTitle) headerTitle.disabled = !headerOn;
  if(headerSubtitle) headerSubtitle.disabled = !headerOn;
  if(headerTitleAdv) headerTitleAdv.disabled = !headerOn;
  if(headerSubtitleAdv) headerSubtitleAdv.disabled = !headerOn;
  const verticalScale = el("verticalScale");
  const manualMin = el("verticalMin");
  const manualMax = el("verticalMax");
  if(verticalScale && manualMin && manualMax){
    const manual = verticalScale.value === "manual";
    manualMin.disabled = !manual;
    manualMax.disabled = !manual;
  }
}
