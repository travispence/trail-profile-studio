import { clamp, lerp } from "./utils.js";

export function computeProfileMetrics(geom){
  const pts = geom.pts || [];
  let sum = 0;
  let max = 0;
  let count = 0;
  for(let i=1;i<pts.length;i++){
    const dx = (pts[i][0] - pts[i-1][0]) || 1;
    const dy = (pts[i][1] - pts[i-1][1]);
    const slope = Math.abs(dy / dx);
    sum += slope;
    max = Math.max(max, slope);
    count++;
  }
  const avg = count ? (sum / count) : 0;
  const steepness = max ? clamp(avg / max, 0, 1) : 0;
  return {steepness, avgSlope: avg, maxSlope: max};
}

export function slopeAt(pts, x){
  let i = 0;
  while(i < pts.length - 2 && pts[i+1][0] < x) i++;
  const p1 = pts[i] || [0,0];
  const p2 = pts[i+1] || p1;
  const dx = (p2[0] - p1[0]) || 1;
  return (p2[1] - p1[1]) / dx;
}

export function gradientStops(a, b, curve){
  const a0 = clamp(a, 0, 1);
  const b0 = clamp(b, 0, 1);
  if(curve === "ease-in"){
    const m = lerp(a0, b0, 0.35);
    return `<stop offset="0%" stop-color="white" stop-opacity="${a0.toFixed(3)}"/>
      <stop offset="70%" stop-color="white" stop-opacity="${m.toFixed(3)}"/>
      <stop offset="100%" stop-color="white" stop-opacity="${b0.toFixed(3)}"/>`;
  }
  if(curve === "ease-out"){
    const m = lerp(a0, b0, 0.65);
    return `<stop offset="0%" stop-color="white" stop-opacity="${a0.toFixed(3)}"/>
      <stop offset="30%" stop-color="white" stop-opacity="${m.toFixed(3)}"/>
      <stop offset="100%" stop-color="white" stop-opacity="${b0.toFixed(3)}"/>`;
  }
  return `<stop offset="0%" stop-color="white" stop-opacity="${a0.toFixed(3)}"/>
    <stop offset="100%" stop-color="white" stop-opacity="${b0.toFixed(3)}"/>`;
}

export function buildOpacityMaskDef(geom, defsId, mode, strength, curve){
  if(mode === "none" || strength <= 0) return {defs:"", maskId:""};
  const gid = `opgrad-${defsId}`;
  const mid = `opmask-${defsId}`;
  const low = clamp(1 - strength, 0, 1);
  const hi = 1;
  const a = mode === "lowhigh" ? low : hi;
  const b = mode === "lowhigh" ? hi : low;
  const defs = `
    <linearGradient id="${gid}" x1="0" y1="1" x2="0" y2="0">
      ${gradientStops(a, b, curve)}
    </linearGradient>
    <mask id="${mid}" maskUnits="userSpaceOnUse">
      <rect x="0" y="0" width="${geom.viewBox.w}" height="${geom.viewBox.h}" fill="url(#${gid})" />
    </mask>
  `;
  return {defs, maskId: mid};
}

export function buildSlopeSampler(geom){
  const pts = geom.pts || [];
  let i = 0;
  return function slopeAt(x){
    while(i < pts.length - 2 && pts[i+1][0] < x) i++;
    const p1 = pts[i] || [0,0];
    const p2 = pts[i+1] || p1;
    const dx = (p2[0] - p1[0]) || 1;
    return (p2[1] - p1[1]) / dx;
  };
}

export function buildWarpedPattern({geom, defsId, inner, strength, stripCount}){
  const strips = clamp(stripCount, 40, 200) | 0;
  const patternId = `pat-${defsId}`;
  const stripDefs = [];
  const stripEls = [];
  const slopeAt = buildSlopeSampler(geom);
  const stripW = geom.plot.w / strips;
  const centerY = geom.plot.top + geom.plot.h / 2;
  stripDefs.push(`<g id="${patternId}" transform="translate(${geom.plot.left.toFixed(2)} ${geom.plot.top.toFixed(2)})">${inner}</g>`);
  for(let i=0;i<strips;i++){
    const x = geom.plot.left + i * stripW;
    const cx = x + stripW / 2;
    const slope = slopeAt(cx);
    const angle = Math.atan(slope) * 180 / Math.PI;
    const rot = clamp(angle * strength, -25, 25);
    const cid = `strip-${defsId}-${i}`;
    stripDefs.push(`<clipPath id="${cid}"><rect x="${x.toFixed(2)}" y="${geom.plot.top.toFixed(2)}" width="${stripW.toFixed(2)}" height="${geom.plot.h.toFixed(2)}" /></clipPath>`);
    stripEls.push(`<g clip-path="url(#${cid})" transform="rotate(${rot.toFixed(2)} ${cx.toFixed(2)} ${centerY.toFixed(2)})"><use href="#${patternId}"/></g>`);
  }
  return {defs: stripDefs.join(""), content: stripEls.join("")};
}
