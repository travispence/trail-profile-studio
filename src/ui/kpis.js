import { el } from "./dom.js";
import { getUnits } from "../core/utils.js";

export function setKpis(show, stats){
  const k = el("kpis");
  k.style.display = show ? "flex" : "none";
  if(!show) return;
  const units = getUnits(el("unitSystem")?.value || "metric");
  el("kpiDist").textContent = (stats.totalKm * units.distanceFactor).toFixed(2) + " " + units.distanceUnit;
  el("kpiMin").textContent = Math.round(stats.minEle * units.elevationFactor) + " " + units.elevationUnit;
  el("kpiMax").textContent = Math.round(stats.maxEle * units.elevationFactor) + " " + units.elevationUnit;
  el("kpiPts").textContent = String(stats.count);
}

export function showErr(msg){
  const e = el("gpxErr");
  if(!msg){ e.style.display="none"; e.textContent=""; }
  else { e.style.display="block"; e.textContent=msg; }
}

export function setStatsSummary(stats, units, inlineStatsEnabled){
  const panel = el("statsSummary");
  if(!panel){
    return;
  }
  if(inlineStatsEnabled){
    panel.style.display = "none";
    return;
  }
  if(!stats){
    panel.style.display = "none";
    return;
  }
  const u = units || getUnits(el("unitSystem")?.value || "metric");
  const dist = (stats.totalKm * u.distanceFactor).toFixed(1);
  const min = Math.round(stats.minEle * u.elevationFactor);
  const max = Math.round(stats.maxEle * u.elevationFactor);
  const gainUp = Math.round(stats.gainUp * u.elevationFactor);
  const gainDown = Math.round(stats.gainDown * u.elevationFactor);
  const gainPer = stats.totalKm > 0 ? Math.round((stats.gainUp * u.elevationFactor) / (stats.totalKm * u.distanceFactor)) : null;

  const distEl = el("statsDistance");
  const elevEl = el("statsElevation");
  const climbUpEl = el("statsClimbUp");
  const climbDownEl = el("statsClimbDown");
  const climbRateEl = el("statsClimbRate");

  if(distEl) distEl.textContent = `${dist} ${u.distanceUnit}`;
  if(elevEl) elevEl.textContent = `${min}\u2013${max} ${u.elevationUnit}`;
  if(climbUpEl) climbUpEl.textContent = `\u2191 ${gainUp} ${u.elevationUnit}`;
  if(climbDownEl) climbDownEl.textContent = `\u2193 ${gainDown} ${u.elevationUnit}`;
  if(climbRateEl) climbRateEl.textContent = gainPer ? `\u2248 ${gainPer} ${u.elevationUnit}/${u.distanceUnit}` : "";

  panel.style.display = "grid";
}
