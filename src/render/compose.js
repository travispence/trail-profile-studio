import { el } from "../ui/dom.js";
import { state } from "../state.js";
import { PATTERNS_ALL } from "../patterns/registry.js";
import { renderProfileFill } from "../core/profileFill.js";
import { renderGrid, renderHeader, renderProfileStroke, renderStatsBox } from "../core/grid.js";
import { buildOpacityMaskDef, buildWarpedPattern } from "../core/modulation.js";
import { buildFeatherMaskDef } from "../core/boundary.js";
import { forceOpaqueSvg, stableHashHex, stripOuterSvg, STATS_DEFAULTS } from "../core/utils.js";

export function wrapWithMasks(inner, maskIds){
  let out = inner;
  for(const id of maskIds){
    if(id) out = `<g mask="url(#${id})">${out}</g>`;
  }
  return out;
}

export function composeSVG({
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
  header,
  statsBox,
  svgSize,
  bgColor
}){
  const clipId = `clip-${defsId}`;
  const {defs: profDefs, fill: profFill} = renderProfileFill(geom, profileStyle, paletteKey, styleParams, defsId, artDirection);
  const {defs: strokeDefs, stroke: profStroke} = renderProfileStroke(geom, paletteKey, artDirection, boundary, defsId, styleParams.profileOpacity);
  const grid = gridOn ? renderGrid(geom) : "";
  const totalHeight = svgSize?.h || geom.viewBox.h;
  const headerGroup = header?.enabled
    ? renderHeader({
      width: geom.viewBox.w,
      paletteKey,
      profileStyle,
      header: header.settings,
      y: 0,
      height: header.height
    })
    : "";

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
    const y = geom.viewBox.h + (statsBox.settings?.gap || STATS_DEFAULTS.gap);
    statsGroup = renderStatsBox({
      geom,
      stats: statsBox.stats,
      paletteKey,
      y,
      layout: statsBox.layout,
      settings: statsBox.settings,
      height: statsBox.height
    });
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
  if(headerGroup) layers.push(headerGroup);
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

export function stableDefsId(){
  const s = [
    state.pattern.key,
    JSON.stringify(state.pattern.params),
    el("style").value, el("palette").value,
    el("profileOpacity").value,
    el("w").value, el("h").value,
    el("statsLayout").value, el("statsGap").value, el("statsPadX").value, el("statsPadY").value,
    el("statsLabelSize").value, el("statsSecondarySize").value, el("statsPrimarySize").value, el("statsColGap").value, el("statsRowGap").value,
    el("headerOn").checked, el("headerTitle").value, el("headerSubtitle").value,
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
