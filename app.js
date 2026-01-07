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

const STATS_DEFAULTS = {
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

const HEADER_DEFAULTS = {
  padX: 20,
  padTop: 14,
  padBottom: 10,
  gap: 6,
  titleSize: 22,
  subtitleSize: 12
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
   i18n
=========================== */
const I18N = {
  en: {
    "app.title":"GPX Elevation Profile + Pattern Underlay",
    "pill.gpxPattern":"<b>GPX</b> profile + <b>pattern</b> underlay (clipped)",
    "section.language":"Language",
    "label.language":"Language",
    "section.gpxInput":"GPX Input",
    "label.uploadGpx":"Upload GPX",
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
    "section.profileStyle":"Profile Style",
    "label.style":"Style",
    "tip.style":"Choose how the elevation fill and stroke render.",
    "style.solid":"Solid Fill",
    "style.gradient":"Gradient Fill",
    "style.transparent":"Transparent",
    "style.shaded":"Shaded Relief",
    "label.palette":"Palette",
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
    "header.defaultTitle":"Elevation Profile",
    "header.defaultSubtitle":"Distance {distance} km",
    "header.defaultSubtitleFallback":"Generated from GPX"
  },
  es: {
    "app.title":"Perfil de elevación GPX + subcapa de patrón",
    "pill.gpxPattern":"<b>GPX</b> perfil + subcapa de <b>patrón</b> (recortada)",
    "section.language":"Idioma",
    "label.language":"Idioma",
    "section.gpxInput":"Entrada GPX",
    "label.uploadGpx":"Cargar GPX",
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
    "section.profileStyle":"Estilo de perfil",
    "label.style":"Estilo",
    "tip.style":"Elige cómo se renderiza el relleno y el borde.",
    "style.solid":"Relleno sólido",
    "style.gradient":"Relleno degradado",
    "style.transparent":"Transparente",
    "style.shaded":"Relieve sombreado",
    "label.palette":"Paleta",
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
    "header.defaultTitle":"Perfil de elevación",
    "header.defaultSubtitle":"Distancia {distance} km",
    "header.defaultSubtitleFallback":"Generado desde GPX"
  }
};

let activeLang = "en";

function resolveInitialLang(){
  let stored = "";
  try{ stored = localStorage.getItem("lang") || ""; }catch{}
  if(stored && I18N[stored]) return stored;
  const nav = (navigator.language || "en").slice(0,2);
  return I18N[nav] ? nav : "en";
}

function setActiveLang(lang){
  activeLang = I18N[lang] ? lang : "en";
  try{ localStorage.setItem("lang", activeLang); }catch{}
}

function t(key, vars){
  const dict = I18N[activeLang] || I18N.en || {};
  let out = dict[key] ?? (I18N.en ? I18N.en[key] : "") ?? key;
  if(vars){
    out = out.replace(/\{(\w+)\}/g, (m, name)=>{
      return (vars[name] !== undefined && vars[name] !== null) ? String(vars[name]) : "";
    });
  }
  return out;
}

function applyI18n(){
  document.documentElement.lang = activeLang;
  const langSelect = el("lang");
  if(langSelect) langSelect.value = activeLang;
  document.querySelectorAll("[data-i18n]").forEach((node)=>{
    const key = node.getAttribute("data-i18n");
    node.textContent = t(key);
  });
  document.querySelectorAll("[data-i18n-html]").forEach((node)=>{
    const key = node.getAttribute("data-i18n-html");
    node.innerHTML = t(key);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((node)=>{
    const key = node.getAttribute("data-i18n-placeholder");
    node.setAttribute("placeholder", t(key));
  });
  document.querySelectorAll("[data-i18n-tip]").forEach((node)=>{
    const key = node.getAttribute("data-i18n-tip");
    const val = t(key);
    if(val) node.setAttribute("data-tip", val);
    else node.removeAttribute("data-tip");
  });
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

function readStatsSettings(){
  const readNum = (id, fallback)=>{
    const node = el(id);
    const v = node ? parseFloat(node.value) : NaN;
    return Number.isFinite(v) ? v : fallback;
  };
  return {
    layout: el("statsLayout")?.value || "summary",
    gap: clamp(readNum("statsGap", STATS_DEFAULTS.gap), 0, 60),
    padX: clamp(readNum("statsPadX", STATS_DEFAULTS.padX), 4, 60),
    padY: clamp(readNum("statsPadY", STATS_DEFAULTS.padY), 4, 60),
    colGap: clamp(readNum("statsColGap", STATS_DEFAULTS.colGap), 0, 60),
    rowGap: clamp(readNum("statsRowGap", STATS_DEFAULTS.rowGap), 0, 40),
    labelSize: clamp(readNum("statsLabelSize", STATS_DEFAULTS.labelSize), 8, 20),
    secondarySize: clamp(readNum("statsSecondarySize", STATS_DEFAULTS.secondarySize), 12, 22),
    primarySize: clamp(readNum("statsPrimarySize", STATS_DEFAULTS.primarySize), 24, 32),
    radius: STATS_DEFAULTS.radius
  };
}

function buildStatsGroups(stats){
  const min = Math.round(stats.minEle);
  const max = Math.round(stats.maxEle);
  const range = `${min}\u2013${max} m`;
  const gainUp = Math.round(stats.gainUp);
  const gainDown = Math.round(stats.gainDown);
  const km = stats.totalKm.toFixed(1);
  const gainPerKm = stats.totalKm > 0 ? Math.round(stats.gainUp / stats.totalKm) : null;
  return {
    distance: {
      label: t("stats.distance"),
      primary: `${km} km`
    },
    elevation: {
      label: t("stats.elevationRange"),
      secondary: range
    },
    climb: {
      label: t("stats.climb"),
      secondaryLines: [`\u2191 ${gainUp} m`, `\u2193 ${gainDown} m`],
      derived: gainPerKm ? `\u2248 ${gainPerKm} m/km` : ""
    }
  };
}

function statsLineMetrics(settings){
  const lineGap = Math.max(4, Math.round(settings.labelSize * 0.6));
  return {lineGap};
}

function computeStatsHeight(layout, settings, groups){
  const {lineGap} = statsLineMetrics(settings);
  const label = settings.labelSize;
  const primary = settings.primarySize;
  const secondary = settings.secondarySize;
  const derivedExtra = groups.climb.derived ? (settings.rowGap + label) : 0;
  if(layout === "stacked"){
    const row1 = label + lineGap + primary;
    const row2 = label + lineGap + secondary;
    const row3 = label + lineGap + secondary + settings.rowGap + secondary + derivedExtra;
    return Math.ceil(settings.padY * 2 + row1 + row2 + row3 + settings.rowGap * 2);
  }
  const distanceH = label + lineGap + primary;
  const elevationH = label + lineGap + secondary;
  const climbH = label + lineGap + secondary + settings.rowGap + secondary + derivedExtra;
  return Math.ceil(settings.padY * 2 + Math.max(distanceH, elevationH, climbH));
}

function readHeaderSettings(){
  return {
    enabled: !!el("headerOn")?.checked,
    title: (el("headerTitle")?.value || "").trim(),
    subtitle: (el("headerSubtitle")?.value || "").trim(),
    padX: HEADER_DEFAULTS.padX,
    padTop: HEADER_DEFAULTS.padTop,
    padBottom: HEADER_DEFAULTS.padBottom,
    gap: HEADER_DEFAULTS.gap,
    titleSize: HEADER_DEFAULTS.titleSize,
    subtitleSize: HEADER_DEFAULTS.subtitleSize
  };
}

function resolveHeaderText(header, stats, filename){
  const out = {...header};
  if(!out.title){
    out.title = filename ? filename.replace(/\.gpx$/i, "") : t("header.defaultTitle");
  }
  if(!out.subtitle){
    out.subtitle = stats ? t("header.defaultSubtitle", {distance: stats.totalKm.toFixed(1)}) : t("header.defaultSubtitleFallback");
  }
  return out;
}

function computeHeaderHeight(header){
  if(!header.enabled) return 0;
  const hasTitle = !!header.title;
  const hasSubtitle = !!header.subtitle;
  const titleH = hasTitle ? header.titleSize : 0;
  const subtitleH = hasSubtitle ? header.subtitleSize : 0;
  const gap = (hasTitle && hasSubtitle) ? header.gap : 0;
  return Math.ceil(header.padTop + titleH + gap + subtitleH + header.padBottom);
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

function buildProfileGeometry({points, width, height, padding, smooth, smoothWindow, offsetY=0}){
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
    viewBox:{w:width,h:height + offsetY},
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
  const xLabelY = plot.bottom + (geom.labelPadY ?? 20);
  const labelFill = "rgba(255,255,255,.8)";
  const labelStroke = "rgba(0,0,0,.55)";
  const labelStrokeW = 2.2;
  const labelSize = 13;
  for(let v=y0; v<=maxEle+step*0.5; v+=step){
    const t = (v - minEle)/range;
    const y = plot.bottom - t*plot.h;
    lines.push(`<line x1="${plot.left}" y1="${y.toFixed(2)}" x2="${plot.right}" y2="${y.toFixed(2)}" stroke="rgba(255,255,255,.08)" />`);
    lines.push(`<text x="${yLabelX.toFixed(2)}" y="${(y+4).toFixed(2)}" text-anchor="end" font-size="${labelSize}" font-weight="700" fill="${labelFill}" stroke="${labelStroke}" stroke-width="${labelStrokeW}" paint-order="stroke">${Math.round(v)}</text>`);
  }
  const kmStep = Math.max(0.5, niceStep(totalKm, 6));
  for(let k=0;k<=totalKm+kmStep*0.5;k+=kmStep){
    const x = plot.left + (totalKm ? (k/totalKm) : 0) * plot.w;
    lines.push(`<line x1="${x.toFixed(2)}" y1="${plot.top}" x2="${x.toFixed(2)}" y2="${plot.bottom}" stroke="rgba(255,255,255,.06)" />`);
    const nearLeft = (x - plot.left) < 18;
    const nearRight = (plot.right - x) < 18;
    const anchor = nearLeft ? "start" : (nearRight ? "end" : "middle");
    const xPos = nearLeft ? (plot.left + 6) : (nearRight ? (plot.right - 6) : x);
    lines.push(`<text x="${xPos.toFixed(2)}" y="${xLabelY.toFixed(2)}" text-anchor="${anchor}" font-size="${labelSize}" font-weight="700" fill="${labelFill}" stroke="${labelStroke}" stroke-width="${labelStrokeW}" paint-order="stroke">${k.toFixed(1)} km</text>`);
  }
  lines.push(`<rect x="${plot.left}" y="${plot.top}" width="${plot.w}" height="${plot.h}" fill="none" stroke="rgba(255,255,255,.12)" />`);
  return `<g>${lines.join("")}</g>`;
}

function renderStatsBox({geom, stats, paletteKey, y, layout, settings, height}){
  if(!stats) return "";
  const pal = PALETTES[paletteKey] || PALETTES.night;
  const h = height;
  const {padX, padY, colGap, rowGap, radius, labelSize, secondarySize, primarySize} = settings;
  const {lineGap} = statsLineMetrics(settings);
  const groups = buildStatsGroups(stats);
  const bg = `<rect x="0" y="${y.toFixed(2)}" width="${geom.viewBox.w}" height="${h}" rx="${radius}" fill="rgba(255,255,255,0.035)" />`;
  const labelFill = "rgba(255,255,255,.5)";
  const secondaryFill = "rgba(255,255,255,.7)";
  const primaryFill = pal.stroke;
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

function renderHeader({width, paletteKey, profileStyle, header, y, height}){
  if(!header || !header.enabled) return "";
  const pal = PALETTES[paletteKey] || PALETTES.night;
  let titleColor = pal.stroke;
  let subtitleColor = pal.mid;
  if(profileStyle === "gradient"){
    titleColor = pal.hi;
    subtitleColor = pal.mid;
  }else if(profileStyle === "shaded"){
    titleColor = pal.stroke;
    subtitleColor = pal.hi;
  }else if(profileStyle === "transparent"){
    titleColor = pal.stroke;
    subtitleColor = pal.mid;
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
setActiveLang(resolveInitialLang());

const state = {
  gpx: { profile:null, stats:null, filename:null },
  i18n: { lang: activeLang },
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

function applySizePreset(key){
  const map = {
    "story-9x16": {w:1080, h:1920},
    "story-lower-third": {w:1080, h:640},
    "story-upper-third": {w:1080, h:640},
    "story-half": {w:1080, h:960},
    "story-photo-rem": {w:1080, h:1312},
    "story-safe-lower-third": {w:1080, h:473},
    "story-safe-photo-rem": {w:1080, h:812}
  };
  const preset = map[key];
  if(!preset) return;
  el("w").value = preset.w;
  el("h").value = preset.h;
  scheduleRender();
}

function updateStyleConditionalUI(){
  const style = el("style").value;
  el("shadedBox").style.display = (style==="shaded") ? "block" : "none";
  const warpMode = el("modWarpMode").value;
  el("modWarpStrength").disabled = (warpMode === "none");
  el("modWarpQuality").disabled = (warpMode !== "follow");
  const transparent = el("pngMode").value === "transparent";
  el("pngBg").disabled = transparent;
  const headerOn = !!el("headerOn").checked;
  el("headerTitle").disabled = !headerOn;
  el("headerSubtitle").disabled = !headerOn;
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

function stableDefsId(){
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
  const statsSettings = readStatsSettings();
  const headerRaw = readHeaderSettings();
  const headerSettings = resolveHeaderText(headerRaw, state.gpx.stats, state.gpx.filename);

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
  const minPlotH = Math.min(140, height);
  let statsBox = {enabled:false, stats:null, layout:statsSettings.layout, settings:statsSettings, height:0};
  let statsReserved = 0;
  if(statsEnabled && state.gpx.stats){
    const groups = buildStatsGroups(state.gpx.stats);
    const statsHeight = computeStatsHeight(statsSettings.layout, statsSettings, groups);
    statsReserved = statsHeight + statsSettings.gap;
    statsBox = {enabled:true, stats: state.gpx.stats, layout: statsSettings.layout, settings: statsSettings, height: statsHeight};
  }

  let headerEnabled = headerSettings.enabled;
  let headerHeight = computeHeaderHeight(headerSettings);
  let plotHeight = height - headerHeight - statsReserved;
  if(plotHeight < minPlotH && statsBox.enabled){
    statsBox.enabled = false;
    statsReserved = 0;
    plotHeight = height - headerHeight;
  }
  if(plotHeight < minPlotH && headerEnabled){
    headerEnabled = false;
    headerHeight = 0;
    plotHeight = height;
  }
  headerSettings.enabled = headerEnabled;

  const geom = buildProfileGeometry({
    points: prof,
    width,
    height: plotHeight,
    padding,
    smooth,
    smoothWindow,
    offsetY: headerHeight
  });
  geom.labelPadY = statsBox.enabled ? 8 : 20;
  const profileMetrics = computeProfileMetrics(geom);
  const svgSize = {w: width, h: height};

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
    header: {
      enabled: headerSettings.enabled,
      title: headerSettings.title,
      subtitle: headerSettings.subtitle,
      height: headerHeight,
      settings: headerSettings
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
    header: ctx.header,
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
  el("lang").addEventListener("change", (e)=>{
    setActiveLang(e.target.value);
    state.i18n.lang = activeLang;
    applyI18n();
    scheduleRender();
  });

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

  ["w","h","pad","grid","smooth","smoothWin","maxPts","statsBox","statsLayout","statsGap","statsPadX","statsPadY","statsLabelSize","statsSecondarySize","statsPrimarySize","statsColGap","statsRowGap","headerOn","headerTitle","headerSubtitle","style","palette","lightAngle","exag","baseBright","animLight",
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

  el("sizePreset").addEventListener("change", (e)=>{
    applySizePreset(e.target.value);
  });

  const markPresetCustom = ()=>{
    if(el("sizePreset").value) el("sizePreset").value = "";
  };
  el("w").addEventListener("input", markPresetCustom);
  el("h").addEventListener("input", markPresetCustom);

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
  applyI18n();
  updateStyleConditionalUI();
  initPatternSelect();
  bind();
  bindRangePair("profileOpacity", "profileOpacityNum");
  bindRangePair("topoIntensity", "topoIntensityNum");
  bindRangePair("topoLineWeight", "topoLineWeightNum");
  bindRangePair("topoOrganic", "topoOrganicNum");
  render();
})();
