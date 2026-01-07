import { clamp, lerp, scaleOpacity, niceStep } from "./utils.js";
import { PALETTES } from "./palettes.js";
import { buildStatsGroups, statsLineMetrics } from "./geometry.js";
import { renderBoundaryTreatment } from "./boundary.js";

const TICK_COUNTS = { sparse: 4, normal: 6, dense: 10 };

export function renderGrid(geom, options = {}){
  const {
    paletteKey = "night",
    gridMode,
    mode,
    tickDensity = "normal",
    distanceLabels = true,
    units = {distanceUnit:"km", distanceFactor:1, elevationUnit:"m", elevationFactor:1}
  } = options;
  const resolvedMode = gridMode || mode || "light";
  if(resolvedMode === "none") return "";
  const {plot, minEle, maxEle, totalKm} = geom;
  const pal = PALETTES[paletteKey] || PALETTES.night;
  const range = maxEle - minEle;
  const tickTarget = TICK_COUNTS[tickDensity] || 6;
  const elevFactor = units.elevationFactor || 1;
  const distFactor = units.distanceFactor || 1;
  const displayMin = minEle * elevFactor;
  const displayMax = maxEle * elevFactor;
  const displayRange = displayMax - displayMin;
  const step = niceStep(displayRange, tickTarget);
  const y0 = Math.floor(displayMin/step)*step;
  const lines = [];
  const yLabelX = plot.left - 8;
  const xLabelY = plot.bottom + (geom.labelPadY ?? 20);
  const labelFill = pal.text || "rgba(255,255,255,.8)";
  const labelStroke = "rgba(0,0,0,.55)";
  const labelStrokeW = 2.2;
  const labelSize = 13;
  const gridOpacity = resolvedMode === "full" ? 1 : 0.6;
  const gridStroke = pal.grid || "rgba(255,255,255,.08)";
  for(let v=y0; v<=displayMax+step*0.5; v+=step){
    const t = (v - displayMin)/displayRange;
    const y = plot.bottom - t*plot.h;
    lines.push(`<line x1="${plot.left}" y1="${y.toFixed(2)}" x2="${plot.right}" y2="${y.toFixed(2)}" stroke="${gridStroke}" opacity="${gridOpacity}" />`);
    lines.push(`<text x="${yLabelX.toFixed(2)}" y="${(y+4).toFixed(2)}" text-anchor="end" font-size="${labelSize}" font-weight="700" fill="${labelFill}" stroke="${labelStroke}" stroke-width="${labelStrokeW}" paint-order="stroke">${Math.round(v)}</text>`);
  }
  const displayTotal = totalKm * distFactor;
  const distStep = Math.max(distFactor * 0.5, niceStep(displayTotal, tickTarget));
  for(let k=0;k<=displayTotal+distStep*0.5;k+=distStep){
    const x = plot.left + (displayTotal ? (k/displayTotal) : 0) * plot.w;
    lines.push(`<line x1="${x.toFixed(2)}" y1="${plot.top}" x2="${x.toFixed(2)}" y2="${plot.bottom}" stroke="${gridStroke}" opacity="${gridOpacity * 0.7}" />`);
    if(distanceLabels){
      const nearLeft = (x - plot.left) < 18;
      const nearRight = (plot.right - x) < 18;
      const anchor = nearLeft ? "start" : (nearRight ? "end" : "middle");
      const xPos = nearLeft ? (plot.left + 6) : (nearRight ? (plot.right - 6) : x);
      lines.push(`<text x="${xPos.toFixed(2)}" y="${xLabelY.toFixed(2)}" text-anchor="${anchor}" font-size="${labelSize}" font-weight="700" fill="${labelFill}" stroke="${labelStroke}" stroke-width="${labelStrokeW}" paint-order="stroke">${k.toFixed(1)} ${units.distanceUnit}</text>`);
    }
  }
  lines.push(`<rect x="${plot.left}" y="${plot.top}" width="${plot.w}" height="${plot.h}" fill="none" stroke="${gridStroke}" opacity="${gridOpacity}" />`);
  return `<g>${lines.join("")}</g>`;
}

export function renderStatsBox({geom, stats, paletteKey, y, layout, settings, height, units}){
  if(!stats) return "";
  const pal = PALETTES[paletteKey] || PALETTES.night;
  const h = height;
  const {padX, padY, colGap, rowGap, radius, labelSize, secondarySize, primarySize} = settings;
  const {lineGap} = statsLineMetrics(settings);
  const groups = buildStatsGroups(stats, units);
  const bg = `<rect x="0" y="${y.toFixed(2)}" width="${geom.viewBox.w}" height="${h}" rx="${radius}" fill="rgba(255,255,255,0.035)" />`;
  const labelFill = "rgba(255,255,255,.5)";
  const secondaryFill = pal.text || "rgba(255,255,255,.7)";
  const primaryFill = pal.line || pal.stroke;
  const labelStyle = `font-size="${labelSize}" letter-spacing="1.2" fill="${labelFill}"`;
  const secondaryStyle = `font-size="${secondarySize}" font-weight="500" fill="${secondaryFill}" font-variant-numeric="tabular-nums"`;
  const primaryStyle = `font-size="${primarySize}" font-weight="600" fill="${primaryFill}" font-variant-numeric="tabular-nums"`;

  const renderSummary = ()=>{
    const innerW = geom.viewBox.w - padX * 2;
    const colW = (innerW - colGap * 2) / 3;
    const yLabel = y + padY + labelSize;
    const cols = [
      {x: padX, group: groups.distance},
      {x: padX + colW + colGap, group: groups.elevation},
      {x: padX + (colW + colGap) * 2, group: groups.climb}
    ];
    return cols.map((col, i)=>{
      const g = col.group;
      const label = `<text x="${col.x.toFixed(2)}" y="${yLabel.toFixed(2)}" ${labelStyle}>${g.label.toUpperCase()}</text>`;
      if(i === 0){
        const yValue = yLabel + lineGap + primarySize;
        return `${label}<text x="${col.x.toFixed(2)}" y="${yValue.toFixed(2)}" ${primaryStyle}>${g.primary}</text>`;
      }
      if(i === 1){
        const yValue = yLabel + lineGap + secondarySize;
        return `${label}<text x="${col.x.toFixed(2)}" y="${yValue.toFixed(2)}" ${secondaryStyle}>${g.secondary}</text>`;
      }
      const yValue1 = yLabel + lineGap + secondarySize;
      const yValue2 = yValue1 + rowGap + secondarySize;
      const yDerived = yValue2 + rowGap + labelSize;
      const lines = [
        `<text x="${col.x.toFixed(2)}" y="${yValue1.toFixed(2)}" ${secondaryStyle}>${g.secondaryLines[0]}</text>`,
        `<text x="${col.x.toFixed(2)}" y="${yValue2.toFixed(2)}" ${secondaryStyle}>${g.secondaryLines[1]}</text>`
      ];
      if(g.derived){
        lines.push(`<text x="${col.x.toFixed(2)}" y="${yDerived.toFixed(2)}" ${labelStyle} opacity="0.7">${g.derived}</text>`);
      }
      return `${label}${lines.join("")}`;
    }).join("");
  };

  const renderStacked = ()=>{
    const x = padX;
    let yCursor = y + padY;
    const out = [];
    const renderGroup = (label, lines, primary)=>{
      const labelY = yCursor + labelSize;
      const valueY = labelY + lineGap + (primary ? primarySize : secondarySize);
      out.push(`<text x="${x.toFixed(2)}" y="${labelY.toFixed(2)}" ${labelStyle}>${label.toUpperCase()}</text>`);
      out.push(`<text x="${x.toFixed(2)}" y="${valueY.toFixed(2)}" ${primary ? primaryStyle : secondaryStyle}>${lines[0]}</text>`);
      let extraY = valueY;
      for(let i=1;i<lines.length;i++){
        extraY += rowGap + secondarySize;
        out.push(`<text x="${x.toFixed(2)}" y="${extraY.toFixed(2)}" ${secondaryStyle}>${lines[i]}</text>`);
      }
      yCursor = extraY + rowGap;
    };
    renderGroup(groups.distance.label, [groups.distance.primary], true);
    renderGroup(groups.elevation.label, [groups.elevation.secondary], false);
    const climbLabelY = yCursor + labelSize;
    const climbValueY = climbLabelY + lineGap + secondarySize;
    out.push(`<text x="${x.toFixed(2)}" y="${climbLabelY.toFixed(2)}" ${labelStyle}>${groups.climb.label.toUpperCase()}</text>`);
    out.push(`<text x="${x.toFixed(2)}" y="${climbValueY.toFixed(2)}" ${secondaryStyle}>${groups.climb.secondaryLines[0]}</text>`);
    let climbY = climbValueY + rowGap + secondarySize;
    out.push(`<text x="${x.toFixed(2)}" y="${climbY.toFixed(2)}" ${secondaryStyle}>${groups.climb.secondaryLines[1]}</text>`);
    if(groups.climb.derived){
      climbY = climbY + rowGap + labelSize;
      out.push(`<text x="${x.toFixed(2)}" y="${climbY.toFixed(2)}" ${labelStyle} opacity="0.7">${groups.climb.derived}</text>`);
    }
    yCursor = climbY + rowGap;
    return out.join("");
  };

  const content = layout === "stacked" ? renderStacked() : renderSummary();
  return `<g>${bg}${content}</g>`;
}

export function renderHeader({width, paletteKey, profileStyle, header, y, height}){
  if(!header || !header.enabled) return "";
  const pal = PALETTES[paletteKey] || PALETTES.night;
  let titleColor = pal.line || pal.stroke;
  let subtitleColor = pal.text || pal.mid;
  if(profileStyle === "gradient"){
    titleColor = pal.line || pal.hi;
    subtitleColor = pal.text || pal.mid;
  }else if(profileStyle === "shaded"){
    titleColor = pal.line || pal.stroke;
    subtitleColor = pal.text || pal.hi;
  }else if(profileStyle === "transparent"){
    titleColor = pal.line || pal.stroke;
    subtitleColor = pal.text || pal.mid;
  }
  const x = header.padX;
  const titleY = y + header.padTop + header.titleSize;
  const subtitleY = titleY + header.gap + header.subtitleSize;
  const accentW = Math.min(140, width * 0.18);
  const accentY = y + height - 4;
  const accent = `<rect x="${x.toFixed(2)}" y="${accentY.toFixed(2)}" width="${accentW.toFixed(2)}" height="2" fill="${subtitleColor}" opacity="0.45" />`;
  const title = header.title
    ? `<text x="${x.toFixed(2)}" y="${titleY.toFixed(2)}" font-size="${header.titleSize}" font-weight="700" letter-spacing="0.4" fill="${titleColor}">${header.title}</text>`
    : "";
  const subtitle = header.subtitle
    ? `<text x="${x.toFixed(2)}" y="${subtitleY.toFixed(2)}" font-size="${header.subtitleSize}" font-weight="500" fill="${subtitleColor}" opacity="0.85">${header.subtitle}</text>`
    : "";
  return `<g>${title}${subtitle}${accent}</g>`;
}

export function renderProfileStroke(geom, paletteKey, art, boundary, defsId, profileOpacity){
  const pal = PALETTES[paletteKey] || PALETTES.night;
  const useAuto = !!(art && art.autoMap);
  const lineWeight = useAuto ? clamp(art.lineWeight ?? 0.5, 0, 1) : 0.5;
  const weightMult = useAuto ? lerp(0.7, 1.6, lineWeight) : 1;
  const opacityMult = clamp(profileOpacity ?? 1, 0, 3);
  const baseWidth = 2.2 * weightMult;
  const baseStroke = `<path d="${geom.strokePathD}" fill="none" stroke="${pal.line || pal.stroke}" stroke-width="${baseWidth.toFixed(2)}" opacity="${scaleOpacity(0.95, opacityMult).toFixed(3)}" />`;
  const boundaryRender = renderBoundaryTreatment(geom, paletteKey, boundary, baseWidth, defsId, opacityMult);
  return { defs: boundaryRender.defs, stroke: `${boundaryRender.layers}${baseStroke}` };
}
