import { t, activeLang } from "../core/utils.js";
import { el } from "./dom.js";

export function applyI18n(){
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
