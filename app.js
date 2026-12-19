const appContent=document.getElementById("appContent");
const breadcrumb=document.getElementById("breadcrumbCurrent");
const navItems=[...document.querySelectorAll(".tabbar [data-page]")];
const ribbon=document.getElementById("ribbon");
const root=document.documentElement;
const homeMarkup=appContent.innerHTML;
const sections={
 start:{title:"Start",items:[["overview","Übersicht","▦"]]},
 schnelleingabe:{title:"Schnelleingabe",items:[["eingabe","Eingabe","＋"],["pruefung","Prüfung","✓"],["hinweise","Hinweise","ⓘ"],["verzeichnis","Verzeichnis","▤"]]},
 protokoll:{title:"Protokoll",items:[["verlauf","Verlauf","◷"],["archiv","Archiv","▣"]]},
 einstellung:{title:"Einstellung",items:[["allgemein","Allgemein","⚙"],["erscheinungsbild","Erscheinungsbild","◐"]]}
};
const descriptions={
 overview:["Übersicht","Der zentrale Arbeitsbereich von JF Express."],
 eingabe:["Eingabe","Hier entsteht die strukturierte Schnelleingabe für JF Manager."],
 pruefung:["Prüfung","Eingaben werden künftig vor der Übertragung auf Vollständigkeit und Plausibilität geprüft."],
 hinweise:["Hinweise","Wichtige Hinweise zu Eingaben, Nummernkreisen und Sachbereichen."],
 verzeichnis:["Verzeichnis","Übersicht der verfügbaren Nummern und Sachbereiche."],
 verlauf:["Verlauf","Nach der Anbindung an JF Manager erscheinen hier die zuletzt übertragenen Vorgänge."],
 archiv:["Archiv","Abgeschlossene und ältere Vorgänge werden hier nachvollziehbar abgelegt."],
 allgemein:["Allgemein","Allgemeine Programmeinstellungen."],
 erscheinungsbild:["Erscheinungsbild","Hier kann die Darstellung von JF Express angepasst werden."]
};
function setTheme(){const dark=root.dataset.theme==="dark";if(dark)delete root.dataset.theme;else root.dataset.theme="dark";localStorage.setItem("jf-express-theme",dark?"light":"dark")}
function render(page,selected=null){
 const section=sections[page]?page:"start";
 const active=selected||sections[section].items[0][0];
 breadcrumb.textContent=sections[section].title;
 navItems.forEach(n=>n.classList.toggle("active",n.dataset.page===section));
 ribbon.innerHTML=sections[section].items.map(([key,label,icon])=>`<button type="button" class="ribbon-button large ${key===active?"selected":""}" data-sub="${key}" aria-current="${key===active?"page":"false"}"><span class="ribbon-symbol" aria-hidden="true">${icon}</span><span>${label}</span></button>`).join("");
 if(section==="start"&&active==="overview"){appContent.innerHTML=homeMarkup}
 else{
  const [title,desc]=descriptions[active]||descriptions.overview;
  appContent.innerHTML=`<div class="page-heading"><div><div class="eyebrow">JF EXPRESS · ${sections[section].title.toUpperCase()}</div><h1>${title}</h1><p>${desc}</p></div></div><div class="panel"><div class="panel-header"><h2>${title}</h2></div><div class="panel-body"><p>${desc}</p>${active==="erscheinungsbild"?'<button class="secondary-btn" data-theme-action>Darstellung wechseln</button>':'<span class="status planned">In Vorbereitung</span>'}</div></div>`;
 }
 history.replaceState(null,"","#"+section+(active!==sections[section].items[0][0]?"-"+active:""));
}
document.addEventListener("click",event=>{
 const theme=event.target.closest("[data-theme-action]");if(theme){setTheme();return}
 const page=event.target.closest("[data-page]");if(page){render(page.dataset.page);return}
 const sub=event.target.closest("[data-sub]");if(sub){const section=Object.keys(sections).find(k=>sections[k].items.some(([key])=>key===sub.dataset.sub));if(section)render(section,sub.dataset.sub)}
});
if(localStorage.getItem("jf-express-theme")==="dark")root.dataset.theme="dark";
document.getElementById("themeToggle").addEventListener("click",setTheme);
document.getElementById("refreshButton").addEventListener("click",()=>{const [page,sub]=location.hash.slice(1).split("-");render(page||"start",sub||null)});
document.getElementById("closeButton").addEventListener("click",()=>{document.getElementById("sessionLabel").textContent="JF Express bleibt geöffnet";});
document.getElementById("minimizeButton").addEventListener("click",()=>document.querySelector(".desktop-app").classList.toggle("compact-view"));
document.getElementById("maximizeButton").addEventListener("click",()=>document.querySelector(".desktop-app").classList.toggle("maximized-view"));
const [initialPage,initialSub]=location.hash.slice(1).split("-");
render(sections[initialPage]?initialPage:"start",initialSub||null);
