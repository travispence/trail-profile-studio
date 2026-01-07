import { el } from "../ui/dom.js";
import { state } from "../state.js";
import { clamp, HEADER_DEFAULTS, STATS_DEFAULTS, getUnits } from "../core/utils.js";
import { buildStatsGroups, computeHeaderHeight, computeStatsHeight, downsample, resolveHeaderText } from "../core/geometry.js";
import { buildProfileGeometry } from "../core/smoothing.js";
import { computeProfileMetrics } from "../core/modulation.js";
import {
  PATTERNS_ALL,
  applyThemeAdapter,
  applyGlobalMappings,
  applySteepnessDensity,
  applyGlobalUnderlayOpacity,
  applyBusyHeuristics
} from "../patterns/registry.js";
import { stableDefsId } from "./compose.js";

export function readStatsSettings(){
  const readNum = (id, fallback)=>{
    const node = el(id);
    const v = node ? parseFloat(node.value) : NaN;
    return Number.isFinite(v) ? v : fallback;
  };
  return {
    layout: el("statsLayout")?.value || "summary",
    gap: clamp(readNum("statsGap", STATS_DEFAULTS.gap), 0, 60),
    padX: clamp(readNum("statsPadX", STATS_DEFAULTS.padX), 4, 60),
    padY: clamp(readNum("statsPadY", STATS_DEFAULTS.padY), 4, 60),
    colGap: clamp(readNum("statsColGap", STATS_DEFAULTS.colGap), 0, 60),
    rowGap: clamp(readNum("statsRowGap", STATS_DEFAULTS.rowGap), 0, 40),
    labelSize: clamp(readNum("statsLabelSize", STATS_DEFAULTS.labelSize), 8, 20),
    secondarySize: clamp(readNum("statsSecondarySize", STATS_DEFAULTS.secondarySize), 12, 22),
    primarySize: clamp(readNum("statsPrimarySize", STATS_DEFAULTS.primarySize), 24, 32),
    radius: STATS_DEFAULTS.radius
  };
}

export function readHeaderSettings(){
  return {
    enabled: !!el("headerOn")?.checked,
    title: (el("headerTitle")?.value || "").trim(),
    subtitle: (el("headerSubtitle")?.value || "").trim(),
    padX: HEADER_DEFAULTS.padX,
    padTop: HEADER_DEFAULTS.padTop,
    padBottom: HEADER_DEFAULTS.padBottom,
    gap: HEADER_DEFAULTS.gap,
    titleSize: HEADER_DEFAULTS.titleSize,
    subtitleSize: HEADER_DEFAULTS.subtitleSize
  };
}

export function readArtDirection(){
  return {
    autoMap: !!el("autoMap").checked,
    intensity: clamp(+el("topoIntensity").value, 0, 1),
    lineWeight: clamp(+el("topoLineWeight").value, 0, 1),
    organic: clamp(+el("topoOrganic").value, 0, 1)
  };
}

export function buildRenderContext(){
  const width = +el("w").value|0;
  const height = +el("h").value|0;
  const padding = +el("pad").value|0;
  const smooth = !!el("smooth").checked;
  const smoothWindow = +el("smoothWin").value|0;
  const interpolation = el("interpolation")?.value || "cubic";
  const exaggeration = parseFloat(el("exaggeration")?.value || "1");
  const unitSystem = el("unitSystem")?.value || "metric";
  const units = getUnits(unitSystem);
  const maxPts = Math.max(200, +el("maxPts").value|0);
  const statsEnabled = !!el("statsBox").checked;
  const statsSettings = readStatsSettings();
  const headerRaw = readHeaderSettings();
  const headerSettings = resolveHeaderText(headerRaw, state.gpx.stats, state.gpx.filename, units);

  let gridOn = !!el("grid").checked;
  const profileStyle = el("style").value;
  const paletteKey = el("palette").value;

  const profileOpacity = clamp(+el("profileOpacity").value, 0, 3);
  const fillOpacity = clamp((+el("fillOpacity")?.value || 100) / 100, 0, 1);
  const lightAngle = +el("lightAngle").value;
  const exag = +el("exag").value;
  const baseBright = +el("baseBright").value;
  const animLight = !!el("animLight").checked;

  const underlayEnabled = !!el("underlayOn").checked;
  const underlayOpacityInput = clamp(+el("underlayOpacity").value, 0, 1);
  const underlayPos = el("underlayPos").value;
  const underlayBlend = el("underlayBlend").value;
  const paletteSync = el("paletteSync").value;
  const autoBusy = !!el("autoBusy").checked;
  const underlayOpaque = !!el("underlayOpaque").checked;

  const opacityMode = el("modOpacityMode").value;
  const opacityStrength = clamp(+el("modOpacityStrength").value, 0, 1);
  const opacityCurve = el("modOpacityCurve").value;
  const densityMode = el("modDensityMode").value;
  const densityStrength = clamp(+el("modDensityStrength").value, 0, 1);
  const warpMode = el("modWarpMode").value;
  const warpStrength = clamp(+el("modWarpStrength").value, 0, 1);
  const warpQuality = +el("modWarpQuality").value|0;
  el("modWarpStrength").disabled = (warpMode === "none");
  el("modWarpQuality").disabled = (warpMode !== "follow");

  const boundaryMode = el("boundaryMode").value;
  const boundaryAmount = clamp(+el("boundaryAmount").value, 0, 24);
  const boundaryStrength = clamp(+el("boundaryStrength").value, 0, 1);

  const annotations = {
    raceDays: !!el("raceDays")?.checked,
    aidStations: !!el("aidStations")?.checked,
    data: state.annotations
  };

  const transparentBg = el("pngMode").value === "transparent";
  const pngBg = (el("pngBg").value || "#0b1020").trim();

  const artDirection = readArtDirection();

  const prof = downsample(state.gpx.profile, maxPts);
  const minPlotH = Math.min(140, height);
  let statsBox = {enabled:false, stats:null, layout:statsSettings.layout, settings:statsSettings, height:0};
  let statsReserved = 0;
  if(statsEnabled && state.gpx.stats){
    const groups = buildStatsGroups(state.gpx.stats, units);
    const statsHeight = computeStatsHeight(statsSettings.layout, statsSettings, groups);
    statsReserved = statsHeight + statsSettings.gap;
    statsBox = {enabled:true, stats: state.gpx.stats, layout: statsSettings.layout, settings: statsSettings, height: statsHeight};
  }

  let headerEnabled = headerSettings.enabled;
  let headerHeight = computeHeaderHeight(headerSettings);
  let plotHeight = height - headerHeight - statsReserved;
  if(plotHeight < minPlotH && statsBox.enabled){
    statsBox.enabled = false;
    statsReserved = 0;
    plotHeight = height - headerHeight;
  }
  if(plotHeight < minPlotH && headerEnabled){
    headerEnabled = false;
    headerHeight = 0;
    plotHeight = height;
  }
  headerSettings.enabled = headerEnabled;

  const gridMode = el("gridLines")?.value || (gridOn ? "light" : "none");
  if(gridMode === "none") gridOn = false;

  const manualScale = (el("verticalScale")?.value === "manual")
    ? {min: parseFloat(el("verticalMin")?.value), max: parseFloat(el("verticalMax")?.value)}
    : null;
  const geom = buildProfileGeometry({
    points: prof,
    width,
    height: plotHeight,
    padding,
    smooth,
    smoothWindow,
    offsetY: headerHeight,
    interpolation,
    exaggeration,
    manualScale
  });
  geom.labelPadY = statsBox.enabled ? 8 : 20;
  const profileMetrics = computeProfileMetrics(geom);
  const svgSize = {w: width, h: height};

  const defsId = stableDefsId();

  const patternKey = state.pattern.key;
  const P = PATTERNS_ALL[patternKey];
  let patternParams = {...state.pattern.params};
  if(P){
    const w = Math.max(10, Math.floor(geom.plot.w));
    const h = Math.max(10, Math.floor(geom.plot.h));
    patternParams.w = w;
    patternParams.h = h;
    if(P.supportsAngle){
      patternParams.angle = +el("angle").value;
      patternParams.mode = el("dirMode").value;
    }
    patternParams = applyThemeAdapter(patternKey, patternParams, paletteKey, paletteSync);
    patternParams = applyGlobalMappings(patternKey, patternParams, artDirection);
    patternParams = applySteepnessDensity(patternKey, patternParams, densityMode, densityStrength, profileMetrics.steepness);
  }

  const underlayOpacityGlobal = applyGlobalUnderlayOpacity(underlayOpacityInput, artDirection);
  const busy = applyBusyHeuristics({
    profileStyle,
    patternKey,
    underlayOpacity: underlayOpacityGlobal,
    blendMode: underlayBlend,
    autoBusy
  });
  const busyNote = underlayEnabled ? busy.note : "";

  return {
    geom,
    paletteKey,
    defsId,
    gridOn,
    profileStyle,
    styleParams: {lightAngle, exag, baseBright, profileOpacity, fillOpacity},
    artDirection,
    underlay: {
      enabled: underlayEnabled,
      opacity: busy.underlayOpacity,
      blendMode: busy.blendMode,
      position: underlayPos,
      patternKey,
      patternParams,
      forceOpaque: underlayOpaque,
      warp: {mode: warpMode, strength: warpStrength, quality: warpQuality}
    },
    modulation: {
      opacityMode,
      opacityStrength,
      opacityCurve,
      densityMode,
      densityStrength
    },
    boundary: {
      mode: boundaryMode,
      amount: boundaryAmount,
      strength: boundaryStrength
    },
    annotations,
    header: {
      enabled: headerSettings.enabled,
      title: headerSettings.title,
      subtitle: headerSettings.subtitle,
      height: headerHeight,
      settings: headerSettings
    },
    statsBox,
    grid: {
      mode: gridMode,
      tickDensity: el("tickDensity")?.value || "normal",
      distanceLabels: !!el("distanceLabels")?.checked,
      units,
      paletteKey
    },
    svgSize,
    bgColor: pngBg,
    transparentBg,
    profileStyleAnim: {animLight},
    busyNote,
    units
  };
}
