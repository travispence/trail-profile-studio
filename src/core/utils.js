export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const rad=(deg)=>deg*Math.PI/180;

export function niceStep(range, targetTicks=6){
  if(range<=0) return 1;
  const rough = range/targetTicks;
  const pow = Math.pow(10, Math.floor(Math.log10(rough)));
  const n = rough / pow;
  const nice = n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10;
  return nice * pow;
}

export function stripOuterSvg(svg){
  const m = String(svg).match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
  return m ? m[1] : svg;
}

export function forceOpaqueSvg(inner){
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

export function stableHashHex(s){
  let h=2166136261;
  for(let i=0;i<s.length;i++){
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h>>>0).toString(16);
}

export function scaleOpacity(base, mult){
  return clamp(base * mult, 0, 1);
}

export const STATS_DEFAULTS = {
  gap: 10,
  padX: 18,
  padY: 14,
  colGap: 18,
  rowGap: 8,
  radius: 12,
  labelSize: 12,
  secondarySize: 16,
  primarySize: 28
};

export const HEADER_DEFAULTS = {
  padX: 20,
  padTop: 14,
  padBottom: 10,
  gap: 6,
  titleSize: 22,
  subtitleSize: 12
};

export function hexToRgb(hex){
  const h = String(hex||"").replace("#","").trim();
  if(h.length !== 6) return {r:0,g:0,b:0};
  const r = parseInt(h.slice(0,2),16);
  const g = parseInt(h.slice(2,4),16);
  const b = parseInt(h.slice(4,6),16);
  return {r,g,b};
}

export function rgbToHsl(r,g,b){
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

export function hexToHue(hex){
  const {r,g,b} = hexToRgb(hex);
  return rgbToHsl(r,g,b).h || 0;
}

export function getUnits(system){
  if(system === "imperial"){
    return {distanceUnit:"mi", distanceFactor:0.621371, elevationUnit:"ft", elevationFactor:3.28084};
  }
  return {distanceUnit:"km", distanceFactor:1, elevationUnit:"m", elevationFactor:1};
}

export const I18N = {
  en: {
    "app.title":"GPX Elevation Profile + Pattern Underlay",
    "pill.gpxPattern":"<b>GPX</b> profile + <b>pattern</b> underlay (clipped)",
    "section.language":"Language",
    "label.language":"Language",
    "section.gpxInput":"GPX Input",
    "label.uploadGpx":"Upload GPX",
    "label.preset":"Preset",
    "btn.resetPreset":"Reset",
    "preset.strava":"Strava-style",
    "preset.minimal":"Minimal",
    "preset.poster":"Poster",
    "preset.technical":"Technical Analysis",
    "preset.racePreview":"Race Preview",
    "option.custom":"Custom",
    "label.units":"Units",
    "btn.exportMode":"Export",
    "section.settings":"Settings",
    "btn.close":"Close",
    "kpi.distance":"Distance",
    "kpi.min":"Min",
    "kpi.max":"Max",
    "kpi.pts":"Pts",
    "hint.gpxElevation":"Tip: GPX needs elevation (<code>&lt;ele&gt;</code>) to render.",
    "section.profileGeometry":"Profile Geometry",
    "label.width":"Width",
    "tip.width":"Export width in pixels.",
    "label.height":"Height",
    "tip.height":"Export height in pixels.",
    "label.exportPreset":"Export preset",
    "tip.exportPreset":"Preset width/height combos for social layouts.",
    "preset.custom":"Custom",
    "preset.storyFull":"IG Story 9:16 (1080×1920)",
    "preset.storyLowerThird":"IG Story Lower Third (1080×640)",
    "preset.storyUpperThird":"IG Story Upper Third (1080×640)",
    "preset.storyHalf":"IG Story Half (1080×960)",
    "preset.storyPhotoRem":"IG Story 16:9 Photo Remainder (1080×1312)",
    "preset.storySafeLowerThird":"IG Story Safe Lower Third (1080×473)",
    "preset.storySafePhotoRem":"IG Story Safe Photo Remainder (1080×812)",
    "label.padding":"Padding",
    "tip.padding":"Inner padding around the plot area.",
    "label.gridlines":"Gridlines",
    "tip.gridlines":"Show axis gridlines and labels.",
    "label.showGrid":"Show grid",
    "label.smooth":"Smooth",
    "tip.smooth":"Average nearby points for smoother curves.",
    "label.enableSmoothing":"Enable smoothing",
    "label.smoothWindow":"Smooth window",
    "tip.smoothWindow":"Number of points in the smoothing window.",
    "label.downsample":"Downsample (max points)",
    "tip.downsample":"Limit point count for faster rendering.",
    "hint.downsample":"Caps points before rendering to keep SVG fast.",
    "label.statsBox":"Stats box",
    "tip.statsBox":"Show the stats strip below the profile.",
    "label.showStats":"Show stats under profile",
    "label.statsLayout":"Stats layout",
    "tip.statsLayout":"Choose the overall stats arrangement.",
    "stats.layoutSummary":"Summary strip",
    "stats.layoutStacked":"Stacked groups",
    "label.statsGap":"Stats gap",
    "tip.statsGap":"Vertical gap between chart and stats.",
    "label.statsPadX":"Stats padding X",
    "tip.statsPadX":"Horizontal padding inside the stats area.",
    "label.statsPadY":"Stats padding Y",
    "tip.statsPadY":"Vertical padding inside the stats area.",
    "label.statsLabelSize":"Stats label size",
    "tip.statsLabelSize":"Label text size in the stats strip.",
    "label.statsSecondarySize":"Stats secondary size",
    "tip.statsSecondarySize":"Secondary value size.",
    "label.statsPrimarySize":"Stats primary size",
    "tip.statsPrimarySize":"Primary value size.",
    "label.statsColGap":"Stats column gap",
    "tip.statsColGap":"Horizontal gap between stat groups.",
    "label.statsRowGap":"Stats row gap",
    "tip.statsRowGap":"Vertical gap between lines in a group.",
    "section.profileShape":"Profile Shape",
    "label.smoothing":"Smoothing",
    "option.low":"Low",
    "option.medium":"Medium",
    "option.high":"High",
    "label.interpolation":"Interpolation",
    "option.linear":"Linear",
    "option.cubic":"Cubic",
    "label.lineThickness":"Line Thickness",
    "option.thin":"Thin",
    "option.normal":"Normal",
    "option.bold":"Bold",
    "label.fillStyle":"Fill Style",
    "label.fillOpacity":"Fill Opacity",
    "label.patternDensity":"Pattern Density",
    "option.sparse":"Sparse",
    "option.dense":"Dense",
    "section.visualStyle":"Visual Style",
    "section.headerStats":"Header & Stats",
    "section.stats":"Stats",
    "section.scaleAxes":"Scale & Axes",
    "label.verticalScale":"Vertical Scale",
    "option.auto":"Auto",
    "option.manual":"Manual",
    "label.gridLines":"Grid Lines",
    "option.light":"Light",
    "option.full":"Full",
    "label.tickDensity":"Tick Density",
    "label.distanceLabels":"Distance Labels",
    "label.showDistanceLabels":"Show labels",
    "label.verticalMin":"Manual Min",
    "label.verticalMax":"Manual Max",
    "section.annotations":"Annotations",
    "label.raceDays":"Race Days",
    "label.aidStations":"Aid Stations",
    "label.enable":"Enable",
    "section.advanced":"Advanced",
    "advanced.warning":"Advanced — changes may affect accuracy or performance",
    "section.profileStyle":"Profile Style",
    "label.style":"Style",
    "tip.style":"Choose how the elevation fill and stroke render.",
    "style.solid":"Solid Fill",
    "style.gradient":"Gradient Fill",
    "style.transparent":"Transparent",
    "style.shaded":"Shaded Relief",
    "label.palette":"Theme",
    "tip.palette":"Color palette for the profile.",
    "label.profileOpacity":"Profile opacity",
    "tip.profileOpacity":"Opacity multiplier for the profile rendering.",
    "label.lightAngle":"Light angle (°)",
    "tip.lightAngle":"Direction of the simulated light.",
    "label.exaggeration":"Exaggeration",
    "tip.exaggeration":"Vertical exaggeration for shading.",
    "label.baseBrightness":"Base brightness (0–100)",
    "tip.baseBrightness":"Baseline brightness for shaded relief.",
    "label.animateLight":"Animate light",
    "tip.animateLight":"Rotate light angle automatically.",
    "label.rotateLight":"Rotate light",
    "section.header":"Header",
    "label.showHeader":"Show header",
    "tip.showHeader":"Include the header above the profile.",
    "label.includeHeader":"Include header",
    "label.headerTitle":"Title",
    "tip.headerTitle":"Headline text above the chart.",
    "placeholder.headerTitle":"Elevation Profile",
    "label.headerSubtitle":"Subtitle",
    "tip.headerSubtitle":"Supporting line below the title.",
    "placeholder.headerSubtitle":"Distance 10.4 km",
    "section.patternUnderlay":"Pattern Underlay",
    "label.underlayEnable":"Enable",
    "tip.underlayEnable":"Toggle the patterned underlay.",
    "label.showUnderlay":"Show underlay",
    "label.underlayOpacity":"Opacity",
    "tip.underlayOpacity":"Overall opacity of the pattern layer.",
    "label.underlayPosition":"Underlay position",
    "tip.underlayPosition":"Layer position relative to the profile fill and stroke.",
    "underlay.behind":"Behind fill",
    "underlay.between":"Between fill & stroke",
    "underlay.above":"Above everything",
    "label.underlayBlend":"Blend mode",
    "tip.underlayBlend":"Blend mode for the pattern layer.",
    "label.paletteSync":"Sync colors to palette",
    "tip.paletteSync":"Map pattern colors to the selected palette.",
    "option.off":"Off",
    "option.onTint":"On (tint)",
    "option.onMono":"On (mono)",
    "label.autoBusy":"Auto manage busy combos",
    "tip.autoBusy":"Reduce opacity for noisy combinations.",
    "label.autoAdjust":"Auto adjust",
    "label.forceOpaque":"Force opaque patterns",
    "tip.forceOpaque":"Normalize any pattern opacity to 1.",
    "label.normalizeOpacity":"Normalize opacity to 1",
    "label.pattern":"Pattern",
    "tip.pattern":"Choose which procedural pattern to render.",
    "label.angle":"Angle (°)",
    "tip.angle":"Pattern angle for directional patterns.",
    "label.dirMode":"Directional Mode",
    "tip.dirMode":"How patterns anchor to the profile.",
    "dir.lean":"Lean",
    "dir.anchor":"Anchor",
    "pill.modulation":"<b>Modulation</b>",
    "label.opacityByElevation":"Opacity by elevation",
    "tip.opacityByElevation":"Fade pattern based on elevation height.",
    "option.none":"None",
    "option.fadeLowHigh":"Fade low → high",
    "option.fadeHighLow":"Fade high → low",
    "label.strength":"Strength",
    "tip.strength":"Control the intensity of the effect.",
    "label.curve":"Curve",
    "tip.curve":"Interpolation curve for the fade.",
    "label.densityBySteepness":"Density by steepness",
    "tip.densityBySteepness":"Adjust pattern density from slope steepness.",
    "option.steeperDenser":"Steeper = denser",
    "option.steeperSparser":"Steeper = sparser",
    "label.warpSlope":"Warp along slope",
    "tip.warpSlope":"Skew strips to follow slope direction.",
    "option.followSlope":"Follow slope",
    "label.warpQuality":"Warp quality (strips)",
    "tip.warpQuality":"Number of strips used for warping.",
    "btn.regenerate":"Regenerate",
    "btn.resetParams":"Reset Params",
    "btn.resetKeepAngle":"Reset Pattern, Keep Angle/Mode",
    "hint.patternsExact":"Patterns are generated exactly as in your prototypes and clipped to the profile area.",
    "section.topoArt":"Topographic Art Direction",
    "label.autoMap":"Auto map",
    "tip.autoMap":"Maps global art direction to both profile and pattern.",
    "label.applyToProfilePattern":"Apply to profile + pattern",
    "label.intensity":"Intensity",
    "tip.intensity":"Global intensity for bands, shading, and pattern density.",
    "label.lineWeight":"Line weight",
    "tip.lineWeight":"Scales profile stroke and pattern line weights.",
    "label.organic":"Organic",
    "tip.organic":"Adds jitter/noise where supported.",
    "section.boundary":"Boundary Treatment",
    "label.boundaryMode":"Mode",
    "tip.boundaryMode":"Edge treatment at the boundary of the profile.",
    "boundary.none":"None",
    "boundary.feather":"Feather edge",
    "boundary.rim":"Rim highlight",
    "boundary.shadow":"Shadow rim",
    "label.amountPx":"Amount (px)",
    "tip.boundaryAmount":"Thickness of the boundary effect.",
    "tip.boundaryStrength":"Opacity of the boundary effect.",
    "section.export":"Export",
    "export.mode":"Export Mode",
    "export.note":"Exports use the configured pixel dimensions.",
    "export.resolution":"Resolution",
    "export.background":"Background",
    "export.format":"Format",
    "export.includeStats":"Include Stats",
    "export.solid":"Solid",
    "export.transparent":"Transparent",
    "btn.download":"Download",
    "label.pngMode":"PNG Mode",
    "tip.pngMode":"Composed includes a background; transparent has none.",
    "option.pngComposed":"Composed PNG",
    "option.pngTransparent":"Transparent PNG",
    "label.pngScale":"PNG Scale",
    "tip.pngScale":"Scale factor for PNG export.",
    "label.pngBg":"PNG Background Color",
    "tip.pngBg":"Background color used for composed exports.",
    "btn.copySvg":"Copy SVG",
    "btn.downloadSvg":"Download SVG",
    "btn.downloadPng":"Download PNG",
    "hint.pngExport":"PNG export renders the composed SVG to a canvas. Background color applies to composed mode.",
    "section.debug":"Debug",
    "btn.toggleDbg":"Toggle SVG source",
    "topbar.title":"Elevation Profile + Pattern Underlay",
    "topbar.subtitle":"Upload a GPX → render profile → clip pattern under the curve",
    "topbar.previewNote":"Preview is responsive (no overflow) — exports use exact pixel dimensions",
    "stats.distance":"Distance",
    "stats.elevationRange":"Elevation range",
    "stats.climb":"Climb",
    "palette.forest":"Forest",
    "palette.alpine":"Alpine",
    "palette.glacier":"Glacier",
    "palette.night":"Night",
    "palette.ocean":"Ocean",
    "palette.sunset":"Sunset",
    "palette.volcanic":"Volcanic",
    "palette.desert":"Desert",
    "palette.topo":"Topo",
    "palette.mono":"Mono",
    "palette.pastel":"Pastel",
    "palette.poster":"Poster",
    "header.defaultTitle":"Elevation Profile",
    "header.defaultSubtitle":"Distance {distance} {unit}",
    "header.defaultSubtitleFallback":"Generated from GPX"
  },
  es: {
    "app.title":"Perfil de elevación GPX + subcapa de patrón",
    "pill.gpxPattern":"<b>GPX</b> perfil + subcapa de <b>patrón</b> (recortada)",
    "section.language":"Idioma",
    "label.language":"Idioma",
    "section.gpxInput":"Entrada GPX",
    "label.uploadGpx":"Cargar GPX",
    "label.preset":"Preset",
    "btn.resetPreset":"Restablecer",
    "preset.strava":"Estilo Strava",
    "preset.minimal":"Minimal",
    "preset.poster":"Poster",
    "preset.technical":"Análisis técnico",
    "preset.racePreview":"Vista previa de carrera",
    "option.custom":"Personalizado",
    "label.units":"Unidades",
    "btn.exportMode":"Exportar",
    "section.settings":"Configuración",
    "btn.close":"Cerrar",
    "kpi.distance":"Distancia",
    "kpi.min":"Mín",
    "kpi.max":"Máx",
    "kpi.pts":"Pts",
    "hint.gpxElevation":"Tip: el GPX necesita elevación (<code>&lt;ele&gt;</code>) para renderizar.",
    "section.profileGeometry":"Geometría del perfil",
    "label.width":"Ancho",
    "tip.width":"Ancho de exportación en píxeles.",
    "label.height":"Alto",
    "tip.height":"Alto de exportación en píxeles.",
    "label.exportPreset":"Preset de exportación",
    "tip.exportPreset":"Tamaños predefinidos para formatos sociales.",
    "preset.custom":"Personalizado",
    "preset.storyFull":"IG Story 9:16 (1080×1920)",
    "preset.storyLowerThird":"IG Story tercio inferior (1080×640)",
    "preset.storyUpperThird":"IG Story tercio superior (1080×640)",
    "preset.storyHalf":"IG Story mitad (1080×960)",
    "preset.storyPhotoRem":"IG Story resto de foto 16:9 (1080×1312)",
    "preset.storySafeLowerThird":"IG Story tercio seguro (1080×473)",
    "preset.storySafePhotoRem":"IG Story resto seguro (1080×812)",
    "label.padding":"Relleno",
    "tip.padding":"Relleno interno alrededor del área de trazado.",
    "label.gridlines":"Cuadrícula",
    "tip.gridlines":"Mostrar líneas y etiquetas de ejes.",
    "label.showGrid":"Mostrar cuadrícula",
    "label.smooth":"Suavizado",
    "tip.smooth":"Promedia puntos cercanos para curvas suaves.",
    "label.enableSmoothing":"Habilitar suavizado",
    "label.smoothWindow":"Ventana de suavizado",
    "tip.smoothWindow":"Número de puntos en la ventana de suavizado.",
    "label.downsample":"Submuestreo (máx puntos)",
    "tip.downsample":"Limita puntos para renderizado rápido.",
    "hint.downsample":"Limita puntos antes de renderizar para mantener el SVG rápido.",
    "label.statsBox":"Panel de métricas",
    "tip.statsBox":"Mostrar el resumen debajo del perfil.",
    "label.showStats":"Mostrar métricas bajo el perfil",
    "label.statsLayout":"Diseño de métricas",
    "tip.statsLayout":"Elige la disposición general.",
    "stats.layoutSummary":"Franja resumen",
    "stats.layoutStacked":"Grupos apilados",
    "label.statsGap":"Separación de métricas",
    "tip.statsGap":"Separación vertical entre gráfico y métricas.",
    "label.statsPadX":"Relleno X de métricas",
    "tip.statsPadX":"Relleno horizontal dentro del área de métricas.",
    "label.statsPadY":"Relleno Y de métricas",
    "tip.statsPadY":"Relleno vertical dentro del área de métricas.",
    "label.statsLabelSize":"Tamaño de etiqueta",
    "tip.statsLabelSize":"Tamaño del texto de etiqueta.",
    "label.statsSecondarySize":"Tamaño secundario",
    "tip.statsSecondarySize":"Tamaño de valores secundarios.",
    "label.statsPrimarySize":"Tamaño primario",
    "tip.statsPrimarySize":"Tamaño de valores principales.",
    "label.statsColGap":"Separación de columnas",
    "tip.statsColGap":"Separación horizontal entre grupos.",
    "label.statsRowGap":"Separación de filas",
    "tip.statsRowGap":"Separación vertical entre líneas.",
    "section.profileShape":"Forma del perfil",
    "label.smoothing":"Suavizado",
    "option.low":"Bajo",
    "option.medium":"Medio",
    "option.high":"Alto",
    "label.interpolation":"Interpolación",
    "option.linear":"Lineal",
    "option.cubic":"Cúbica",
    "label.lineThickness":"Grosor de línea",
    "option.thin":"Fina",
    "option.normal":"Normal",
    "option.bold":"Gruesa",
    "label.fillStyle":"Estilo de relleno",
    "label.fillOpacity":"Opacidad de relleno",
    "label.patternDensity":"Densidad de patrón",
    "option.sparse":"Disperso",
    "option.dense":"Denso",
    "section.visualStyle":"Estilo visual",
    "section.headerStats":"Encabezado y métricas",
    "section.stats":"Métricas",
    "section.scaleAxes":"Escala y ejes",
    "label.verticalScale":"Escala vertical",
    "option.auto":"Auto",
    "option.manual":"Manual",
    "label.gridLines":"Líneas de cuadrícula",
    "option.light":"Ligera",
    "option.full":"Completa",
    "label.tickDensity":"Densidad de marcas",
    "label.distanceLabels":"Etiquetas de distancia",
    "label.showDistanceLabels":"Mostrar etiquetas",
    "label.verticalMin":"Mín manual",
    "label.verticalMax":"Máx manual",
    "section.annotations":"Anotaciones",
    "label.raceDays":"Días de carrera",
    "label.aidStations":"Puestos de ayuda",
    "label.enable":"Habilitar",
    "section.advanced":"Avanzado",
    "advanced.warning":"Avanzado — los cambios pueden afectar la precisión o el rendimiento",
    "section.profileStyle":"Estilo de perfil",
    "label.style":"Estilo",
    "tip.style":"Elige cómo se renderiza el relleno y el borde.",
    "style.solid":"Relleno sólido",
    "style.gradient":"Relleno degradado",
    "style.transparent":"Transparente",
    "style.shaded":"Relieve sombreado",
    "label.palette":"Tema",
    "tip.palette":"Paleta de colores del perfil.",
    "label.profileOpacity":"Opacidad del perfil",
    "tip.profileOpacity":"Multiplicador de opacidad del perfil.",
    "label.lightAngle":"Ángulo de luz (°)",
    "tip.lightAngle":"Dirección de la luz simulada.",
    "label.exaggeration":"Exageración",
    "tip.exaggeration":"Exageración vertical del sombreado.",
    "label.baseBrightness":"Brillo base (0–100)",
    "tip.baseBrightness":"Brillo base del relieve sombreado.",
    "label.animateLight":"Animar luz",
    "tip.animateLight":"Rota el ángulo de luz automáticamente.",
    "label.rotateLight":"Rotar luz",
    "section.header":"Encabezado",
    "label.showHeader":"Mostrar encabezado",
    "tip.showHeader":"Incluye el encabezado sobre el perfil.",
    "label.includeHeader":"Incluir encabezado",
    "label.headerTitle":"Título",
    "tip.headerTitle":"Texto principal sobre el gráfico.",
    "placeholder.headerTitle":"Perfil de elevación",
    "label.headerSubtitle":"Subtítulo",
    "tip.headerSubtitle":"Línea de apoyo debajo del título.",
    "placeholder.headerSubtitle":"Distancia 10.4 km",
    "section.patternUnderlay":"Subcapa de patrón",
    "label.underlayEnable":"Habilitar",
    "tip.underlayEnable":"Activa la subcapa de patrón.",
    "label.showUnderlay":"Mostrar subcapa",
    "label.underlayOpacity":"Opacidad",
    "tip.underlayOpacity":"Opacidad general de la capa de patrón.",
    "label.underlayPosition":"Posición de subcapa",
    "tip.underlayPosition":"Posición de capa respecto al relleno y borde.",
    "underlay.behind":"Detrás del relleno",
    "underlay.between":"Entre relleno y borde",
    "underlay.above":"Encima de todo",
    "label.underlayBlend":"Modo de fusión",
    "tip.underlayBlend":"Modo de mezcla de la capa de patrón.",
    "label.paletteSync":"Sincronizar colores",
    "tip.paletteSync":"Ajusta colores del patrón a la paleta.",
    "option.off":"Apagado",
    "option.onTint":"Encendido (tinte)",
    "option.onMono":"Encendido (mono)",
    "label.autoBusy":"Auto gestionar combinaciones",
    "tip.autoBusy":"Reduce opacidad en combinaciones cargadas.",
    "label.autoAdjust":"Auto ajustar",
    "label.forceOpaque":"Forzar opacidad",
    "tip.forceOpaque":"Normaliza la opacidad del patrón a 1.",
    "label.normalizeOpacity":"Normalizar opacidad a 1",
    "label.pattern":"Patrón",
    "tip.pattern":"Elige qué patrón se renderiza.",
    "label.angle":"Ángulo (°)",
    "tip.angle":"Ángulo del patrón en modos direccionales.",
    "label.dirMode":"Modo direccional",
    "tip.dirMode":"Cómo se ancla el patrón al perfil.",
    "dir.lean":"Inclinar",
    "dir.anchor":"Anclar",
    "pill.modulation":"<b>Modulación</b>",
    "label.opacityByElevation":"Opacidad por elevación",
    "tip.opacityByElevation":"Desvanece el patrón según la altura.",
    "option.none":"Ninguno",
    "option.fadeLowHigh":"Desvanecer bajo → alto",
    "option.fadeHighLow":"Desvanecer alto → bajo",
    "label.strength":"Intensidad",
    "tip.strength":"Controla la intensidad del efecto.",
    "label.curve":"Curva",
    "tip.curve":"Curva de interpolación del desvanecido.",
    "label.densityBySteepness":"Densidad por pendiente",
    "tip.densityBySteepness":"Ajusta densidad según la pendiente.",
    "option.steeperDenser":"Más pendiente = más denso",
    "option.steeperSparser":"Más pendiente = menos denso",
    "label.warpSlope":"Deformar según pendiente",
    "tip.warpSlope":"Sesga tiras para seguir la pendiente.",
    "option.followSlope":"Seguir pendiente",
    "label.warpQuality":"Calidad de deformación (tiras)",
    "tip.warpQuality":"Número de tiras para la deformación.",
    "btn.regenerate":"Regenerar",
    "btn.resetParams":"Restablecer parámetros",
    "btn.resetKeepAngle":"Restablecer patrón, mantener ángulo/modo",
    "hint.patternsExact":"Los patrones se generan exactamente como en tus prototipos y se recortan al área del perfil.",
    "section.topoArt":"Dirección artística topográfica",
    "label.autoMap":"Auto map",
    "tip.autoMap":"Mapea la dirección artística al perfil y patrón.",
    "label.applyToProfilePattern":"Aplicar a perfil + patrón",
    "label.intensity":"Intensidad",
    "tip.intensity":"Intensidad global para bandas, sombreado y densidad.",
    "label.lineWeight":"Grosor de línea",
    "tip.lineWeight":"Escala trazos del perfil y del patrón.",
    "label.organic":"Orgánico",
    "tip.organic":"Añade jitter/ruido cuando se admite.",
    "section.boundary":"Tratamiento de borde",
    "label.boundaryMode":"Modo",
    "tip.boundaryMode":"Tratamiento en el borde del perfil.",
    "boundary.none":"Ninguno",
    "boundary.feather":"Borde difuminado",
    "boundary.rim":"Realce de borde",
    "boundary.shadow":"Borde con sombra",
    "label.amountPx":"Cantidad (px)",
    "tip.boundaryAmount":"Grosor del efecto de borde.",
    "tip.boundaryStrength":"Opacidad del efecto de borde.",
    "section.export":"Exportar",
    "export.mode":"Modo de exportación",
    "export.note":"Las exportaciones usan las dimensiones configuradas.",
    "export.resolution":"Resolución",
    "export.background":"Fondo",
    "export.format":"Formato",
    "export.includeStats":"Incluir métricas",
    "export.solid":"Sólido",
    "export.transparent":"Transparente",
    "btn.download":"Descargar",
    "label.pngMode":"Modo PNG",
    "tip.pngMode":"Compuesto incluye fondo; transparente no.",
    "option.pngComposed":"PNG compuesto",
    "option.pngTransparent":"PNG transparente",
    "label.pngScale":"Escala PNG",
    "tip.pngScale":"Factor de escala para exportar PNG.",
    "label.pngBg":"Color de fondo PNG",
    "tip.pngBg":"Color de fondo en modo compuesto.",
    "btn.copySvg":"Copiar SVG",
    "btn.downloadSvg":"Descargar SVG",
    "btn.downloadPng":"Descargar PNG",
    "hint.pngExport":"La exportación PNG renderiza el SVG compuesto en un canvas. El color de fondo aplica al modo compuesto.",
    "section.debug":"Depuración",
    "btn.toggleDbg":"Alternar fuente SVG",
    "topbar.title":"Perfil de elevación + subcapa de patrón",
    "topbar.subtitle":"Sube un GPX → renderiza perfil → recorta patrón bajo la curva",
    "topbar.previewNote":"La vista previa es responsive (sin overflow) — las exportaciones usan dimensiones exactas",
    "stats.distance":"Distancia",
    "stats.elevationRange":"Rango de elevación",
    "stats.climb":"Ascenso",
    "palette.forest":"Bosque",
    "palette.alpine":"Alpino",
    "palette.glacier":"Glaciar",
    "palette.night":"Noche",
    "palette.ocean":"Océano",
    "palette.sunset":"Atardecer",
    "palette.volcanic":"Volcánico",
    "palette.desert":"Desierto",
    "palette.topo":"Topo",
    "palette.mono":"Mono",
    "palette.pastel":"Pastel",
    "palette.poster":"Póster",
    "header.defaultTitle":"Perfil de elevación",
    "header.defaultSubtitle":"Distancia {distance} {unit}",
    "header.defaultSubtitleFallback":"Generado desde GPX"
  }
};

export let activeLang = "en";

export function resolveInitialLang(){
  let stored = "";
  try{ stored = localStorage.getItem("lang") || ""; }catch{}
  if(stored && I18N[stored]) return stored;
  const nav = (navigator.language || "en").slice(0,2);
  return I18N[nav] ? nav : "en";
}

export function setActiveLang(lang){
  activeLang = I18N[lang] ? lang : "en";
  try{ localStorage.setItem("lang", activeLang); }catch{}
}

export function t(key, vars){
  const dict = I18N[activeLang] || I18N.en || {};
  let out = dict[key] ?? (I18N.en ? I18N.en[key] : "") ?? key;
  if(vars){
    out = out.replace(/\{(\w+)\}/g, (m, name)=>{
      return (vars[name] !== undefined && vars[name] !== null) ? String(vars[name]) : "";
    });
  }
  return out;
}
