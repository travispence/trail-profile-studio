import { el } from "./dom.js";
import { state } from "../state.js";
import { clamp } from "../core/utils.js";

export function getExportSvgText(){
  if(!state.lastSvg) return "";
  const width = state.lastSize.w || (+el("w").value|0);
  const height = state.lastSize.h || (+el("h").value|0);

  // Add explicit width/height for export (preview is responsive via CSS).
  // Ensure we only inject once.
  let out = state.lastSvg.replace(
    /<svg\b([^>]*)>/i,
    (m, attrs)=>{
      // remove any existing width/height if present
      let a = attrs.replace(/\swidth\s*=\s*["'][^"']*["']/ig,"").replace(/\sheight\s*=\s*["'][^"']*["']/ig,"");
      return `<svg${a} width="${width}" height="${height}">`;
    }
  );
  if(el("pngMode").value === "transparent"){
    out = out.replace(/<rect[^>]*data-role="bg"[^>]*\/>/i, "");
  }
  return out;
}

export async function copySvg(){
  const txt = getExportSvgText();
  if(!txt) return;
  try{ await navigator.clipboard.writeText(txt); }
  catch{
    const ta = document.createElement("textarea");
    ta.value = txt;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
}

export function downloadSvg(){
  const txt = getExportSvgText();
  if(!txt) return;
  const blob = new Blob([txt], {type:"image/svg+xml;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const name = (state.gpx.filename ? state.gpx.filename.replace(/\.gpx$/i,"") : "profile") + "-profile.svg";
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function downloadPng(){
  const txt = getExportSvgText();
  if(!txt) return;

  const width = state.lastSize.w || (+el("w").value|0);
  const height = state.lastSize.h || (+el("h").value|0);
  const scale = clamp(+el("pngScale").value || 2, 1, 6);

  const svgBlob = new Blob([txt], {type:"image/svg+xml;charset=utf-8"});
  const url = URL.createObjectURL(svgBlob);

  const img = new Image();
  img.decoding = "async";
  // important for some browsers
  img.crossOrigin = "anonymous";

  const loaded = new Promise((res, rej)=>{
    img.onload = ()=>res();
    img.onerror = (e)=>rej(e);
  });
  img.src = url;
  await loaded;

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d");

  // Composed PNGs include a bg rect; transparent mode leaves the canvas clear.
  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.drawImage(img, 0, 0);

  URL.revokeObjectURL(url);

  const pngUrl = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = pngUrl;
  const base = (state.gpx.filename ? state.gpx.filename.replace(/\.gpx$/i,"") : "profile");
  const suffix = el("pngMode").value === "transparent" ? "transparent" : "composed";
  a.download = `${base}-${suffix}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
