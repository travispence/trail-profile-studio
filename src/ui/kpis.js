import { el } from "./dom.js";

export function setKpis(show, stats){
  const k = el("kpis");
  k.style.display = show ? "flex" : "none";
  if(!show) return;
  el("kpiDist").textContent = stats.totalKm.toFixed(2) + " km";
  el("kpiMin").textContent = Math.round(stats.minEle) + " m";
  el("kpiMax").textContent = Math.round(stats.maxEle) + " m";
  el("kpiPts").textContent = String(stats.count);
}

export function showErr(msg){
  const e = el("gpxErr");
  if(!msg){ e.style.display="none"; e.textContent=""; }
  else { e.style.display="block"; e.textContent=msg; }
}
