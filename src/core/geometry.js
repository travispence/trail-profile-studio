import { rad, t } from "./utils.js";

export function haversineKm(lat1, lon1, lat2, lon2){
  const R = 6371;
  const dLat = rad(lat2-lat1);
  const dLon = rad(lon2-lon1);
  const a =
    Math.sin(dLat/2)**2 +
    Math.cos(rad(lat1))*Math.cos(rad(lat2))*Math.sin(dLon/2)**2;
  return 2*R*Math.asin(Math.sqrt(a));
}

export function parseGpxPoints(xmlText){
  const doc = new DOMParser().parseFromString(xmlText, "application/xml");
  const parseErr = doc.querySelector("parsererror");
  if(parseErr) throw new Error("GPX parse error: invalid XML");
  const trkpts = Array.from(doc.querySelectorAll("trkpt"));
  if(!trkpts.length) throw new Error("No <trkpt> points found in GPX.");
  const pts = [];
  for(const n of trkpts){
    const lat = parseFloat(n.getAttribute("lat"));
    const lon = parseFloat(n.getAttribute("lon"));
    const eleN = n.querySelector("ele");
    const ele = eleN ? parseFloat(eleN.textContent) : NaN;
    if(!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    pts.push({lat, lon, ele});
  }
  if(!pts.length) throw new Error("No valid lat/lon points found.");
  if(!pts.some(p=>Number.isFinite(p.ele))) throw new Error("No <ele> elevation values found.");
  return pts;
}

export function downsample(points, maxPts){
  if(points.length <= maxPts) return points;
  const stride = points.length / maxPts;
  const out = [];
  for(let i=0;i<maxPts;i++) out.push(points[Math.floor(i*stride)]);
  out[out.length-1] = points[points.length-1];
  return out;
}

export function normalizeProfile(pointsLL){
  let km = 0;
  const out = [];
  let minEle = Infinity, maxEle = -Infinity;
  let prev = pointsLL[0];
  out.push({km:0, ele: prev.ele});
  if(Number.isFinite(prev.ele)){ minEle=Math.min(minEle,prev.ele); maxEle=Math.max(maxEle,prev.ele); }
  for(let i=1;i<pointsLL.length;i++){
    const p = pointsLL[i];
    km += haversineKm(prev.lat, prev.lon, p.lat, p.lon);
    out.push({km, ele: p.ele});
    if(Number.isFinite(p.ele)){ minEle=Math.min(minEle,p.ele); maxEle=Math.max(maxEle,p.ele); }
    prev = p;
  }
  if(!Number.isFinite(minEle) || !Number.isFinite(maxEle)) throw new Error("Elevation stats unavailable.");
  return {profile: out, totalKm: km, minEle, maxEle};
}

export function computeElevationGain(profile){
  let up = 0;
  let down = 0;
  for(let i=1;i<profile.length;i++){
    const a = profile[i-1]?.ele;
    const b = profile[i]?.ele;
    if(!Number.isFinite(a) || !Number.isFinite(b)) continue;
    const d = b - a;
    if(d > 0) up += d;
    else if(d < 0) down += -d;
  }
  return {up, down};
}

export function buildStatsGroups(stats, units = {distanceUnit:"km", distanceFactor:1, elevationUnit:"m", elevationFactor:1}){
  const min = Math.round(stats.minEle);
  const max = Math.round(stats.maxEle);
  const minDisplay = Math.round(min * units.elevationFactor);
  const maxDisplay = Math.round(max * units.elevationFactor);
  const range = `${minDisplay}\u2013${maxDisplay} ${units.elevationUnit}`;
  const gainUp = Math.round(stats.gainUp * units.elevationFactor);
  const gainDown = Math.round(stats.gainDown * units.elevationFactor);
  const distDisplay = (stats.totalKm * units.distanceFactor).toFixed(1);
  const gainPerDist = stats.totalKm > 0 ? Math.round((stats.gainUp * units.elevationFactor) / (stats.totalKm * units.distanceFactor)) : null;
  return {
    distance: {
      label: t("stats.distance"),
      primary: `${distDisplay} ${units.distanceUnit}`
    },
    elevation: {
      label: t("stats.elevationRange"),
      secondary: range
    },
    climb: {
      label: t("stats.climb"),
      secondaryLines: [`\u2191 ${gainUp} ${units.elevationUnit}`, `\u2193 ${gainDown} ${units.elevationUnit}`],
      derived: gainPerDist ? `\u2248 ${gainPerDist} ${units.elevationUnit}/${units.distanceUnit}` : ""
    }
  };
}

export function statsLineMetrics(settings){
  const lineGap = Math.max(4, Math.round(settings.labelSize * 0.6));
  return {lineGap};
}

export function computeStatsHeight(layout, settings, groups){
  const {lineGap} = statsLineMetrics(settings);
  const label = settings.labelSize;
  const primary = settings.primarySize;
  const secondary = settings.secondarySize;
  const derivedExtra = groups.climb.derived ? (settings.rowGap + label) : 0;
  if(layout === "stacked"){
    const row1 = label + lineGap + primary;
    const row2 = label + lineGap + secondary;
    const row3 = label + lineGap + secondary + settings.rowGap + secondary + derivedExtra;
    return Math.ceil(settings.padY * 2 + row1 + row2 + row3 + settings.rowGap * 2);
  }
  const distanceH = label + lineGap + primary;
  const elevationH = label + lineGap + secondary;
  const climbH = label + lineGap + secondary + settings.rowGap + secondary + derivedExtra;
  return Math.ceil(settings.padY * 2 + Math.max(distanceH, elevationH, climbH));
}

export function resolveHeaderText(header, stats, filename, units = {distanceUnit:"km", distanceFactor:1}){
  const out = {...header};
  if(!out.title){
    out.title = filename ? filename.replace(/\.gpx$/i, "") : t("header.defaultTitle");
  }
  if(!out.subtitle){
    const dist = stats ? (stats.totalKm * units.distanceFactor).toFixed(1) : "";
    out.subtitle = stats ? t("header.defaultSubtitle", {distance: dist, unit: units.distanceUnit}) : t("header.defaultSubtitleFallback");
  }
  return out;
}

export function computeHeaderHeight(header){
  if(!header.enabled) return 0;
  const hasTitle = !!header.title;
  const hasSubtitle = !!header.subtitle;
  const titleH = hasTitle ? header.titleSize : 0;
  const subtitleH = hasSubtitle ? header.subtitleSize : 0;
  const gap = (hasTitle && hasSubtitle) ? header.gap : 0;
  return Math.ceil(header.padTop + titleH + gap + subtitleH + header.padBottom);
}
