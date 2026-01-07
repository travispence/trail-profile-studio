import { PATTERNS_A } from "./generatorsA.js";
import { PATTERNS_B } from "./generatorsB.js";
import { PATTERNS_C } from "./generatorsC.js";
import { mergePatterns } from "./merge.js";
import { PALETTES } from "../core/palettes.js";
import { clamp, lerp, hexToHue } from "../core/utils.js";

export const PATTERNS_ALL = mergePatterns(PATTERNS_A, PATTERNS_B, PATTERNS_C);

export const PATTERN_META = {
  mountain:{ patternKind:"fills", density:{mult:["layers"]}, color:{hue:["hue"], sat:["sat"]}, organic:["amp","shift","vscale"] },
  contour:{ patternKind:"lines", density:{mult:["lines"], inv:["freq"]}, color:{hue:["hue"], sat:["sat"]}, organic:["amp1","amp2"] },
  rings:{ patternKind:"lines", density:{mult:["rings","segments"]}, color:{hue:["hue"]}, organic:[] },
  dunes:{ patternKind:"lines", density:{mult:["bands"]}, color:{hue:["hue"], sat:["sat"]}, organic:[] },
  lowpoly:{ patternKind:"tiles", density:{mult:["cols","rows"], inv:["size"]}, color:{hue:["hue"]}, organic:[] },
  lnoise:{ patternKind:"noise", density:{mult:["layers"]}, color:{hue:["hue"], sat:["sat"]}, organic:[] },
  ridge:{ patternKind:"lines", density:{mult:["lines"]}, color:{hue:["hue"]}, organic:[] },
  flow:{ patternKind:"lines", density:{mult:["curves"]}, color:{hue:["hue"]}, organic:[] },

  contourBands:{ patternKind:"fills", density:{mult:["bands"], inv:["freqA","freqB"]}, color:{hue:["hue0","hue1"]}, organic:["amp"] },
  flowLines:{ patternKind:"lines", density:{mult:["lines"], inv:["freqA","freqB"]}, color:{hue:["hue"]}, organic:["ampA","ampB"] },
  crossDunes:{ patternKind:"lines", density:{mult:["layers"], inv:["gap"]}, color:{hue:["hue"], sat:["sat"]}, organic:["amp"] },
  fractured:{ patternKind:"tiles", density:{mult:["cols","rows"], inv:["size"]}, color:{hue:["hue0","hue1"]}, organic:["jitter"], stroke:["stroke"] },
  stipple:{ patternKind:"dots", density:{mult:["cols","rows","density"], inv:[]}, color:{hue:["hue"]}, organic:["contrast"], stroke:["dot"] },

  gradRidge:{ patternKind:"lines", density:{mult:["ridges"], inv:["curve"]}, color:{hue:["hue"]}, organic:["amp","curve"] },
  islands:{ patternKind:"noise", density:{mult:["octaves","freq"]}, color:{hue:["landHue","waterHue"]}, organic:["coastRoughness"] },
  craters:{ patternKind:"dots", density:{mult:["count"]}, color:{hue:["hue"]}, organic:[] },
  erosion:{ patternKind:"lines", density:{mult:["lines"]}, color:{hue:["hue"]}, organic:["turn"] },
  hex:{ patternKind:"tiles", density:{mult:[], inv:["size"]}, color:{hue:["hue"]}, organic:[], stroke:["stroke"] }
};

export function getPatternMeta(key){
  return PATTERN_META[key] || {patternKind:"fills", density:{mult:[], inv:[]}, color:{hue:[], sat:[]}, organic:[], stroke:[]};
}

export function getControlRange(patternKey, key){
  const P = PATTERNS_ALL[patternKey];
  if(!P || !P.controls) return null;
  const hit = P.controls.find(c=>c[0]===key);
  if(!hit) return null;
  return {min: hit[2], max: hit[3]};
}

export function clampToControl(patternKey, key, val){
  const r = getControlRange(patternKey, key);
  if(!r) return val;
  return clamp(val, r.min, r.max);
}

export function applyParamMultiplier(patternKey, params, key, mult){
  if(typeof params[key] !== "number") return;
  const next = params[key] * mult;
  params[key] = clampToControl(patternKey, key, next);
}

export function getPaletteHues(paletteKey){
  const pal = PALETTES[paletteKey] || PALETTES.night;
  return {
    base: hexToHue(pal.base),
    mid: hexToHue(pal.mid),
    hi: hexToHue(pal.hi),
    stroke: hexToHue(pal.stroke)
  };
}

export function applyThemeAdapter(patternKey, params, paletteKey, syncMode){
  if(syncMode === "off") return params;
  const meta = getPatternMeta(patternKey);
  const hues = getPaletteHues(paletteKey);
  const out = {...params};
  const hueKeys = meta.color?.hue || [];
  const satKeys = meta.color?.sat || [];
  for(const key of hueKeys){
    if(typeof out[key] !== "number") continue;
    if(syncMode === "mono") out[key] = hues.stroke;
    else if(key === "hue0") out[key] = hues.base;
    else if(key === "hue1") out[key] = hues.hi;
    else if(key === "landHue") out[key] = hues.base;
    else if(key === "waterHue") out[key] = hues.mid;
    else out[key] = hues.mid;
  }
  for(const key of satKeys){
    if(typeof out[key] !== "number") continue;
    out[key] = syncMode === "mono" ? 12 : Math.min(out[key], 35);
  }
  return out;
}

export function applyGlobalMappings(patternKey, params, knobs){
  const {autoMap, intensity, lineWeight, organic} = knobs;
  if(!autoMap) return params;
  const meta = getPatternMeta(patternKey);
  const out = {...params};
  const densityBoost = lerp(0.85, 1.25, intensity);
  const weightBoost = lerp(0.7, 1.5, lineWeight);
  const organicBoost = lerp(0.85, 1.25, organic);
  for(const key of (meta.density?.mult || [])) applyParamMultiplier(patternKey, out, key, densityBoost);
  for(const key of (meta.density?.inv || [])) applyParamMultiplier(patternKey, out, key, 1 / densityBoost);
  for(const key of (meta.stroke || [])) applyParamMultiplier(patternKey, out, key, weightBoost);
  for(const key of (meta.organic || [])) applyParamMultiplier(patternKey, out, key, organicBoost);
  return out;
}

export function applySteepnessDensity(patternKey, params, mode, strength, steepness){
  if(mode === "none" || strength <= 0) return params;
  const meta = getPatternMeta(patternKey);
  const out = {...params};
  const densify = 1 + strength * steepness;
  if(mode === "denser"){
    for(const key of (meta.density?.mult || [])) applyParamMultiplier(patternKey, out, key, densify);
    for(const key of (meta.density?.inv || [])) applyParamMultiplier(patternKey, out, key, 1 / densify);
  }else if(mode === "sparser"){
    for(const key of (meta.density?.mult || [])) applyParamMultiplier(patternKey, out, key, 1 / densify);
    for(const key of (meta.density?.inv || [])) applyParamMultiplier(patternKey, out, key, densify);
  }
  return out;
}

export function applyGlobalUnderlayOpacity(opacity, knobs){
  if(!knobs.autoMap) return opacity;
  const boost = lerp(0.75, 1.1, clamp(knobs.intensity ?? 0.6, 0, 1));
  return clamp(opacity * boost, 0, 1);
}

export function applyBusyHeuristics({profileStyle, patternKey, underlayOpacity, blendMode, autoBusy}){
  if(!autoBusy) return {underlayOpacity, blendMode, note:""};
  void profileStyle;
  void patternKey;
  return {underlayOpacity, blendMode, note:""};
}
