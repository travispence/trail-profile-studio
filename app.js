/* ===========================
   Utilities
=========================== */
const el = (id)=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const rad=(deg)=>deg*Math.PI/180;

function niceStep(range, targetTicks=6){
  if(range<=0) return 1;
  const rough = range/targetTicks;
  const pow = Math.pow(10, Math.floor(Math.log10(rough)));
  const n = rough / pow;
  const nice = n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10;
  return nice * pow;
}

function stripOuterSvg(svg){
  const m = String(svg).match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
  return m ? m[1] : svg;
}

function forceOpaqueSvg(inner){
  try{
    const doc = new DOMParser().parseFromString(
      `<svg xmlns="http://www.w3.org/2000/svg">${inner}</svg>`,
      "image/svg+xml"
    );
    const rgbaToRgb = (v)=>String(v).replace(/rgba\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)\s*\)/gi, "rgb($1,$2,$3)");
    for(const el of doc.querySelectorAll("*")){
      for(const attr of ["opacity","fill-opacity","stroke-opacity"]){
        if(el.hasAttribute(attr)) el.setAttribute(attr, "1");
      }
      for(const attr of ["fill","stroke"]){
        if(el.hasAttribute(attr)) el.setAttribute(attr, rgbaToRgb(el.getAttribute(attr)));
      }
      if(el.hasAttribute("style")){
        let s = el.getAttribute("style");
        s = s.replace(/(fill-opacity|stroke-opacity|opacity)\s*:\s*[^;]+;?/gi, "$1:1;");
        s = rgbaToRgb(s);
        el.setAttribute("style", s);
      }
    }
    return doc.documentElement.innerHTML || inner;
  }catch{
    return inner;
  }
}

function stableHashHex(s){
  let h=2166136261;
  for(let i=0;i<s.length;i++){
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h>>>0).toString(16);
}

function scaleOpacity(base, mult){
  return clamp(base * mult, 0, 1);
}

const STATS_BOX = {
  height: 44,
  gap: 10,
  padX: 14,
  radius: 10
};

function hexToRgb(hex){
  const h = String(hex||"").replace("#","").trim();
  if(h.length !== 6) return {r:0,g:0,b:0};
  const r = parseInt(h.slice(0,2),16);
  const g = parseInt(h.slice(2,4),16);
  const b = parseInt(h.slice(4,6),16);
  return {r,g,b};
}

function rgbToHsl(r,g,b){
  r/=255; g/=255; b/=255;
  const max = Math.max(r,g,b), min = Math.min(r,g,b);
  let h=0, s=0;
  const l = (max+min)/2;
  if(max !== min){
    const d = max - min;
    s = l > 0.5 ? d/(2-max-min) : d/(max+min);
    switch(max){
      case r: h = (g-b)/d + (g<b ? 6 : 0); break;
      case g: h = (b-r)/d + 2; break;
      default: h = (r-g)/d + 4;
    }
    h *= 60;
  }
  return {h, s, l};
}

function hexToHue(hex){
  const {r,g,b} = hexToRgb(hex);
  return rgbToHsl(r,g,b).h || 0;
}

/* ===========================
   profile/geometry
=========================== */
function haversineKm(lat1, lon1, lat2, lon2){
  const R = 6371;
  const dLat = rad(lat2-lat1);
  const dLon = rad(lon2-lon1);
  const a =
    Math.sin(dLat/2)**2 +
    Math.cos(rad(lat1))*Math.cos(rad(lat2))*Math.sin(dLon/2)**2;
  return 2*R*Math.asin(Math.sqrt(a));
}

function parseGpxPoints(xmlText){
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

function downsample(points, maxPts){
  if(points.length <= maxPts) return points;
  const stride = points.length / maxPts;
  const out = [];
  for(let i=0;i<maxPts;i++) out.push(points[Math.floor(i*stride)]);
  out[out.length-1] = points[points.length-1];
  return out;
}

function normalizeProfile(pointsLL){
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

function computeElevationGain(profile){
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

/* ===========================
   profile/geometry (smoothing + paths)
=========================== */
function smoothSeries(points, win){
  const w = Math.max(1, Math.floor(win));
  if(w<=1) return points;
  const half = Math.floor(w/2);
  const out = [];
  for(let i=0;i<points.length;i++){
    let sum=0, c=0;
    for(let j=i-half;j<=i+half;j++){
      if(j<0 || j>=points.length) continue;
      const v = points[j].ele;
      if(!Number.isFinite(v)) continue;
      sum += v; c++;
    }
    const ele = c ? sum/c : points[i].ele;
    out.push({km: points[i].km, ele});
  }
  return out;
}

function buildQuadraticPathD(pts){
  if(!pts.length) return "";
  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for(let i=1;i<pts.length-1;i++){
    const [x1,y1] = pts[i];
    const [x2,y2] = pts[i+1];
    const cx = x1, cy = y1;
    const mx = (x1+x2)/2, my = (y1+y2)/2;
    d += ` Q ${cx.toFixed(2)} ${cy.toFixed(2)} ${mx.toFixed(2)} ${my.toFixed(2)}`;
  }
  if(pts.length>1){
    const last = pts[pts.length-1];
    d += ` L ${last[0].toFixed(2)} ${last[1].toFixed(2)}`;
  }
  return d;
}

function buildProfileGeometry({points, width, height, padding, smooth, smoothWindow}){
  const pad = Math.max(0, padding|0);
  const left = pad, right = width - pad, top = pad, bottom = height - pad;
  const plotW = Math.max(10, right-left);
  const plotH = Math.max(10, bottom-top);

  const totalKm = points[points.length-1]?.km ?? 0;
  let minEle = Infinity, maxEle = -Infinity;
  for(const p of points){
    if(Number.isFinite(p.ele)){
      minEle = Math.min(minEle, p.ele);
      maxEle = Math.max(maxEle, p.ele);
    }
  }
  if(!Number.isFinite(minEle) || !Number.isFinite(maxEle) || maxEle<=minEle){
    maxEle = minEle + 1;
  }

  const src = smooth ? smoothSeries(points, smoothWindow) : points;

  const pts = src.map(p=>{
    const x = left + (totalKm ? (p.km/totalKm) : 0) * plotW;
    const t = (p.ele - minEle) / (maxEle - minEle);
    const y = bottom - t * plotH;
    return [x,y];
  });

  const baselineY = bottom;
  const strokePathD = buildQuadraticPathD(pts);
  const areaPathD = strokePathD + ` L ${pts[pts.length-1][0].toFixed(2)} ${baselineY.toFixed(2)} L ${pts[0][0].toFixed(2)} ${baselineY.toFixed(2)} Z`;

  return {
    viewBox:{w:width,h:height},
    plot:{left,right,top,bottom,w:plotW,h:plotH},
    baselineY,
    strokePathD,
    areaPathD,
    pts,
    minEle, maxEle, totalKm
  };
}

/* ===========================
   Palettes
=========================== */
const PALETTES = {
  alpine:  { base:"#0b3d2e", mid:"#2aa36b", hi:"#b9fbc0", stroke:"#e7fff1" },
  desert:  { base:"#3a2505", mid:"#d8a65b", hi:"#fff1b8", stroke:"#fff6d8" },
  volcanic:{ base:"#1a0b12", mid:"#7b1f3a", hi:"#ff6b7a", stroke:"#ffd7db" },
  night:   { base:"#0b1020", mid:"#22306b", hi:"#8dd3ff", stroke:"#e7ecff" },
  pastel:  { base:"#2a1c3b", mid:"#c7b0ff", hi:"#ffe6fb", stroke:"#ffffff" }
};

/* ===========================
   Grid
=========================== */
function renderGrid(geom){
  const {plot, minEle, maxEle, totalKm} = geom;
  const range = maxEle - minEle;
  const step = niceStep(range, 6);
  const y0 = Math.floor(minEle/step)*step;
  const lines = [];
  const yLabelX = plot.left - 8;
  const xLabelY = plot.bottom + 20;
  const labelFill = "rgba(255,255,255,.65)";
  const labelStroke = "rgba(0,0,0,.45)";
  const labelStrokeW = 1.6;
  for(let v=y0; v<=maxEle+step*0.5; v+=step){
    const t = (v - minEle)/range;
    const y = plot.bottom - t*plot.h;
    lines.push(`<line x1="${plot.left}" y1="${y.toFixed(2)}" x2="${plot.right}" y2="${y.toFixed(2)}" stroke="rgba(255,255,255,.08)" />`);
    lines.push(`<text x="${yLabelX.toFixed(2)}" y="${(y+4).toFixed(2)}" text-anchor="end" font-size="12" font-weight="600" fill="${labelFill}" stroke="${labelStroke}" stroke-width="${labelStrokeW}" paint-order="stroke">${Math.round(v)}</text>`);
  }
  const kmStep = Math.max(0.5, niceStep(totalKm, 6));
  for(let k=0;k<=totalKm+kmStep*0.5;k+=kmStep){
    const x = plot.left + (totalKm ? (k/totalKm) : 0) * plot.w;
    lines.push(`<line x1="${x.toFixed(2)}" y1="${plot.top}" x2="${x.toFixed(2)}" y2="${plot.bottom}" stroke="rgba(255,255,255,.06)" />`);
    const nearLeft = (x - plot.left) < 18;
    const nearRight = (plot.right - x) < 18;
    const anchor = nearLeft ? "start" : (nearRight ? "end" : "middle");
    const xPos = nearLeft ? (plot.left + 6) : (nearRight ? (plot.right - 6) : x);
    lines.push(`<text x="${xPos.toFixed(2)}" y="${xLabelY.toFixed(2)}" text-anchor="${anchor}" font-size="12" font-weight="600" fill="${labelFill}" stroke="${labelStroke}" stroke-width="${labelStrokeW}" paint-order="stroke">${k.toFixed(1)} km</text>`);
  }
  lines.push(`<rect x="${plot.left}" y="${plot.top}" width="${plot.w}" height="${plot.h}" fill="none" stroke="rgba(255,255,255,.12)" />`);
  return `<g>${lines.join("")}</g>`;
}

function renderStatsBox({geom, stats, paletteKey, y}){
  if(!stats) return "";
  const pal = PALETTES[paletteKey] || PALETTES.night;
  const h = STATS_BOX.height;
  const padX = STATS_BOX.padX;
  const items = [
    {label:"Distance", value:`${stats.totalKm.toFixed(1)} km`},
    {label:"Min", value:`${Math.round(stats.minEle)} m`},
    {label:"Max", value:`${Math.round(stats.maxEle)} m`},
    {label:"Gain +", value:`${Math.round(stats.gainUp)} m`},
    {label:"Gain -", value:`${Math.round(stats.gainDown)} m`}
  ];
  const colW = (geom.viewBox.w - padX * 2) / items.length;
  const bg = `<rect x="0" y="${y.toFixed(2)}" width="${geom.viewBox.w}" height="${h}" rx="${STATS_BOX.radius}" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.08)" />`;
  const text = items.map((item, i)=>{
    const x = padX + colW * i;
    const labelY = y + 16;
    const valueY = y + 32;
    return `
      <text x="${x.toFixed(2)}" y="${labelY.toFixed(2)}" font-size="11" fill="rgba(255,255,255,.65)">${item.label}</text>
      <text x="${x.toFixed(2)}" y="${valueY.toFixed(2)}" font-size="13" font-weight="600" fill="${pal.stroke}">${item.value}</text>
    `;
  }).join("");
  return `<g>${bg}${text}</g>`;
}

function renderProfileStroke(geom, paletteKey, art, boundary, defsId, profileOpacity){
  const pal = PALETTES[paletteKey] || PALETTES.night;
  const useAuto = !!(art && art.autoMap);
  const lineWeight = useAuto ? clamp(art.lineWeight ?? 0.5, 0, 1) : 0.5;
  const weightMult = useAuto ? lerp(0.7, 1.6, lineWeight) : 1;
  const opacityMult = clamp(profileOpacity ?? 1, 0, 3);
  const baseWidth = 2.2 * weightMult;
  const baseStroke = `<path d="${geom.strokePathD}" fill="none" stroke="${pal.stroke}" stroke-width="${baseWidth.toFixed(2)}" opacity="${scaleOpacity(0.95, opacityMult).toFixed(3)}" />`;
  const boundaryRender = renderBoundaryTreatment(geom, paletteKey, boundary, baseWidth, defsId, opacityMult);
  return { defs: boundaryRender.defs, stroke: `${boundaryRender.layers}${baseStroke}` };
}

/* ===========================
   Boundary treatments
=========================== */
function renderBoundaryTreatment(geom, paletteKey, boundary, baseWidth, defsId, opacityMult){
  const pal = PALETTES[paletteKey] || PALETTES.night;
  if(!boundary) return {defs:"", layers:""};
  const mode = boundary.mode || "none";
  const amount = clamp(+boundary.amount || 0, 0, 48);
  const strength = clamp(+boundary.strength || 0, 0, 1);
  if(mode === "rim" && amount > 0 && strength > 0){
    const sw = baseWidth + amount;
    const op = scaleOpacity(0.15 + 0.55 * strength, opacityMult).toFixed(3);
    const layer = `<path d="${geom.strokePathD}" fill="none" stroke="${pal.hi}" stroke-width="${sw.toFixed(2)}" opacity="${op}" />`;
    return {defs:"", layers: layer};
  }
  if(mode === "shadow" && amount > 0 && strength > 0){
    const blur = Math.max(0.5, amount * 0.45);
    const off = Math.max(0.5, amount * 0.2);
    const fid = `rimshadow-${defsId}`;
    const defs = `
      <filter id="${fid}" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="${blur.toFixed(2)}" />
        <feOffset dx="0" dy="${off.toFixed(2)}" />
      </filter>
    `;
    const op = scaleOpacity(0.12 + 0.5 * strength, opacityMult).toFixed(3);
    const layer = `<path d="${geom.strokePathD}" fill="none" stroke="rgba(0,0,0,0.65)" stroke-width="${(baseWidth+amount*0.6).toFixed(2)}" opacity="${op}" filter="url(#${fid})" />`;
    return {defs, layers: layer};
  }
  return {defs:"", layers:""};
}

function buildFeatherMaskDef(geom, defsId, amount, strength){
  if(amount <= 0 || strength <= 0) return {defs:"", maskId:""};
  const blur = Math.max(0.5, amount * 0.6);
  const sw = Math.max(1, amount * 2);
  const fid = `feather-blur-${defsId}`;
  const mid = `feather-mask-${defsId}`;
  const defs = `
    <filter id="${fid}" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="${blur.toFixed(2)}" />
    </filter>
    <mask id="${mid}" maskUnits="userSpaceOnUse">
      <rect x="0" y="0" width="${geom.viewBox.w}" height="${geom.viewBox.h}" fill="white" />
      <path d="${geom.strokePathD}" stroke="black" stroke-width="${sw.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" opacity="${strength.toFixed(3)}" filter="url(#${fid})" />
    </mask>
  `;
  return {defs, maskId: mid};
}

/* ===========================
   interaction/modulation
=========================== */
function computeProfileMetrics(geom){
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

function gradientStops(a, b, curve){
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

function buildOpacityMaskDef(geom, defsId, mode, strength, curve){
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

function buildSlopeSampler(geom){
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

function buildWarpedPattern({geom, defsId, inner, strength, stripCount}){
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

/* ===========================
   profile/renderers (kept from MVP)
=========================== */
function renderProfileFill(geom, styleKey, paletteKey, styleParams, defsId, art){
  const pal = PALETTES[paletteKey] || PALETTES.night;
  const useAuto = !!(art && art.autoMap);
  const intensity = useAuto ? clamp(art.intensity ?? 0.6, 0, 1) : 0.6;
  const lineWeight = useAuto ? clamp(art.lineWeight ?? 0.5, 0, 1) : 0.5;
  const opScale = useAuto ? lerp(0.7, 1.2, intensity) : 1;
  const lineWeightMult = useAuto ? lerp(0.7, 1.6, lineWeight) : 1;
  const opacityMult = clamp(+styleParams.profileOpacity ?? 1, 0, 3);

  if(styleKey === "solid"){
    const op = scaleOpacity(0.35 * opScale, opacityMult);
    return { defs:"", fill:`<path d="${geom.areaPathD}" fill="${pal.mid}" opacity="${op.toFixed(3)}"/>` };
  }

  if(styleKey === "transparent"){
    return { defs:"", fill:"" };
  }

  if(styleKey === "gradient"){
    const gid = `grad-${defsId}`;
    const o0 = scaleOpacity(0.55, opacityMult);
    const o1 = scaleOpacity(0.35, opacityMult);
    const o2 = scaleOpacity(0.18, opacityMult);
    const defs = `
      <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${pal.hi}" stop-opacity="${o0.toFixed(3)}" />
        <stop offset="70%" stop-color="${pal.mid}" stop-opacity="${o1.toFixed(3)}" />
        <stop offset="100%" stop-color="${pal.base}" stop-opacity="${o2.toFixed(3)}" />
      </linearGradient>`;
    return { defs, fill:`<path d="${geom.areaPathD}" fill="url(#${gid})" />` };
  }

  if(styleKey === "shaded"){
    const angle = (+styleParams.lightAngle||315) % 360;
    const exag = clamp(+styleParams.exag||3, 1, 10);
    const baseBright = clamp(+styleParams.baseBright||60, 0, 100)/100;
    const shadeBoost = useAuto ? lerp(0.8, 1.25, intensity) : 1;
    const lx = Math.cos(rad(angle));
    const ly = Math.sin(rad(angle));

    const strips = [];
    const pts = geom.pts;
    const plot = geom.plot;
    const step = Math.max(2, Math.floor(plot.w / 420));
    for(let i=0;i<pts.length-2;i+=step){
      const [x1,y1]=pts[i];
      const [x2,y2]=pts[Math.min(i+step, pts.length-1)];
      const dx = (x2-x1) || 1;
      const dy = (y2-y1);
      const slope = (dy/dx) * exag;
      let nx = -slope, ny = 1;
      const nlen = Math.hypot(nx,ny) || 1;
      nx/=nlen; ny/=nlen;
      const dot = nx*lx + ny*ly;
      const shade = clamp(baseBright + dot*0.35, 0, 1);
      const dark = 1 - shade;
      const w = Math.max(1, x2-x1);
      const op = scaleOpacity(dark * 0.55 * shadeBoost, opacityMult);
      strips.push(`<rect x="${x1.toFixed(2)}" y="${plot.top}" width="${w.toFixed(2)}" height="${plot.h}" fill="black" opacity="${op.toFixed(3)}" />`);
    }
    const fillBase = `<path d="${geom.areaPathD}" fill="${pal.mid}" opacity="${scaleOpacity(0.30 * opScale, opacityMult).toFixed(3)}"/>`;
    const overlay = `<g clip-path="url(#clip-${defsId})">${strips.join("")}</g>`;
    return { defs:"", fill:`<g>${fillBase}${overlay}</g>` };
  }

  return { defs:"", fill:`<path d="${geom.areaPathD}" fill="${pal.mid}" opacity="0.35"/>` };
}

/* ===========================
   EXACT pattern generators imported "as-is" from your prototypes
   - Wrapped into IIFEs so their internal helper names don’t collide
   - We keep their PATTERNS objects and generator logic unchanged
=========================== */

/* ---- from svg-pattern-generators.html (trimmed before DOM wiring) ---- */
const PATTERNS_A = (() => {
  // BEGIN imported code (generators + PATTERNS)
  // NOTE: This block is copied from your file logic; no simplification.
  // It defines functions (mountainLayers, contourLines, polarRings, duneBands, lowPoly, layeredNoise, ridgeField, flowMap)
  // and `const PATTERNS = {...}`.
  /* eslint-disable */
  function mulberry32(a){return function(){var t=a+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
  function randn(r){let u=0,v=0;while(u===0)u=r();while(v===0)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
  function hsv(h,s,v){s/=100;v/=100;let f=(n,k=(n+h/60)%6)=>v-v*s*Math.max(Math.min(k,4-k,1),0);return `rgb(${(255*f(5))|0},${(255*f(3))|0},${(255*f(1))|0})`}
  function svgWrap(inner,w,h,viewBox){return `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='${viewBox||`0 0 ${w} ${h}`}' shape-rendering='geometricPrecision'>${inner}</svg>`}
  function noise2D(r,x,y){return (Math.sin(x*12.9898+y*78.233+r()*43758.5453)%1+1)%1}
  function mountainLayers(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,layers=p.layers|0,amp=p.amp,shift=p.shift, hue=p.hue, sat=p.sat, vscale=p.vscale||1;
    let out='';
    for(let i=0;i<layers;i++){
      const t=i/(layers-1||1);
      const yBase = (0.15+t*0.85)*h;
      const a = amp*(1-t*0.6)*vscale;
      let d=`M 0 ${yBase.toFixed(2)}`;
      for(let x=0;x<=w;x+=12){
        const n = (randn(r))*0.5 + Math.sin((x/w)*Math.PI*2*(1+shift) + i*0.8)*0.6;
        const crest = -Math.abs(Math.sin((x/w)*Math.PI*(1.5+shift))) * a*0.9;
        const y=yBase + n*a*0.25 + crest;
        d+=` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      d+=` L ${w} ${h} L 0 ${h} Z`;
      const col=hsv(hue, sat, 80-(t*30));
      const fillOp=(0.12+0.18*(1-t));
      out+=`<path d="${d}" fill="${col}" fill-opacity="${fillOp.toFixed(3)}" stroke="rgba(255,255,255,0.45)" stroke-width="1.2" opacity="${(0.55-0.28*t).toFixed(3)}"/>`;
    }
    return svgWrap(out,w,h);
  }
  function contourLines(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,lines=p.lines|0,freq=p.freq,amp1=p.amp1,amp2=p.amp2,hue=p.hue,sat=p.sat,light=p.light;
    let out='';
    for(let i=0;i<lines;i++){
      const t=i/(lines-1||1);
      const y0=(t*1.1-0.05)*h;
      const a1=amp1*(1-t*0.7), a2=amp2*(0.8+0.4*t);
      let d=`M -20 ${y0.toFixed(2)}`;
      for(let x=-20;x<=w+20;x+=18){
        const y=y0 + Math.sin((x/freq)+i*0.5)*a1 + Math.sin((x/(freq*0.55))+i*0.9)*a2 + (r()-0.5)*2;
        d+=` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      const col=hsv(hue,sat,light+(1-t)*35);
      out+=`<path d="${d}" fill="none" stroke="${col}" stroke-width="1.2" opacity="${(0.65-0.45*t).toFixed(3)}"/>`;
    }
    return svgWrap(out,w,h);
  }
  function polarRings(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,r0=p.r0,rings=p.rings|0,segments=p.segments|0,hue=p.hue;
    const cx=w/2, cy=h/2;
    let out='';
    for(let i=0;i<rings;i++){
      const t=i/(rings-1||1);
      const rr=r0 + t*(Math.min(w,h)/2 - r0);
      let d='';
      for(let s=0;s<=segments;s++){
        const a=(s/segments)*Math.PI*2;
        const wob=(r()-0.5)*rr*0.03*(1-t);
        const x=cx+Math.cos(a)*(rr+wob);
        const y=cy+Math.sin(a)*(rr+wob);
        d += (s===0?`M ${x.toFixed(2)} ${y.toFixed(2)}`:` L ${x.toFixed(2)} ${y.toFixed(2)}`);
      }
      const col=hsv(hue,70,70-(t*20));
      out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${(1.6-0.8*t).toFixed(2)}" opacity="${(0.70-0.55*t).toFixed(3)}"/>`;
    }
    return svgWrap(out,w,h);
  }
  function duneBands(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,bands=p.bands|0,hue=p.hue,sat=p.sat;
    let out='';
    for(let i=0;i<bands;i++){
      const t=i/(bands-1||1);
      const y0=(t*1.1-0.05)*h;
      let d=`M -30 ${y0.toFixed(2)}`;
      for(let x=-30;x<=w+30;x+=18){
        const y=y0 + Math.sin((x/65)+i*0.65)*12 + Math.sin((x/110)+i*0.9)*6 + (r()-0.5)*2.2;
        d+=` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      const col=hsv(hue,sat,78-(t*25));
      out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="1.4" opacity="${(0.70-0.55*t).toFixed(3)}"/>`;
    }
    // NOTE: supportsAngle is handled by the generator using p.angle/p.mode in the original UI; preserve as-is.
    return svgWrap(out,w,h);
  }
  function lowPoly(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,cols=p.cols|0,rows=p.rows|0,size=p.size|0,hue=p.hue;
    let out='';
    for(let y=0;y<rows;y++){
      for(let x=0;x<cols;x++){
        const x0=x*size, y0=y*size;
        const j= (r()-0.5)*size*0.5;
        const pts=[
          [x0+j,y0+j],
          [x0+size+j,y0+j],
          [x0+size+j,y0+size+j],
          [x0+j,y0+size+j]
        ];
        const t=r();
        const col=hsv(hue,50,55+35*t);
        out += `<polygon points="${pts.map(p=>p.map(n=>n.toFixed(1)).join(',')).join(' ')}" fill="${col}" fill-opacity="${(0.35+0.45*t).toFixed(3)}" stroke="rgba(255,255,255,0.08)" />`;
      }
    }
    return svgWrap(out,w,h);
  }
  function layeredNoise(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,layers=p.layers|0,hue=p.hue,sat=p.sat;
    let out='';
    for(let i=0;i<layers;i++){
      const t=i/(layers-1||1);
      const col=hsv(hue,sat,70-(t*25));
      const op=(0.10+0.10*(1-t));
      out += `<rect x="0" y="0" width="${w}" height="${h}" fill="${col}" fill-opacity="${op.toFixed(3)}" />`;
      // stipple-ish noise overlay via many tiny rects
      const dots= Math.floor((w*h)/2200*(1-t));
      for(let d=0; d<dots; d++){
        const x=(r()*w)|0, y=(r()*h)|0;
        const a=(0.05+0.10*r())*(1-t);
        out += `<rect x="${x}" y="${y}" width="1" height="1" fill="rgba(255,255,255,0.65)" opacity="${a.toFixed(3)}"/>`;
      }
    }
    return svgWrap(out,w,h);
  }
  function ridgeField(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,lines=p.lines|0,hue=p.hue;
    let out='';
    for(let i=0;i<lines;i++){
      const t=i/(lines-1||1);
      const y0=(t*1.15-0.08)*h;
      let d=`M -40 ${y0.toFixed(2)}`;
      for(let x=-40;x<=w+40;x+=16){
        const y=y0 + Math.sin((x/58)+i*0.35)*10 + Math.sin((x/120)+i*0.7)*5 + (r()-0.5)*2.0;
        d+=` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      const col=hsv(hue,60,75-(t*35));
      out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="1.1" opacity="${(0.62-0.48*t).toFixed(3)}"/>`;
    }
    return svgWrap(out,w,h);
  }
  function flowMap(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,curves=p.curves|0,hue=p.hue;
    let out='';
    for(let i=0;i<curves;i++){
      const t=i/(curves-1||1);
      let x=r()*w, y=r()*h;
      let d=`M ${x.toFixed(2)} ${y.toFixed(2)}`;
      const steps=50+(r()*40)|0;
      for(let k=0;k<steps;k++){
        const a = Math.sin((x/w)*Math.PI*2*1.2 + (y/h)*Math.PI*2*0.7) + Math.sin((x/w)*Math.PI*2*0.4)*0.6;
        x += Math.cos(a)*6;
        y += Math.sin(a)*4;
        if(x<-40||x>w+40||y<-40||y>h+40) break;
        d += ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      const col=hsv(hue,55,75-(t*25));
      out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="1.05" opacity="${(0.55-0.40*t).toFixed(3)}"/>`;
    }
    return svgWrap(out,w,h);
  }

  const PATTERNS = {
    mountain: {
      label: 'Mountain Layers',
      gen: mountainLayers,
      supportsAngle: false,
      defaults: {w:600,h:260,layers:6,amp:28,shift:1.4,seed:1,hue:220,sat:45,vscale:1},
      controls: [
        ['w','Width',300,900,10],['h','Height',160,480,2],['layers','Layers',1,12,1],
        ['amp','Amplitude',2,80,1],['shift','Shift',0,3,0.05],['hue','Hue',0,360,1],
        ['sat','Saturation %',0,100,1],['vscale','Vertical Scale',0.5,2.0,0.05],['seed','Seed',0,9999,1],
      ]
    },
    contour: {
      label: 'Contour Lines',
      gen: contourLines,
      supportsAngle: false,
      defaults: {w:600,h:260,lines:28,freq:58,amp1:26,amp2:18,seed:2,hue:160,sat:40,light:26},
      controls: [
        ['w','Width',300,900,10],['h','Height',160,480,2],['lines','Lines',4,120,1],
        ['freq','Frequency',10,160,1],['amp1','Amp A',0,80,1],['amp2','Amp B',0,80,1],
        ['hue','Hue',0,360,1],['sat','Saturation %',0,100,1],['light','Base Light %',0,80,1],
        ['seed','Seed',0,9999,1],
      ]
    },
    rings: {
      label: 'Polar Rings',
      gen: polarRings,
      supportsAngle: false,
      defaults: {w:420,h:420,r0:60,rings:14,segments:90,seed:3,hue:100},
      controls: [
        ['w','Width',300,900,10],['h','Height',300,900,10],['r0','Base Radius',10,200,1],
        ['rings','Rings',3,40,1],['segments','Segments',24,240,1],['hue','Hue',0,360,1],
        ['seed','Seed',0,9999,1],
      ]
    },
    dunes: {
      label: 'Dune Bands',
      gen: duneBands,
      supportsAngle: true,
      defaults: {w:600,h:260,bands:16,seed:4,hue:35,sat:60,angle:20,mode:'lean'},
      controls: [
        ['w','Width',300,900,10],['h','Height',160,480,2],['bands','Bands',3,60,1],
        ['hue','Hue',0,360,1],['sat','Saturation %',0,100,1],['seed','Seed',0,9999,1],
      ]
    },
    lowpoly: {
      label: 'Low-Poly Grid',
      gen: lowPoly,
      supportsAngle: false,
      defaults: {w:600,h:260,cols:28,rows:14,size:24,seed:5,hue:200},
      controls: [
        ['w','Width',300,900,10],['h','Height',160,480,2],['cols','Cols',6,80,1],['rows','Rows',4,60,1],['size','Cell Size',8,36,1],
        ['hue','Hue',0,360,1],['seed','Seed',0,9999,1],
      ]
    },
    lnoise: {
      label: 'Layered Noise',
      gen: layeredNoise,
      supportsAngle: false,
      defaults: {w:600,h:260,layers:5,seed:6,hue:180,sat:40},
      controls: [
        ['w','Width',300,900,10],['h','Height',160,480,2],['layers','Layers',1,16,1],
        ['hue','Hue',0,360,1],['sat','Saturation %',0,100,1],['seed','Seed',0,9999,1],
      ]
    },
    ridge: {
      label: 'Terrain Ridge Field',
      gen: ridgeField,
      supportsAngle: true,
      defaults: {w:600,h:260,lines:96,seed:7,hue:200,angle:25,mode:'lean'},
      controls: [
        ['w','Width',300,900,10],['h','Height',160,480,2],['lines','Lines',20,200,1],
        ['hue','Hue',0,360,1],['seed','Seed',0,9999,1],
      ]
    },
    flow: {
      label: 'Organic Flow Map',
      gen: flowMap,
      supportsAngle: true,
      defaults: {w:600,h:260,curves:28,seed:8,hue:190,angle:30,mode:'lean'},
      controls: [
        ['w','Width',300,900,10],['h','Height',160,480,2],['curves','Curves',6,120,1],
        ['hue','Hue',0,360,1],['seed','Seed',0,9999,1],
      ]
    },
  };
  /* eslint-enable */
  // END imported code
  return PATTERNS;
})();

/* ---- from terrain-pattern-generator.html (trimmed before DOM wiring) ---- */
const PATTERNS_B = (() => {
  // BEGIN imported code (generators + PATTERNS)
  /* eslint-disable */
  function mulberry32(a){return function(){var t=a+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
  function hsv(h,s,v){s/=100;v/=100;let f=(n,k=(n+h/60)%6)=>v-v*s*Math.max(Math.min(k,4-k,1),0);return `rgb(${(255*f(5))|0},${(255*f(3))|0},${(255*f(1))|0})`}
  function svgWrap(inner,w,h){return `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}' shape-rendering='geometricPrecision'>${inner}</svg>`}
  function contourFillBands(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,bands=p.bands|0,amp=p.amp,freqA=p.freqA,freqB=p.freqB,h0=p.hue0,h1=p.hue1;
    let out='';
    for(let i=0;i<bands;i++){
      const t=i/(bands-1||1);
      const y0=(t*1.05-0.02)*h;
      const a=amp*(0.65+0.55*(1-t));
      let d=`M -30 ${y0.toFixed(2)}`;
      for(let x=-30;x<=w+30;x+=18){
        const y=y0 + Math.sin((x/freqA)+i*0.5)*a*0.6 + Math.sin((x/freqB)+i*0.9)*a*0.35 + (r()-0.5)*2.0;
        d += ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      d += ` L ${w+40} ${h+40} L -40 ${h+40} Z`;
      const hue=lerp(h0,h1,t);
      const col=hsv(hue,60,65-(t*20));
      out += `<path d="${d}" fill="${col}" fill-opacity="${(0.14+0.10*(1-t)).toFixed(3)}" stroke="rgba(255,255,255,0.16)" stroke-width="1.0" opacity="${(0.90-0.35*t).toFixed(3)}"/>`;
    }
    return svgWrap(out,w,h);
  }
  function flowFieldLines(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,lines=p.lines|0,ampA=p.ampA,ampB=p.ampB,freqA=p.freqA,freqB=p.freqB,hue=p.hue;
    let out='';
    for(let i=0;i<lines;i++){
      const t=i/(lines-1||1);
      const y0=(t*1.12-0.06)*h;
      let d=`M -30 ${y0.toFixed(2)}`;
      for(let x=-30;x<=w+30;x+=16){
        const y=y0 + Math.sin((x/freqA)+i*0.55)*ampA + Math.sin((x/freqB)+i*0.85)*ampB + (r()-0.5)*1.8;
        d += ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      const col=hsv(hue,55,78-(t*35));
      out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="1.2" opacity="${(0.65-0.52*t).toFixed(3)}"/>`;
    }
    return svgWrap(out,w,h);
  }
  function crossBeddedDunes(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,layers=p.layers|0,gap=p.gap,amp=p.amp,pa=p.primaryAngle,ca=p.crossAngle,cop=p.crossOpacity,hue=p.hue,sat=p.sat;
    let out='';
    // primary
    for(let i=0;i<layers;i++){
      const t=i/(layers-1||1);
      const y0=(t*1.1-0.05)*h;
      let d=`M -40 ${y0.toFixed(2)}`;
      for(let x=-40;x<=w+40;x+=18){
        const y=y0 + Math.sin((x/70)+i*0.6)*amp + Math.sin((x/140)+i*0.9)*amp*0.55 + (r()-0.5)*2.0;
        d+=` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      const col=hsv(hue,sat,78-(t*20));
      out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="1.25" opacity="${(0.70-0.55*t).toFixed(3)}" />`;
    }
    // cross
    for(let i=0;i<Math.floor(layers*0.7);i++){
      const t=i/(Math.floor(layers*0.7)-1||1);
      const y0=(t*1.05-0.02)*h;
      let d=`M -40 ${y0.toFixed(2)}`;
      for(let x=-40;x<=w+40;x+=22){
        const y=y0 + Math.sin((x/55)+i*0.85)*amp*0.7 + Math.sin((x/110)+i*0.5)*amp*0.3 + (r()-0.5)*1.8;
        d+=` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      const col=hsv(hue+10,sat,72-(t*18));
      out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="1.05" opacity="${(cop*(0.65-0.45*t)).toFixed(3)}" />`;
    }
    // NOTE: original pattern uses angles in params; keep params in UI.
    return svgWrap(out,w,h);
  }
  function fracturedPolygons(p){
    const r=mulberry32(p.seed|0),cols=p.cols|0,rows=p.rows|0,size=p.size|0,jitter=p.jitter|0,stroke=p.stroke,h0=p.hue0,h1=p.hue1;
    const w=cols*size,h=rows*size;
    let out='';
    for(let y=0;y<rows;y++){
      for(let x=0;x<cols;x++){
        const x0=x*size,y0=y*size;
        const jx=(r()-0.5)*jitter*2, jy=(r()-0.5)*jitter*2;
        const pts=[
          [x0+jx,y0+jy],
          [x0+size+jx,y0+jy],
          [x0+size+jx,y0+size+jy],
          [x0+jx,y0+size+jy]
        ];
        const t=r();
        const hue=lerp(h0,h1,t);
        const col=hsv(hue,55,55+35*t);
        out += `<polygon points="${pts.map(p=>p.map(n=>n.toFixed(1)).join(',')).join(' ')}" fill="${col}" fill-opacity="${(0.30+0.55*t).toFixed(3)}" stroke="rgba(255,255,255,0.14)" stroke-width="${stroke}" />`;
      }
    }
    return svgWrap(out,w,h);
  }
  function stippleDots(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,cols=p.cols|0,rows=p.rows|0,dot=p.dot,density=p.density,contrast=p.contrast,hue=p.hue;
    let out='';
    const stepX=w/cols, stepY=h/rows;
    for(let y=0;y<rows;y++){
      for(let x=0;x<cols;x++){
        const nx=x/(cols-1||1), ny=y/(rows-1||1);
        const n=Math.sin(nx*6.28*1.2 + ny*6.28*0.7) * 0.5 + 0.5;
        const pOn = clamp((n*contrast)*density, 0, 1);
        if(r() < pOn){
          const cx=(x+0.5)*stepX + (r()-0.5)*stepX*0.35;
          const cy=(y+0.5)*stepY + (r()-0.5)*stepY*0.35;
          const col=hsv(hue,55,75-(n*30));
          out += `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(dot*(0.55+0.75*r())).toFixed(2)}" fill="${col}" fill-opacity="${(0.20+0.55*pOn).toFixed(3)}" />`;
        }
      }
    }
    return svgWrap(out,w,h);
  }

  const PATTERNS = {
    contourBands:{
      label:'Contour Fill Bands',
      gen:contourFillBands,
      supportsAngle:false,
      defaults:{w:720,h:320,bands:8,amp:42,freqA:70,freqB:140,hue0:180,hue1:220,seed:1},
      controls:[
        ['w','Width',360,1200,10],['h','Height',160,560,2],['bands','Bands',3,18,1],
        ['amp','Amplitude',2,120,1],['freqA','Freq A',20,200,1],['freqB','Freq B',20,240,1],
        ['hue0','Hue Start',0,360,1],['hue1','Hue End',0,360,1],['seed','Seed',0,9999,1]
      ]
    },
    flowLines:{
      label:'Flow Field Lines',
      gen:flowFieldLines,
      supportsAngle:true,
      defaults:{w:720,h:320,lines:42,ampA:12,ampB:7,freqA:60,freqB:90,hue:195,seed:2,angle:25,mode:'lean'},
      controls:[
        ['w','Width',360,1200,10],['h','Height',160,560,2],['lines','Lines',6,140,1],
        ['ampA','Amp A',0,40,1],['ampB','Amp B',0,40,1],['freqA','Freq A',10,200,1],['freqB','Freq B',10,240,1],
        ['hue','Hue',0,360,1],['seed','Seed',0,9999,1]
      ]
    },
    crossDunes:{
      label:'Cross-Bedded Dunes',
      gen:crossBeddedDunes,
      supportsAngle:true,
      defaults:{w:720,h:320,layers:18,gap:14,amp:10,primaryAngle:20,crossAngle:110,crossOpacity:0.35,hue:35,sat:65,seed:3,mode:'lean',angle:20},
      controls:[
        ['w','Width',360,1200,10],['h','Height',160,560,2],['layers','Layers',4,50,1],['gap','Gap',6,40,1],
        ['amp','Amplitude',2,40,1],['primaryAngle','Primary °',0,180,1],['crossAngle','Cross °',0,180,1],
        ['crossOpacity','Cross Opacity',0.05,0.8,0.05],['hue','Hue',0,360,1],['sat','Saturation %',0,100,1],['seed','Seed',0,9999,1]
      ]
    },
    fractured:{
      label:'Fractured Polygons',
      gen:fracturedPolygons,
      supportsAngle:false,
      defaults:{cols:28,rows:14,size:24,jitter:6,stroke:1,hue0:200,hue1:240,seed:4},
      controls:[
        ['cols','Cols',8,60,1],['rows','Rows',6,40,1],['size','Cell Size',12,48,1],
        ['jitter','Jitter',0,16,1],['stroke','Stroke',0.5,3,0.5],
        ['hue0','Hue Start',0,360,1],['hue1','Hue End',0,360,1],['seed','Seed',0,9999,1]
      ]
    },
    stipple:{
      label:'Stipple Dots',
      gen:stippleDots,
      supportsAngle:false,
      defaults:{w:720,h:320,cols:90,rows:40,dot:2.2,density:0.6,contrast:0.9,hue:200,seed:5},
      controls:[
        ['w','Width',360,1200,10],['h','Height',160,560,2],['cols','Cols',30,160,1],['rows','Rows',20,120,1],
        ['dot','Dot Size',0.5,5,0.1],['density','Density',0.1,1.2,0.05],['contrast','Contrast',0,1.5,0.05],
        ['hue','Hue',0,360,1],['seed','Seed',0,9999,1]
      ]
    }
  };
  /* eslint-enable */
  // END imported code
  return PATTERNS;
})();

/* ---- from terrain-pattern-generator-2.html (trimmed before DOM wiring) ---- */
const PATTERNS_C = (() => {
  // BEGIN imported code (generators + PATTERNS)
  /* eslint-disable */
  function mulberry32(a){return function(){var t=a+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
  function hsv(h,s,v){s/=100;v/=100;let f=(n,k=(n+h/60)%6)=>v-v*s*Math.max(Math.min(k,4-k,1),0);return `rgb(${(255*f(5))|0},${(255*f(3))|0},${(255*f(1))|0})`}
  function svgWrap(inner,w,h){return `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}' shape-rendering='geometricPrecision'>${inner}</svg>`}

  function gradientRidgeFill(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,ridges=p.ridges|0,amp=p.amp,curve=p.curve,hue=p.hue,la=p.lightAngle;
    let out='';
    for(let i=0;i<ridges;i++){
      const t=i/(ridges-1||1);
      const y0=(t*1.12-0.06)*h;
      let d=`M -40 ${y0.toFixed(2)}`;
      for(let x=-40;x<=w+40;x+=14){
        const y=y0 + Math.sin((x/curve)+i*0.45)*amp + Math.sin((x/(curve*0.55))+i*0.75)*amp*0.55 + (r()-0.5)*2.0;
        d+=` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      const col=hsv(hue,55,80-(t*35));
      out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${(1.6-0.8*t).toFixed(2)}" opacity="${(0.70-0.55*t).toFixed(3)}"/>`;
    }
    return svgWrap(out,w,h);
  }

  function noiseIslands(p){
    // Uses feTurbulence approach in original prototype; keep as-is (SVG filters)
    const w=p.w,h=p.h,freq=p.freq,oct=p.octaves|0,seed=p.seed|0,th=p.threshold,con=p.contrast,landHue=p.landHue,waterHue=p.waterHue,coast=p.coastRoughness;
    const id = `n${seed}_${Math.floor(freq*10000)}_${oct}`;
    const land=hsv(landHue,60,55);
    const water=hsv(waterHue,65,40);
    const inner = `
      <defs>
        <filter id="${id}">
          <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${oct}" seed="${seed}" />
          <feColorMatrix type="matrix" values="
            ${con} 0 0 0 0
            0 ${con} 0 0 0
            0 0 ${con} 0 0
            0 0 0 1 0" />
        </filter>
        <mask id="${id}m">
          <rect width="${w}" height="${h}" fill="white" filter="url(#${id})"/>
        </mask>
      </defs>
      <rect width="${w}" height="${h}" fill="${water}" opacity="0.35"/>
      <rect width="${w}" height="${h}" fill="${land}" mask="url(#${id}m)" opacity="0.40"/>
    `;
    return svgWrap(inner,w,h);
  }

  function craterField(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,count=p.count|0,rad0=p.rad0,rad1=p.rad1,hue=p.hue;
    let out='';
    for(let i=0;i<count;i++){
      const t=r();
      const rr=lerp(rad0,rad1,t);
      const x=r()*w, y=r()*h;
      const col=hsv(hue,40,70-(t*30));
      out += `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${rr.toFixed(2)}" fill="none" stroke="${col}" stroke-width="${(1.2-0.6*t).toFixed(2)}" opacity="${(0.35+0.35*(1-t)).toFixed(3)}" />`;
      out += `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${(rr*0.55).toFixed(2)}" fill="rgba(255,255,255,0.10)" opacity="${(0.10+0.18*(1-t)).toFixed(3)}" />`;
    }
    return svgWrap(out,w,h);
  }

  function erosionLines(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,lines=p.lines|0,step=p.step,turn=p.turn,hue=p.hue;
    let out='';
    for(let i=0;i<lines;i++){
      let x=r()*w, y=r()*h;
      let a=r()*Math.PI*2;
      let d=`M ${x.toFixed(2)} ${y.toFixed(2)}`;
      const it=200+(r()*200)|0;
      for(let k=0;k<it;k++){
        a += (r()-0.5)*turn;
        x += Math.cos(a)*step;
        y += Math.sin(a)*step;
        if(x<-30||x>w+30||y<-30||y>h+30) break;
        d += ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
      }
      const t=i/(lines-1||1);
      const col=hsv(hue,55,78-(t*30));
      out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${(1.1-0.5*t).toFixed(2)}" opacity="${(0.55-0.40*t).toFixed(3)}"/>`;
    }
    return svgWrap(out,w,h);
  }

  function hexTopo(p){
    const r=mulberry32(p.seed|0),w=p.w,h=p.h,size=p.size,stroke=p.stroke,hue=p.hue;
    const dx=size*1.5, dy=Math.sqrt(3)*size;
    let out='';
    for(let y=-dy;y<h+dy;y+=dy){
      for(let x=-dx;x<w+dx;x+=dx){
        const xo = x + ((Math.floor(y/dy)%2)?dx*0.5:0);
        const cx=xo, cy=y;
        const pts=[];
        for(let i=0;i<6;i++){
          const a=Math.PI/3*i + Math.PI/6;
          pts.push([cx+Math.cos(a)*size, cy+Math.sin(a)*size]);
        }
        const t=r();
        const col=hsv(hue,45,55+30*t);
        out += `<polygon points="${pts.map(p=>p.map(n=>n.toFixed(1)).join(',')).join(' ')}" fill="${col}" fill-opacity="${(0.12+0.25*t).toFixed(3)}" stroke="rgba(255,255,255,0.18)" stroke-width="${stroke}" />`;
      }
    }
    return svgWrap(out,w,h);
  }

  const PATTERNS={
    gradRidge:{
      label:'Gradient Ridge Fill',
      gen:gradientRidgeFill,
      supportsAngle:true,
      defaults:{w:720,h:320,ridges:24,amp:16,curve:70,hue:210,lightAngle:35,seed:1,angle:25,mode:'lean'},
      controls:[
        ['w','Width',360,1200,10],['h','Height',160,560,2],['ridges','Ridges',6,60,1],
        ['amp','Amplitude',2,40,1],['curve','Curve Scale',30,140,1],['hue','Hue',0,360,1],
        ['lightAngle','Light Angle °',0,180,1],['seed','Seed',0,9999,1]
      ]
    },
    islands:{
      label:'Noise Islands (feTurbulence)',
      gen:noiseIslands,
      supportsAngle:false,
      defaults:{w:720,h:320,freq:0.008,octaves:4,seed:2,threshold:0.52,contrast:0.9,landHue:120,waterHue:205,coastRoughness:0},
      controls:[
        ['w','Width',360,1200,10],['h','Height',160,560,2],
        ['freq','Base Freq',0.002,0.03,0.001],['octaves','Octaves',1,8,1],['threshold','Threshold',0.05,0.95,0.01],
        ['contrast','Contrast',0.2,1.6,0.05],['landHue','Land Hue',0,360,1],['waterHue','Water Hue',0,360,1],
        ['coastRoughness','Coast Rough',0,1.5,0.05],['seed','Seed',0,9999,1]
      ]
    },
    craters:{
      label:'Crater Field',
      gen:craterField,
      supportsAngle:false,
      defaults:{w:720,h:320,count:55,rad0:6,rad1:42,hue:35,seed:3},
      controls:[
        ['w','Width',360,1200,10],['h','Height',160,560,2],['count','Count',10,180,1],
        ['rad0','Min Radius',2,20,1],['rad1','Max Radius',10,90,1],['hue','Hue',0,360,1],
        ['seed','Seed',0,9999,1]
      ]
    },
    erosion:{
      label:'Erosion Lines',
      gen:erosionLines,
      supportsAngle:true,
      defaults:{w:720,h:320,lines:36,step:6,turn:0.45,hue:205,seed:4,angle:25,mode:'lean'},
      controls:[
        ['w','Width',360,1200,10],['h','Height',160,560,2],['lines','Lines',6,120,1],
        ['step','Step',2,14,1],['turn','Turn',0.05,1.2,0.05],['hue','Hue',0,360,1],
        ['seed','Seed',0,9999,1]
      ]
    },
    hex:{
      label:'Hex Topo Tiles',
      gen:hexTopo,
      supportsAngle:false,
      defaults:{w:720,h:320,size:18,stroke:1,hue:230,seed:5},
      controls:[
        ['w','Width',360,1200,10],['h','Height',160,560,2],['size','Hex Size',8,40,1],
        ['stroke','Stroke',0.5,3,0.5],['hue','Hue',0,360,1],['seed','Seed',0,9999,1]
      ]
    }
  };
  /* eslint-enable */
  // END imported code
  return PATTERNS;
})();

/* ===========================
   Merge patterns (handle name collisions safely)
=========================== */
function mergePatterns(...objs){
  const out = {};
  for(const obj of objs){
    for(const [k,v] of Object.entries(obj)){
      if(!out[k]) out[k]=v;
      else out[`${k}_2`]=v;
    }
  }
  return out;
}

const PATTERNS_ALL = mergePatterns(PATTERNS_A, PATTERNS_B, PATTERNS_C);

/* ===========================
   patterns/registry metadata + adapters
=========================== */
const PATTERN_META = {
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

function getPatternMeta(key){
  return PATTERN_META[key] || {patternKind:"fills", density:{mult:[], inv:[]}, color:{hue:[], sat:[]}, organic:[], stroke:[]};
}

function getControlRange(patternKey, key){
  const P = PATTERNS_ALL[patternKey];
  if(!P || !P.controls) return null;
  const hit = P.controls.find(c=>c[0]===key);
  if(!hit) return null;
  return {min: hit[2], max: hit[3]};
}

function clampToControl(patternKey, key, val){
  const r = getControlRange(patternKey, key);
  if(!r) return val;
  return clamp(val, r.min, r.max);
}

function applyParamMultiplier(patternKey, params, key, mult){
  if(typeof params[key] !== "number") return;
  const next = params[key] * mult;
  params[key] = clampToControl(patternKey, key, next);
}

function getPaletteHues(paletteKey){
  const pal = PALETTES[paletteKey] || PALETTES.night;
  return {
    base: hexToHue(pal.base),
    mid: hexToHue(pal.mid),
    hi: hexToHue(pal.hi),
    stroke: hexToHue(pal.stroke)
  };
}

function applyThemeAdapter(patternKey, params, paletteKey, syncMode){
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

function applyGlobalMappings(patternKey, params, knobs){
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

function applySteepnessDensity(patternKey, params, mode, strength, steepness){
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

function applyGlobalUnderlayOpacity(opacity, knobs){
  if(!knobs.autoMap) return opacity;
  const boost = lerp(0.75, 1.1, clamp(knobs.intensity ?? 0.6, 0, 1));
  return clamp(opacity * boost, 0, 1);
}

function applyBusyHeuristics({profileStyle, patternKey, underlayOpacity, blendMode, autoBusy}){
  if(!autoBusy) return {underlayOpacity, blendMode, note:""};
  void profileStyle;
  void patternKey;
  return {underlayOpacity, blendMode, note:""};
}

/* ===========================
   App state
=========================== */
const state = {
  gpx: { profile:null, stats:null, filename:null },
  profile: {
    width: +el("w").value, height:+el("h").value, padding:+el("pad").value,
    smooth: el("smooth").checked, smoothWindow:+el("smoothWin").value,
    maxPts:+el("maxPts").value, grid: el("grid").checked,
    style: el("style").value, palette: el("palette").value,
    lightAngle:+el("lightAngle").value, exag:+el("exag").value, baseBright:+el("baseBright").value,
    animLight: el("animLight").checked
  },
  pattern: {
    enabled: el("underlayOn").checked,
    opacity: +el("underlayOpacity").value,
    key: null,
    params: {}
  },
  dbg: { show:false },
  raf: { id:null, last:0 },
  lastSvg: "",
  lastSize: {w:0, h:0}
};

/* ===========================
   UI: pattern select + controls
=========================== */
function initPatternSelect(){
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

function setPatternDefaults(key){
  const P = PATTERNS_ALL[key];
  if(!P) return;
  state.pattern.key = key;
  state.pattern.params = {...P.defaults};
  // angle/mode UI mirrors patterns that support angle
  el("angle").value = P.supportsAngle ? (state.pattern.params.angle ?? 25) : 0;
  el("dirMode").value = P.supportsAngle ? (state.pattern.params.mode ?? "lean") : "lean";
}

function renderPatternControls(){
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

function bindRangePair(rangeId, numId){
  const range = el(rangeId);
  const num = el(numId);
  if(!range || !num) return;
  const sync = (src, dst)=>{ dst.value = src.value; };
  range.addEventListener("input", ()=>sync(range, num));
  num.addEventListener("input", ()=>sync(num, range));
}

function updateStyleConditionalUI(){
  const style = el("style").value;
  el("shadedBox").style.display = (style==="shaded") ? "block" : "none";
  const warpMode = el("modWarpMode").value;
  el("modWarpStrength").disabled = (warpMode === "none");
  el("modWarpQuality").disabled = (warpMode !== "follow");
  const transparent = el("pngMode").value === "transparent";
  el("pngBg").disabled = transparent;
}

/* ===========================
   compose/svg
=========================== */
function wrapWithMasks(inner, maskIds){
  let out = inner;
  for(const id of maskIds){
    if(id) out = `<g mask="url(#${id})">${out}</g>`;
  }
  return out;
}

function composeSVG({
  geom,
  paletteKey,
  defsId,
  gridOn,
  profileStyle,
  styleParams,
  underlay,
  transparentBg,
  modulation,
  boundary,
  artDirection,
  statsBox,
  svgSize,
  bgColor
}){
  const clipId = `clip-${defsId}`;
  const {defs: profDefs, fill: profFill} = renderProfileFill(geom, profileStyle, paletteKey, styleParams, defsId, artDirection);
  const {defs: strokeDefs, stroke: profStroke} = renderProfileStroke(geom, paletteKey, artDirection, boundary, defsId, styleParams.profileOpacity);
  const grid = gridOn ? renderGrid(geom) : "";
  const totalHeight = svgSize?.h || geom.viewBox.h;

  let underlayDefs = "";
  let underlayGroup = "";
  if(underlay.enabled && underlay.patternKey){
    const P = PATTERNS_ALL[underlay.patternKey];
    if(P){
      const fullSvg = P.gen(underlay.patternParams);
      let inner = stripOuterSvg(fullSvg);
      if(underlay.forceOpaque) inner = forceOpaqueSvg(inner);
      let content = "";
      if(underlay.warp.mode === "follow" && underlay.warp.strength > 0){
        const warp = buildWarpedPattern({
          geom,
          defsId,
          inner,
          strength: underlay.warp.strength,
          stripCount: underlay.warp.quality
        });
        underlayDefs += warp.defs;
        content = warp.content;
      }else{
        content = `<g transform="translate(${geom.plot.left.toFixed(2)} ${geom.plot.top.toFixed(2)})">${inner}</g>`;
      }

      const opacityMask = buildOpacityMaskDef(geom, defsId, modulation.opacityMode, modulation.opacityStrength, modulation.opacityCurve);
      const featherMask = (boundary.mode === "feather")
        ? buildFeatherMaskDef(geom, defsId, boundary.amount, boundary.strength)
        : {defs:"", maskId:""};

      underlayDefs += opacityMask.defs + featherMask.defs;
      const masked = wrapWithMasks(content, [opacityMask.maskId, featherMask.maskId]);
      const blendStyle = underlay.blendMode !== "normal" ? ` style="mix-blend-mode:${underlay.blendMode}"` : "";
      underlayGroup = `<g clip-path="url(#${clipId})" opacity="${underlay.opacity.toFixed(3)}"${blendStyle}>${masked}</g>`;
    }
  }

  const bgFill = bgColor || "rgba(255,255,255,0.02)";
  const bg = transparentBg ? "" : `<rect x="0" y="0" width="${geom.viewBox.w}" height="${totalHeight}" fill="${bgFill}" data-role="bg" />`;

  let statsGroup = "";
  if(statsBox && statsBox.enabled && statsBox.stats){
    const y = geom.viewBox.h + STATS_BOX.gap;
    statsGroup = renderStatsBox({geom, stats: statsBox.stats, paletteKey, y});
  }

  const defs = `
    <clipPath id="${clipId}">
      <path d="${geom.areaPathD}"></path>
    </clipPath>
    ${profDefs}
    ${strokeDefs}
    ${underlayDefs}
  `;

  const layers = [];
  if(bg) layers.push(bg);
  if(underlay.position === "behind"){
    layers.push(underlayGroup);
    layers.push(profFill);
    layers.push(profStroke);
  }else if(underlay.position === "between"){
    layers.push(profFill);
    layers.push(underlayGroup);
    layers.push(profStroke);
  }else{
    layers.push(profFill);
    layers.push(profStroke);
    layers.push(underlayGroup);
  }
  layers.push(grid);
  if(statsGroup) layers.push(statsGroup);

  // IMPORTANT for overflow fix: preview uses CSS sizing, so we omit width/height attrs here.
  // For export we add explicit width/height later.
  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${geom.viewBox.w} ${totalHeight}" preserveAspectRatio="xMidYMid meet">
      <defs>${defs}</defs>
      ${layers.join("")}
    </svg>
  `.trim();
}

function stableDefsId(){
  const s = [
    state.pattern.key,
    JSON.stringify(state.pattern.params),
    el("style").value, el("palette").value,
    el("profileOpacity").value,
    el("w").value, el("h").value,
    el("underlayPos").value, el("underlayBlend").value, el("paletteSync").value,
    el("underlayOpaque").checked,
    el("modOpacityMode").value, el("modOpacityStrength").value, el("modOpacityCurve").value,
    el("modDensityMode").value, el("modDensityStrength").value,
    el("modWarpMode").value, el("modWarpStrength").value, el("modWarpQuality").value,
    el("boundaryMode").value, el("boundaryAmount").value, el("boundaryStrength").value,
    el("topoIntensity").value, el("topoLineWeight").value, el("topoOrganic").value, el("autoMap").checked
  ].join("|");
  return stableHashHex(s);
}

let renderQueued=false;
function scheduleRender(){
  if(renderQueued) return;
  renderQueued=true;
  requestAnimationFrame(()=>{ renderQueued=false; render(); });
}

function readArtDirection(){
  return {
    autoMap: !!el("autoMap").checked,
    intensity: clamp(+el("topoIntensity").value, 0, 1),
    lineWeight: clamp(+el("topoLineWeight").value, 0, 1),
    organic: clamp(+el("topoOrganic").value, 0, 1)
  };
}

function buildRenderContext(){
  const width = +el("w").value|0;
  const height = +el("h").value|0;
  const padding = +el("pad").value|0;
  const smooth = !!el("smooth").checked;
  const smoothWindow = +el("smoothWin").value|0;
  const maxPts = Math.max(200, +el("maxPts").value|0);
  const statsEnabled = !!el("statsBox").checked;

  const gridOn = !!el("grid").checked;
  const profileStyle = el("style").value;
  const paletteKey = el("palette").value;

  const profileOpacity = clamp(+el("profileOpacity").value, 0, 3);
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

  const transparentBg = el("pngMode").value === "transparent";
  const pngBg = (el("pngBg").value || "#0b1020").trim();

  const artDirection = readArtDirection();

  const prof = downsample(state.gpx.profile, maxPts);
  const geom = buildProfileGeometry({points: prof, width, height, padding, smooth, smoothWindow});
  const profileMetrics = computeProfileMetrics(geom);
  const statsBox = {
    enabled: statsEnabled && !!state.gpx.stats,
    stats: state.gpx.stats
  };
  const extraHeight = statsBox.enabled ? (STATS_BOX.height + STATS_BOX.gap) : 0;
  const svgSize = {w: width, h: height + extraHeight};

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
    styleParams: {lightAngle, exag, baseBright, profileOpacity},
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
    statsBox,
    svgSize,
    bgColor: pngBg,
    transparentBg,
    profileStyleAnim: {animLight},
    busyNote
  };
}

function render(){
  const host = el("svgHost");
  if(!state.gpx.profile){
    host.innerHTML = `<div class="muted">Upload a GPX file to render.</div>`;
    state.lastSvg = "";
    if(state.dbg.show) el("dbg").textContent = "";
    const note = el("autoNote");
    if(note){
      note.textContent = "";
      note.style.display = "none";
    }
    return;
  }

  const ctx = buildRenderContext();

  const svg = composeSVG({
    geom: ctx.geom,
    paletteKey: ctx.paletteKey,
    defsId: ctx.defsId,
    gridOn: ctx.gridOn,
    profileStyle: ctx.profileStyle,
    styleParams: ctx.styleParams,
    underlay: ctx.underlay,
    transparentBg: ctx.transparentBg,
    modulation: ctx.modulation,
    boundary: ctx.boundary,
    artDirection: ctx.artDirection,
    statsBox: ctx.statsBox,
    svgSize: ctx.svgSize,
    bgColor: ctx.bgColor
  });

  // For preview: keep responsive (no width/height attrs).
  host.innerHTML = svg;
  state.lastSvg = svg;
  state.lastSize = ctx.svgSize;

  if(state.dbg.show) el("dbg").textContent = svg;

  if(ctx.profileStyle==="shaded" && ctx.profileStyleAnim.animLight) startLightAnim();
  else stopLightAnim();

  const note = el("autoNote");
  if(note){
    note.textContent = ctx.busyNote || "";
    note.style.display = ctx.busyNote ? "block" : "none";
  }
}

/* ===========================
   Shaded relief animation
=========================== */
function startLightAnim(){
  if(state.raf.id) return;
  state.raf.last = performance.now();
  const tick = (t)=>{
    state.raf.id = requestAnimationFrame(tick);
    const dt = t - state.raf.last;
    state.raf.last = t;
    const v = (+el("lightAngle").value||0) + dt*0.015;
    el("lightAngle").value = (v%360).toFixed(0);
    scheduleRender();
  };
  state.raf.id = requestAnimationFrame(tick);
}
function stopLightAnim(){
  if(!state.raf.id) return;
  cancelAnimationFrame(state.raf.id);
  state.raf.id = null;
}

/* ===========================
   GPX KPIs + errors
=========================== */
function setKpis(show, stats){
  const k = el("kpis");
  k.style.display = show ? "flex" : "none";
  if(!show) return;
  el("kpiDist").textContent = stats.totalKm.toFixed(2) + " km";
  el("kpiMin").textContent = Math.round(stats.minEle) + " m";
  el("kpiMax").textContent = Math.round(stats.maxEle) + " m";
  el("kpiPts").textContent = String(stats.count);
}
function showErr(msg){
  const e = el("gpxErr");
  if(!msg){ e.style.display="none"; e.textContent=""; }
  else { e.style.display="block"; e.textContent=msg; }
}

/* ===========================
   export/svg_png
=========================== */
function getExportSvgText(){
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

async function copySvg(){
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

function downloadSvg(){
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

async function downloadPng(){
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

/* ===========================
   Events
=========================== */
function bind(){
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

  ["w","h","pad","grid","smooth","smoothWin","maxPts","statsBox","style","palette","lightAngle","exag","baseBright","animLight",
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

/* ===========================
   Init
=========================== */
(function init(){
  updateStyleConditionalUI();
  initPatternSelect();
  bind();
  bindRangePair("profileOpacity", "profileOpacityNum");
  bindRangePair("topoIntensity", "topoIntensityNum");
  bindRangePair("topoLineWeight", "topoLineWeightNum");
  bindRangePair("topoOrganic", "topoOrganicNum");
  render();
})();
