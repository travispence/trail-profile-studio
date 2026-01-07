import { clamp, lerp, rad, scaleOpacity } from "./utils.js";
import { PALETTES } from "./palettes.js";

export function renderProfileFill(geom, styleKey, paletteKey, styleParams, defsId, art){
  const pal = PALETTES[paletteKey] || PALETTES.night;
  const useAuto = !!(art && art.autoMap);
  const intensity = useAuto ? clamp(art.intensity ?? 0.6, 0, 1) : 0.6;
  const lineWeight = useAuto ? clamp(art.lineWeight ?? 0.5, 0, 1) : 0.5;
  const opScale = useAuto ? lerp(0.7, 1.2, intensity) : 1;
  const lineWeightMult = useAuto ? lerp(0.7, 1.6, lineWeight) : 1;
  const opacityMult = clamp(+styleParams.profileOpacity ?? 1, 0, 3);
  const fillOpacity = clamp(+styleParams.fillOpacity ?? 1, 0, 1);

  if(styleKey === "solid"){
    const op = scaleOpacity(0.35 * opScale * fillOpacity, opacityMult);
    return { defs:"", fill:`<path d="${geom.areaPathD}" fill="${pal.fillGradient?.[0] || pal.mid}" opacity="${op.toFixed(3)}"/>` };
  }

  if(styleKey === "transparent"){
    return { defs:"", fill:"" };
  }

  if(styleKey === "gradient"){
    const gid = `grad-${defsId}`;
    const o0 = scaleOpacity(0.55 * fillOpacity, opacityMult);
    const o1 = scaleOpacity(0.35 * fillOpacity, opacityMult);
    const o2 = scaleOpacity(0.18 * fillOpacity, opacityMult);
    const g0 = pal.fillGradient?.[0] || pal.hi;
    const g1 = pal.fillGradient?.[1] || pal.base;
    const defs = `
      <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${g0}" stop-opacity="${o0.toFixed(3)}" />
        <stop offset="70%" stop-color="${pal.fillGradient?.[0] || pal.mid}" stop-opacity="${o1.toFixed(3)}" />
        <stop offset="100%" stop-color="${g1}" stop-opacity="${o2.toFixed(3)}" />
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
    const fillBase = `<path d="${geom.areaPathD}" fill="${pal.fillGradient?.[0] || pal.mid}" opacity="${scaleOpacity(0.30 * opScale * fillOpacity, opacityMult).toFixed(3)}"/>`;
    const overlay = `<g clip-path="url(#clip-${defsId})">${strips.join("")}</g>`;
    return { defs:"", fill:`<g>${fillBase}${overlay}</g>` };
  }

  return { defs:"", fill:`<path d="${geom.areaPathD}" fill="${pal.fillGradient?.[0] || pal.mid}" opacity="0.35"/>` };
}
