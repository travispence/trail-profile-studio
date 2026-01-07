import { el } from "./dom.js";
import { state } from "../state.js";
import { activeLang, setActiveLang } from "../core/utils.js";
import { applyI18n } from "./i18n.js";
import { scheduleRender } from "../render/render.js";
import { applySizePreset, renderPatternControls, setPatternDefaults, updateStyleConditionalUI } from "./patternControls.js";
import { setKpis, showErr } from "./kpis.js";
import { copySvg, downloadPng, downloadSvg } from "./export.js";
import { PATTERNS_ALL } from "../patterns/registry.js";
import { computeElevationGain, downsample, normalizeProfile, parseGpxPoints } from "../core/geometry.js";

export function bind(){
  el("lang").addEventListener("change", (e)=>{
    setActiveLang(e.target.value);
    state.i18n.lang = activeLang;
    applyI18n();
    scheduleRender();
  });

  el("gpxFile").addEventListener("change", async (e)=>{
    showErr("");
    const f = e.target.files && e.target.files[0];
    if(!f) return;
    state.gpx.filename = f.name;
    try{
      const text = await f.text();
      const ll = parseGpxPoints(text);
      const maxPts = Math.max(400, (+el("maxPts").value|0)*2);
      const ll2 = downsample(ll, maxPts);
      const {profile,totalKm,minEle,maxEle} = normalizeProfile(ll2);
      const gains = computeElevationGain(profile);
      state.gpx.profile = profile;
      state.gpx.stats = {
        totalKm, minEle, maxEle, count: profile.length,
        gainUp: gains.up, gainDown: gains.down
      };
      setKpis(true, state.gpx.stats);
      scheduleRender();
    }catch(err){
      state.gpx.profile = null;
      state.gpx.stats = null;
      setKpis(false);
      showErr(String(err && err.message ? err.message : err));
      scheduleRender();
    }
  });

  ["w","h","pad","grid","smooth","smoothWin","maxPts","statsBox","statsLayout","statsGap","statsPadX","statsPadY","statsLabelSize","statsSecondarySize","statsPrimarySize","statsColGap","statsRowGap","headerOn","headerTitle","headerSubtitle","style","palette","lightAngle","exag","baseBright","animLight",
    "profileOpacity","profileOpacityNum","underlayOn","underlayOpacity","underlayPos","underlayBlend","paletteSync","autoBusy","underlayOpaque",
    "modOpacityMode","modOpacityStrength","modOpacityCurve","modDensityMode","modDensityStrength","modWarpMode","modWarpStrength","modWarpQuality",
    "topoIntensity","topoIntensityNum","topoLineWeight","topoLineWeightNum","topoOrganic","topoOrganicNum","autoMap",
    "boundaryMode","boundaryAmount","boundaryStrength",
    "pngMode","pngScale","pngBg"
  ].forEach(id=>{
    el(id).addEventListener("input", ()=>{ updateStyleConditionalUI(); scheduleRender(); });
    el(id).addEventListener("change", ()=>{ updateStyleConditionalUI(); scheduleRender(); });
  });

  el("patternKey").addEventListener("change", (e)=>{
    setPatternDefaults(e.target.value);
    renderPatternControls();
    scheduleRender();
  });

  el("sizePreset").addEventListener("change", (e)=>{
    applySizePreset(e.target.value);
  });

  const markPresetCustom = ()=>{
    if(el("sizePreset").value) el("sizePreset").value = "";
  };
  el("w").addEventListener("input", markPresetCustom);
  el("h").addEventListener("input", markPresetCustom);

  el("angle").addEventListener("input", ()=>{
    // write-through to pattern params if supported
    const P = PATTERNS_ALL[state.pattern.key];
    if(P && P.supportsAngle){
      state.pattern.params.angle = +el("angle").value;
      scheduleRender();
    }
  });
  el("dirMode").addEventListener("change", ()=>{
    const P = PATTERNS_ALL[state.pattern.key];
    if(P && P.supportsAngle){
      state.pattern.params.mode = el("dirMode").value;
      scheduleRender();
    }
  });

  el("regen").addEventListener("click", ()=>{
    // most patterns use seed; keep that convention
    if(typeof state.pattern.params.seed === "number") state.pattern.params.seed = (state.pattern.params.seed|0) + 1;
    else state.pattern.params.seed = 1;
    renderPatternControls();
    scheduleRender();
  });

  el("resetParams").addEventListener("click", ()=>{
    setPatternDefaults(state.pattern.key);
    renderPatternControls();
    scheduleRender();
  });

  el("resetKeepAngle").addEventListener("click", ()=>{
    const P = PATTERNS_ALL[state.pattern.key];
    const angle = +el("angle").value;
    const mode = el("dirMode").value;
    setPatternDefaults(state.pattern.key);
    if(P && P.supportsAngle){
      state.pattern.params.angle = angle;
      state.pattern.params.mode = mode;
      el("angle").value = angle;
      el("dirMode").value = mode;
    }
    renderPatternControls();
    scheduleRender();
  });

  el("copySvg").addEventListener("click", copySvg);
  el("dlSvg").addEventListener("click", downloadSvg);
  el("dlPng").addEventListener("click", downloadPng);

  el("toggleDbg").addEventListener("click", ()=>{
    state.dbg.show = !state.dbg.show;
    el("dbgWrap").style.display = state.dbg.show ? "block" : "none";
    if(state.dbg.show) el("dbg").textContent = state.lastSvg || "";
  });
}
