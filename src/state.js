import { el } from "./ui/dom.js";
import { activeLang, resolveInitialLang, setActiveLang } from "./core/utils.js";

export const state = {
  gpx: { profile:null, stats:null, filename:null },
  annotations: { raceDays: [], aidStations: [] },
  i18n: { lang: "en" },
  profile: {
    width: 0,
    height: 0,
    padding: 0,
    smooth: false,
    smoothWindow: 0,
    maxPts: 0,
    grid: false,
    style: "",
    palette: "",
    lightAngle: 0,
    exag: 0,
    baseBright: 0,
    animLight: false
  },
  pattern: {
    enabled: false,
    opacity: 0,
    key: null,
    params: {}
  },
  dbg: { show:false },
  raf: { id:null, last:0 },
  export: { active:false, prevSize:null },
  lastSvg: "",
  lastSize: {w:0, h:0}
};

export function initStateFromDom(){
  setActiveLang(resolveInitialLang());
  state.i18n.lang = activeLang;
  state.profile = {
    width: +el("w").value,
    height:+el("h").value,
    padding:+el("pad").value,
    smooth: el("smooth").checked,
    smoothWindow:+el("smoothWin").value,
    maxPts:+el("maxPts").value,
    grid: el("grid").checked,
    style: el("style").value,
    palette: el("palette").value,
    lightAngle:+el("lightAngle").value,
    exag:+el("exag").value,
    baseBright:+el("baseBright").value,
    animLight: el("animLight").checked
  };
  state.pattern = {
    enabled: el("underlayOn").checked,
    opacity: +el("underlayOpacity").value,
    key: null,
    params: {}
  };
}
