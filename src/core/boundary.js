import { clamp, scaleOpacity } from "./utils.js";
import { PALETTES } from "./palettes.js";

export function renderBoundaryTreatment(geom, paletteKey, boundary, baseWidth, defsId, opacityMult){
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

export function buildFeatherMaskDef(geom, defsId, amount, strength){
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
