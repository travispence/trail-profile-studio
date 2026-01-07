export function smoothSeries(points, win){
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

export function buildQuadraticPathD(pts){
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

export function buildLinearPathD(pts){
  if(!pts.length) return "";
  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for(let i=1;i<pts.length;i++){
    d += ` L ${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)}`;
  }
  return d;
}

export function buildProfileGeometry({points, width, height, padding, smooth, smoothWindow, offsetY=0, interpolation="cubic", exaggeration=1, manualScale=null}){
  const pad = Math.max(0, padding|0);
  const left = pad, right = width - pad, top = pad + offsetY, bottom = height - pad + offsetY;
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
  if(manualScale && Number.isFinite(manualScale.min) && Number.isFinite(manualScale.max) && manualScale.max > manualScale.min){
    minEle = manualScale.min;
    maxEle = manualScale.max;
  }
  if(!Number.isFinite(minEle) || !Number.isFinite(maxEle) || maxEle<=minEle){
    maxEle = minEle + 1;
  }

  const src = smooth ? smoothSeries(points, smoothWindow) : points;

  const pts = src.map(p=>{
    const x = left + (totalKm ? (p.km/totalKm) : 0) * plotW;
    const t = (p.ele - minEle) / (maxEle - minEle);
    const tEx = exaggeration !== 1 ? Math.max(0, Math.min(1, 0.5 + (t - 0.5) * exaggeration)) : t;
    const y = bottom - tEx * plotH;
    return [x,y];
  });

  const baselineY = bottom;
  const strokePathD = interpolation === "linear" ? buildLinearPathD(pts) : buildQuadraticPathD(pts);
  const areaPathD = strokePathD + ` L ${pts[pts.length-1][0].toFixed(2)} ${baselineY.toFixed(2)} L ${pts[0][0].toFixed(2)} ${baselineY.toFixed(2)} Z`;

  return {
    viewBox:{w:width,h:height + offsetY},
    plot:{left,right,top,bottom,w:plotW,h:plotH},
    baselineY,
    strokePathD,
    areaPathD,
    pts,
    minEle, maxEle, totalKm
  };
}
