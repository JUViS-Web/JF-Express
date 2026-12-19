const pageContent = document.getElementById("pageContent");
const homeMarkup = pageContent.innerHTML;
const crumb = document.getElementById("crumb");
const navItems = [...document.querySelectorAll("[data-page]")];

const pages = {
  start: { title: "Übersicht", html: null },
  eingabe: {
    title: "Schnelleingabe",
    html: `<div class="eyebrow"><span class="eyebrow-line"></span> JF EXPRESS</div><h1>Schnelleingabe</h1><p class="lead">Hier entsteht der zentrale Eingabebereich. Welche Nummern und Sachbereiche aufgenommen werden, legen wir gemeinsam in der Detailplanung fest.</p><div class="section-heading"><div><span class="section-kicker">VORBEREITUNG</span><h2>Arbeitsbereich wird vorbereitet</h2></div></div><article class="module-card"><div class="module-icon orange">＋</div><h3>Noch keine Eingabemasken eingerichtet</h3><p>Die Eingabefelder und Abläufe werden erst nach Abstimmung der Sachbereiche umgesetzt.</p><span class="module-status">Grundgerüst · Detailplanung folgt</span></article>`
  },
  verlauf: {
    title: "Verlauf",
    html: `<div class="eyebrow"><span class="eyebrow-line"></span> ÜBERSICHT</div><h1>Eingabeverlauf</h1><p class="lead">Der Verlauf soll später die erfassten Vorgänge übersichtlich darstellen.</p><div class="section-heading"><div><span class="section-kicker">VERLAUF</span><h2>Noch keine Einträge</h2></div></div><article class="module-card"><div class="module-icon red">◷</div><h3>Hier ist noch nichts erfasst</h3><p>Nach der technischen Anbindung und Einrichtung der Eingaben erscheinen Vorgänge an dieser Stelle.</p></article>`
  },
  einstellungen: {
    title: "Einstellungen",
    html: `<div class="eyebrow"><span class="eyebrow-line"></span> SYSTEM</div><h1>Einstellungen</h1><p class="lead">Grundlegende Einstellungen für JF Express. Weitere Optionen werden im Verlauf der Planung ergänzt.</p><div class="section-heading"><div><span class="section-kicker">DARSTELLUNG</span><h2>Design</h2></div></div><article class="module-card"><div class="module-icon dark">◐</div><h3>Hell- und Dunkelmodus</h3><p>Über das Symbol oben rechts kann zwischen den Darstellungen gewechselt werden.</p></article>`
  }
};

function renderPage(page) {
  const selected = pages[page] || pages.start;
  crumb.textContent = selected.title;
  navItems.forEach(item => item.classList.toggle("active", item.dataset.page === page));
  if (page === "start") {
    pageContent.innerHTML = homeMarkup;
    location.hash = "start";
    return;
  }
  pageContent.innerHTML = `<div class="subpage">${selected.html}<footer class="footer"><span>JF Express</span><span>Eine Ergänzung zu JF Manager</span><span>Version 0.1 · Grundgerüst</span></footer></div>`;
  location.hash = page;
}

document.addEventListener("click", event => {\n  const trigger = event.target.closest("[data-page]");\n  if (trigger) renderPage(trigger.dataset.page);\n});

const root = document.documentElement;
const savedTheme = localStorage.getItem("jf-express-theme");
if (savedTheme === "dark") root.dataset.theme = "dark";
document.getElementById("themeToggle").addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  if (next === "dark") root.dataset.theme = "dark";
  else delete root.dataset.theme;
  localStorage.setItem("jf-express-theme", next);
});

const initialPage = location.hash.replace("#", "");
if (initialPage && initialPage !== "start" && pages[initialPage]) renderPage(initialPage);
