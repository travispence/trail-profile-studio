import { el } from "./dom.js";
import { state } from "../state.js";
import { activeLang, setActiveLang } from "../core/utils.js";
import { applyI18n } from "./i18n.js";
import { scheduleRender } from "../render/render.js";
import { applySizePreset, renderPatternControls, setPatternDefaults, updateStyleConditionalUI } from "./patternControls.js";
import { setKpis, setStatsSummary, showErr } from "./kpis.js";
import { copySvg, downloadPng, downloadSvg } from "./export.js";
import { PATTERNS_ALL } from "../patterns/registry.js";
import { computeElevationGain, downsample, normalizeProfile, parseGpxPoints } from "../core/geometry.js";
import { PALETTES } from "../core/palettes.js";

const PRESETS = {
  minimal: {
    label: "Minimal",
    settings: {
      smoothing: "low",
      interpolation: "linear",
      exaggeration: 1,
      lineThickness: "thin",
      fillStyle: "none",
      patternDensity: "off",
      gridLines: "none",
      tickDensity: "sparse",
      distanceLabels: false,
      palette: "mono"
    }
  },
  strava: {
    label: "Strava-style",
    settings: {
      smoothing: "medium",
      interpolation: "cubic",
      exaggeration: 1,
      lineThickness: "normal",
      fillStyle: "gradient",
      patternDensity: "off",
      gridLines: "light",
      tickDensity: "normal",
      distanceLabels: true,
      palette: "forest"
    }
  },
  poster: {
    label: "Poster",
    settings: {
      smoothing: "high",
      interpolation: "cubic",
      exaggeration: 1.5,
      lineThickness: "bold",
      fillStyle: "gradient",
      patternDensity: "dense",
      gridLines: "none",
      tickDensity: "sparse",
      distanceLabels: false,
      palette: "sunset"
    }
  },
  technical: {
    label: "Technical Analysis",
    settings: {
      smoothing: "off",
      interpolation: "linear",
      exaggeration: 1,
      lineThickness: "thin",
      fillStyle: "solid",
      patternDensity: "off",
      gridLines: "full",
      tickDensity: "dense",
      distanceLabels: true,
      palette: "mono"
    }
  },
  racePreview: {
    label: "Race Preview",
    settings: {
      smoothing: "medium",
      interpolation: "cubic",
      exaggeration: 1.2,
      lineThickness: "bold",
      fillStyle: "gradient",
      patternDensity: "normal",
      gridLines: "light",
      tickDensity: "normal",
      distanceLabels: true,
      raceDays: true,
      aidStations: true,
      palette: "forest"
    }
  }
};

const SMOOTHING_MAP = {
  off: {smooth:false, win:1},
  low: {smooth:true, win:3},
  medium: {smooth:true, win:7},
  high: {smooth:true, win:11}
};

const LINE_WEIGHT_MAP = { thin:0.3, normal:0.5, bold:0.8 };

function applyPaletteTokens(){
  const key = el("palette")?.value || "forest";
  const pal = PALETTES[key] || PALETTES.forest;
  document.documentElement.style.setProperty("--palette-bg", pal.background);
  document.documentElement.style.setProperty("--palette-text", pal.text);
  document.documentElement.style.setProperty("--palette-line", pal.line);
  document.documentElement.style.setProperty("--palette-grid", pal.grid);
  const bgInput = el("pngBg");
  if(bgInput) bgInput.value = pal.background;
}

function applyPrimaryMappings(){
  const smoothing = el("smoothing")?.value;
  if(smoothing && SMOOTHING_MAP[smoothing]){
    const map = SMOOTHING_MAP[smoothing];
    el("smooth").checked = map.smooth;
    el("smoothWin").value = map.win;
  }

  const fillStyle = el("fillStyle")?.value;
  if(fillStyle){
    el("style").value = fillStyle === "none" ? "transparent" : fillStyle;
  }

  const lineThickness = el("lineThickness")?.value;
  if(lineThickness && LINE_WEIGHT_MAP[lineThickness] !== undefined){
    const w = LINE_WEIGHT_MAP[lineThickness];
    el("topoLineWeight").value = w;
    el("topoLineWeightNum").value = w;
  }

  const density = el("patternDensity")?.value;
  if(density){
    if(density === "off"){
      el("underlayOn").checked = false;
    }else{
      el("underlayOn").checked = true;
      if(density === "sparse"){
        el("underlayOpacity").value = 0.35;
        el("modDensityMode").value = "sparser";
        el("modDensityStrength").value = 0.3;
      }else if(density === "dense"){
        el("underlayOpacity").value = 1;
        el("modDensityMode").value = "denser";
        el("modDensityStrength").value = 0.7;
      }else{
        el("underlayOpacity").value = 1;
        el("modDensityMode").value = "denser";
        el("modDensityStrength").value = 0.35;
      }
    }
  }

  const gridLines = el("gridLines")?.value;
  if(gridLines){
    el("grid").checked = gridLines !== "none";
  }

  applyPaletteTokens();
  updateStyleConditionalUI();
}

function syncSimpleControlsFromAdvanced(){
  if(el("smooth") && el("smoothWin") && el("smoothing")){
    if(!el("smooth").checked){
      el("smoothing").value = "off";
    }else{
      const win = +el("smoothWin").value || 7;
      if(win <= 3) el("smoothing").value = "low";
      else if(win <= 7) el("smoothing").value = "medium";
      else el("smoothing").value = "high";
    }
  }

  if(el("style") && el("fillStyle")){
    const style = el("style").value;
    if(style === "transparent") el("fillStyle").value = "none";
    else if(style === "solid") el("fillStyle").value = "solid";
    else el("fillStyle").value = "gradient";
  }

  if(el("topoLineWeight") && el("lineThickness")){
    const w = +el("topoLineWeight").value || 0.5;
    if(w < 0.4) el("lineThickness").value = "thin";
    else if(w < 0.7) el("lineThickness").value = "normal";
    else el("lineThickness").value = "bold";
  }

  if(el("patternDensity")){
    const on = !!el("underlayOn").checked;
    const strength = +el("modDensityStrength").value || 0.35;
    const mode = el("modDensityMode").value;
    if(!on) el("patternDensity").value = "off";
    else if(mode === "sparser" || strength <= 0.25) el("patternDensity").value = "sparse";
    else if(strength >= 0.6) el("patternDensity").value = "dense";
    else el("patternDensity").value = "normal";
  }

  if(el("gridLines")){
    el("gridLines").value = el("grid").checked ? "light" : "none";
  }
}

function getCurrentPresetSettings(){
  return {
    smoothing: el("smoothing")?.value,
    interpolation: el("interpolation")?.value,
    exaggeration: parseFloat(el("exaggeration")?.value || "1"),
    lineThickness: el("lineThickness")?.value,
    fillStyle: el("fillStyle")?.value,
    patternDensity: el("patternDensity")?.value,
    gridLines: el("gridLines")?.value,
    tickDensity: el("tickDensity")?.value,
    distanceLabels: !!el("distanceLabels")?.checked,
    raceDays: !!el("raceDays")?.checked,
    aidStations: !!el("aidStations")?.checked,
    palette: el("palette")?.value
  };
}

let suppressPresetUpdate = false;

function updatePresetStatus(){
  if(suppressPresetUpdate) return;
  const select = el("presetSelect");
  if(!select) return;
  const current = getCurrentPresetSettings();
  const presetId = select.value;
  const preset = PRESETS[presetId];
  if(!preset){
    return;
  }
  const settings = preset.settings || {};
  const keys = Object.keys(settings);
  const matches = keys.every((key)=>{
    if(current[key] === undefined) return true;
    return String(current[key]) === String(settings[key]);
  });
  if(!matches){
    select.value = "custom";
  }
}

function applyPreset(id){
  const preset = PRESETS[id];
  if(!preset) return;
  suppressPresetUpdate = true;
  const settings = preset.settings || {};
  if(el("smoothing") && settings.smoothing) el("smoothing").value = settings.smoothing;
  if(el("interpolation") && settings.interpolation) el("interpolation").value = settings.interpolation;
  if(el("exaggeration") && settings.exaggeration !== undefined) el("exaggeration").value = settings.exaggeration;
  if(el("lineThickness") && settings.lineThickness) el("lineThickness").value = settings.lineThickness;
  if(el("fillStyle") && settings.fillStyle) el("fillStyle").value = settings.fillStyle;
  if(el("patternDensity") && settings.patternDensity) el("patternDensity").value = settings.patternDensity;
  if(el("gridLines") && settings.gridLines) el("gridLines").value = settings.gridLines;
  if(el("tickDensity") && settings.tickDensity) el("tickDensity").value = settings.tickDensity;
  if(el("distanceLabels") && settings.distanceLabels !== undefined) el("distanceLabels").checked = settings.distanceLabels;
  if(el("raceDays") && settings.raceDays !== undefined) el("raceDays").checked = settings.raceDays;
  if(el("aidStations") && settings.aidStations !== undefined) el("aidStations").checked = settings.aidStations;
  if(el("palette") && settings.palette) el("palette").value = settings.palette;
  applyPrimaryMappings();
  suppressPresetUpdate = false;
  scheduleRender();
}

function inferClosestPreset(){
  const current = getCurrentPresetSettings();
  let best = "strava";
  let bestScore = -Infinity;
  for(const [id, preset] of Object.entries(PRESETS)){
    const settings = preset.settings || {};
    let score = 0;
    for(const key of Object.keys(settings)){
      if(String(current[key]) === String(settings[key])) score += 1;
    }
    if(score > bestScore){
      bestScore = score;
      best = id;
    }
  }
  return best;
}

function setExportPreviewSize(){
  const card = el("previewCard");
  if(!card) return;
  if(state.export.active){
    const w = +el("w").value || 0;
    const h = +el("h").value || 0;
    card.style.setProperty("--export-w", `${w}px`);
    card.style.setProperty("--export-h", `${h}px`);
  }else{
    card.style.removeProperty("--export-w");
    card.style.removeProperty("--export-h");
  }
}

function applyExportResolution(){
  const res = el("exportResolution")?.value || "custom";
  const map = {
    "1080x1080": {w:1080, h:1080},
    "1920x1080": {w:1920, h:1080}
  };
  const preset = map[res];
  if(preset){
    el("w").value = preset.w;
    el("h").value = preset.h;
  }
  setExportPreviewSize();
}

function setExportMode(active){
  state.export.active = active;
  document.body.classList.toggle("export-mode", active);
  if(active){
    if(!state.export.prevSize){
      state.export.prevSize = {w: el("w").value, h: el("h").value};
    }
    applyExportResolution();
  }else if(state.export.prevSize){
    el("w").value = state.export.prevSize.w;
    el("h").value = state.export.prevSize.h;
    state.export.prevSize = null;
  }
  setExportPreviewSize();
  scheduleRender();
}

function bindAccordion(){
  const items = Array.from(document.querySelectorAll(".drawer details"));
  items.forEach((item)=>{
    item.addEventListener("toggle", ()=>{
      if(!item.open) return;
      items.forEach((other)=>{
        if(other !== item) other.open = false;
      });
    });
  });
}

function toggleDrawer(open){
  document.body.classList.toggle("drawer-open", open);
}

export function bind(){
  bindAccordion();
  syncSimpleControlsFromAdvanced();
  applyPrimaryMappings();
  applyPaletteTokens();

  const presetSelect = el("presetSelect");
  if(presetSelect){
    presetSelect.value = inferClosestPreset();
  }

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

  const primaryIds = [
    "smoothing","interpolation","exaggeration","lineThickness","fillStyle","fillOpacity","patternDensity",
    "gridLines","tickDensity","distanceLabels","verticalScale","verticalMin","verticalMax",
    "raceDays","aidStations","unitSystem"
  ];

  primaryIds.forEach((id)=>{
    const node = el(id);
    if(!node) return;
    node.addEventListener("input", ()=>{
      applyPrimaryMappings();
      updatePresetStatus();
      setKpis(!!state.gpx.stats, state.gpx.stats);
      setStatsSummary(state.gpx.stats, null);
      scheduleRender();
    });
    node.addEventListener("change", ()=>{
      applyPrimaryMappings();
      updatePresetStatus();
      setKpis(!!state.gpx.stats, state.gpx.stats);
      setStatsSummary(state.gpx.stats, null);
      scheduleRender();
    });
  });

  ["w","h","pad","grid","smooth","smoothWin","maxPts","statsBox","statsLayout","statsGap","statsPadX","statsPadY","statsLabelSize","statsSecondarySize","statsPrimarySize","statsColGap","statsRowGap","headerOn","headerTitle","headerSubtitle","style","palette","lightAngle","exag","baseBright","animLight",
    "profileOpacity","profileOpacityNum","underlayOn","underlayOpacity","underlayPos","underlayBlend","paletteSync","autoBusy","underlayOpaque",
    "modOpacityMode","modOpacityStrength","modOpacityCurve","modDensityMode","modDensityStrength","modWarpMode","modWarpStrength","modWarpQuality",
    "topoIntensity","topoIntensityNum","topoLineWeight","topoLineWeightNum","topoOrganic","topoOrganicNum","autoMap",
    "boundaryMode","boundaryAmount","boundaryStrength",
    "pngMode","pngScale","pngBg"
  ].forEach(id=>{
    const node = el(id);
    if(!node) return;
    node.addEventListener("input", ()=>{ syncSimpleControlsFromAdvanced(); updateStyleConditionalUI(); updatePresetStatus(); scheduleRender(); });
    node.addEventListener("change", ()=>{ syncSimpleControlsFromAdvanced(); updateStyleConditionalUI(); updatePresetStatus(); scheduleRender(); });
  });

  if(presetSelect){
    presetSelect.addEventListener("change", (e)=>{
      if(e.target.value === "custom") return;
      applyPreset(e.target.value);
    });
  }

  const presetReset = el("presetReset");
  if(presetReset){
    presetReset.addEventListener("click", ()=>{
      const current = presetSelect ? presetSelect.value : "";
      if(current && current !== "custom") applyPreset(current);
    });
  }

  const openSettings = el("openSettings");
  const closeSettings = el("closeSettings");
  const scrim = el("drawerScrim");
  if(openSettings) openSettings.addEventListener("click", ()=>toggleDrawer(true));
  if(closeSettings) closeSettings.addEventListener("click", ()=>toggleDrawer(false));
  if(scrim) scrim.addEventListener("click", ()=>toggleDrawer(false));

  const exportToggle = el("exportMode");
  if(exportToggle){
    exportToggle.addEventListener("click", ()=>{
      setExportMode(!state.export.active);
    });
  }

  const exportResolution = el("exportResolution");
  if(exportResolution){
    exportResolution.addEventListener("change", ()=>{
      applyExportResolution();
      scheduleRender();
    });
  }

  const exportBackground = el("exportBackground");
  if(exportBackground){
    exportBackground.addEventListener("change", ()=>{
      el("pngMode").value = exportBackground.value === "transparent" ? "transparent" : "composed";
      updateStyleConditionalUI();
      scheduleRender();
    });
  }

  const exportIncludeStats = el("exportIncludeStats");
  if(exportIncludeStats){
    exportIncludeStats.addEventListener("change", ()=>{
      el("statsBox").checked = !!exportIncludeStats.checked;
      scheduleRender();
    });
  }

  const exportDownload = el("exportDownload");
  if(exportDownload){
    exportDownload.addEventListener("click", ()=>{
      const fmt = el("exportFormat")?.value || "png";
      if(fmt === "svg") downloadSvg();
      else downloadPng();
    });
  }

  el("patternKey").addEventListener("change", (e)=>{
    setPatternDefaults(e.target.value);
    renderPatternControls();
    scheduleRender();
  });

  const sizePreset = el("sizePreset");
  if(sizePreset){
    sizePreset.addEventListener("change", (e)=>{
      applySizePreset(e.target.value);
    });
  }

  const markPresetCustom = ()=>{
    if(el("sizePreset")?.value) el("sizePreset").value = "";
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
