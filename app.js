const appContent=document.getElementById("appContent");
const breadcrumb=document.getElementById("breadcrumbCurrent");
const navItems=[...document.querySelectorAll(".tabbar [data-page]")];
const sectionNav=document.getElementById("sectionNav");
const ribbon=document.getElementById("ribbon");
const root=document.documentElement;
const homeMarkup=appContent.innerHTML;
const sections={
 start:{title:"Start",sub:[["overview","Übersicht"],["status","Projektstatus"]]},
 eingabe:{title:"Schnelleingabe",sub:[["new","Neue Eingabe"],["numbers","Nummernkreise"],["subjects","Sachbereiche"]]},
 verlauf:{title:"Eingabeverlauf",sub:[["recent","Letzte Eingaben"],["archive","Archiv"]]},
 einstellungen:{title:"Einstellungen",sub:[["general","Allgemein"],["display","Darstellung"]]}
};
const ribbonMarkup={
 start:`<div class="ribbon-group"><button class="ribbon-button large" data-page="start"><span class="ribbon-symbol">⌂</span><span>Startseite</span></button><small>Arbeitsbereich</small></div><div class="ribbon-group"><button class="ribbon-button large" data-page="eingabe"><span class="ribbon-symbol">＋</span><span>Schnelleingabe</span></button><button class="ribbon-button large" data-page="verlauf"><span class="ribbon-symbol">◷</span><span>Verlauf</span></button><small>Eingaben</small></div><div class="ribbon-group"><button class="ribbon-button large" data-theme-action><span class="ribbon-symbol">◐</span><span>Darstellung</span></button><small>Ansicht</small></div>`,
 eingabe:`<div class="ribbon-group"><button class="ribbon-button large" data-page="start"><span class="ribbon-symbol">⌂</span><span>Übersicht</span></button><small>Navigation</small></div><div class="ribbon-group"><button class="ribbon-button large" data-sub="new"><span class="ribbon-symbol">＋</span><span>Neue Eingabe</span></button><small>Erfassung</small></div><div class="ribbon-group"><button class="ribbon-button large" data-sub="numbers"><span class="ribbon-symbol">№</span><span>Nummern</span></button><button class="ribbon-button large" data-sub="subjects"><span class="ribbon-symbol">☷</span><span>Sachbereiche</span></button><small>Grundlagen</small></div>`,
 verlauf:`<div class="ribbon-group"><button class="ribbon-button large" data-page="start"><span class="ribbon-symbol">⌂</span><span>Startseite</span></button><small>Navigation</small></div><div class="ribbon-group"><button class="ribbon-button large" data-sub="recent"><span class="ribbon-symbol">◷</span><span>Letzte Eingaben</span></button><button class="ribbon-button large" data-sub="archive"><span class="ribbon-symbol">▤</span><span>Archiv</span></button><small>Verlauf</small></div>`,
 einstellungen:`<div class="ribbon-group"><button class="ribbon-button large" data-page="start"><span class="ribbon-symbol">⌂</span><span>Startseite</span></button><small>Navigation</small></div><div class="ribbon-group"><button class="ribbon-button large" data-theme-action><span class="ribbon-symbol">◐</span><span>Darstellung</span></button><small>Ansicht</small></div>`
};
function setTheme(){const dark=root.dataset.theme==="dark";if(dark)delete root.dataset.theme;else root.dataset.theme="dark";localStorage.setItem("jf-express-theme",dark?"light":"dark")}
function renderSub(section,selected){sectionNav.innerHTML=sections[section].sub.map(([key,label])=>`<button class="subnav-item ${key===selected?"active":""}" data-sub="${key}" aria-current="${key===selected?"page":"false"}">${label}</button>`).join("")}
function subContent(section,key){
 const messages={
 overview:["Übersicht","Der zentrale Arbeitsbereich von JF Express."],
 status:["Projektstatus","Die Programmoberfläche steht als Grundlage. Nummern, Sachbereiche und die Datenanbindung werden anschließend festgelegt."],
 new:["Neue Eingabe","Die Eingabemaske wird eingerichtet, sobald Nummernkreise und Sachbereiche feststehen."],
 numbers:["Nummernkreise","Hier werden später die vorgesehenen Nummern und Kennzeichnungen verwaltet."],
 subjects:["Sachbereiche","Hier werden die Sachbereiche für die Schnelleingabe festgelegt."],
 recent:["Letzte Eingaben","Nach der Anbindung an JF Manager erscheinen hier die zuletzt übertragenen Vorgänge."],
 archive:["Archiv","Abgeschlossene und ältere Eingaben werden hier nachvollziehbar abgelegt."],
 general:["Allgemein","Allgemeine Programmeinstellungen."],
 display:["Darstellung","Zwischen heller und dunkler Darstellung wechseln."]
 };
 const [title,desc]=messages[key]||messages.overview;
 return `<div class="page-heading"><div><div class="eyebrow">JF EXPRESS · ${sections[section].title.toUpperCase()}</div><h1>${title}</h1><p>${desc}</p></div></div><div class="panel"><div class="panel-header"><h2>${title}</h2></div><div class="panel-body"><p>${desc}</p>${key==="display"?'<button class="secondary-btn" data-theme-action>Darstellung wechseln</button>':'<span class="status planned">In Vorbereitung</span>'}</div></div>`;
}
function render(page,sub=null){const section=sections[page]?page:"start";const selected=sub||sections[section].sub[0][0];breadcrumb.textContent=sections[section].title;navItems.forEach(n=>n.classList.toggle("active",n.dataset.page===section));ribbon.innerHTML=ribbonMarkup[section];renderSub(section,selected);appContent.innerHTML=section==="start"&&selected==="overview"?homeMarkup:`<div class="subpage">${subContent(section,selected)}</div>`;history.replaceState(null,"","#"+section+(selected!==sections[section].sub[0][0]?"-"+selected:""))}
document.addEventListener("click",event=>{const theme=event.target.closest("[data-theme-action]");if(theme){setTheme();return}const page=event.target.closest("[data-page]");if(page){render(page.dataset.page);return}const sub=event.target.closest("[data-sub]");if(sub){const section=Object.keys(sections).find(k=>sections[k].sub.some(([key])=>key===sub.dataset.sub));if(section)render(section,sub.dataset.sub)}});
const stored=localStorage.getItem("jf-express-theme");if(stored==="dark")root.dataset.theme="dark";
document.getElementById("themeToggle").addEventListener("click",setTheme);
document.getElementById("refreshButton").addEventListener("click",()=>{const part=location.hash.slice(1).split("-");render(part[0]||"start",part[1]||null)});
document.getElementById("closeButton").addEventListener("click",()=>{document.getElementById("sessionLabel").textContent="JF Express bleibt geöffnet";});
document.getElementById("minimizeButton").addEventListener("click",()=>document.querySelector(".desktop-app").classList.toggle("compact-view"));
document.getElementById("maximizeButton").addEventListener("click",()=>document.querySelector(".desktop-app").classList.toggle("maximized-view"));
const initial=location.hash.slice(1).split("-");render(sections[initial[0]]?initial[0]:"start",initial[1]||null);