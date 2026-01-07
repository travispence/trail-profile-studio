import { initStateFromDom } from "./state.js";
import { updateStyleConditionalUI, initPatternSelect, bindRangePair } from "./ui/patternControls.js";
import { bind } from "./ui/events.js";
import { render } from "./render/render.js";
import { applyI18n } from "./ui/i18n.js";

initStateFromDom();
applyI18n();
updateStyleConditionalUI();
initPatternSelect();
bind();
bindRangePair("profileOpacity", "profileOpacityNum");
bindRangePair("topoIntensity", "topoIntensityNum");
bindRangePair("topoLineWeight", "topoLineWeightNum");
bindRangePair("topoOrganic", "topoOrganicNum");
render();
