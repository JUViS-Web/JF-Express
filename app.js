import "./quick-entry.js?v=0.6-active-entry";
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm";

const SUPABASE_URL = "https://qtoggqoxggzcxvkocoap.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_fPiwo7_vH1pv1j6UJYuVdQ_Hqi-1IkG";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

const authGate = document.getElementById("authGate");
const authForm = document.getElementById("authForm");
const authMessage = document.getElementById("authMessage");
const loginPin = document.getElementById("loginPin");
const loginSubmit = document.getElementById("loginSubmit");
const desktopApp = document.getElementById("desktopApp");
const signOutButton = document.getElementById("signOutButton");
const sessionLabel = document.getElementById("sessionLabel");
const developmentNotice = document.getElementById("developmentNotice");
const developmentNoticeClose = document.getElementById("developmentNoticeClose");
const allowedRoles = ["admin", "leader", "jf_wart", "jf_stellvertreter", "betreuer", "jugendsprecher", "stv_jugendsprecher"];

let activeUserId = null;
let initializingUserId = null;
let currentOrganizationId = null;
let currentProfile = null;
let currentOrganization = null;

function showLogin(message = "Bitte gib deinen persönlichen PIN ein.") {
  activeUserId = null;
  currentOrganizationId = null;
  currentProfile = null;
  currentOrganization = null;
  window.JF_ORGANIZATION_ID = null;
  window.JF_EXPRESS = null;
  desktopApp.hidden = true;
  authGate.hidden = false;
  authMessage.textContent = message;
  sessionLabel.textContent = "Nicht angemeldet";
}

function showApp() {
  authGate.hidden = true;
  desktopApp.hidden = false;
  developmentNotice.hidden = false;
}

developmentNoticeClose.addEventListener("click", () => {
  developmentNotice.hidden = true;
});

function readFunctionError(error, data) {
  if (data?.error) return data.error;
  if (error?.context) {
    try {
      return error.context.clone().json().then(body => body?.error || body?.message || "");
    } catch {}
  }
  return error?.message || "";
}

async function initializeSession(session) {
  if (!session) {
    showLogin();
    return;
  }
  if (activeUserId === session.user.id && !desktopApp.hidden) return;
  if (initializingUserId === session.user.id) return;
  initializingUserId = session.user.id;
  authMessage.textContent = "Organisationszugang wird geprüft …";
  try {
    const { data: membership, error: membershipError } = await supabase
      .from("jf_platform_memberships")
      .select("organization_id,is_active")
      .eq("user_id", session.user.id)
      .maybeSingle();
    if (membershipError) throw membershipError;
    if (!membership || membership.is_active === false) {
      await supabase.auth.signOut();
      showLogin("Für dieses Konto ist keine aktive Jugendfeuerwehr zugeordnet.");
      return;
    }

    const organizationId = membership.organization_id;
    const [
      { data: organization, error: organizationError },
      { data: profile, error: profileError }
    ] = await Promise.all([
      supabase.from("jf_platform_organization_routes")
        .select("id,name,slug,status")
        .eq("id", organizationId)
        .maybeSingle(),
      supabase.from("profiles")
        .select("id,display_name,role,username,is_active,organization_id")
        .eq("id", session.user.id)
        .maybeSingle()
    ]);
    if (organizationError) throw organizationError;
    if (profileError) throw profileError;
    if (!organization || organization.status !== "active" || profile?.organization_id !== organizationId) {
      await supabase.auth.signOut();
      showLogin("Der Organisationszugang ist nicht aktiv oder konnte nicht eindeutig zugeordnet werden.");
      return;
    }
    if (!profile || profile.is_active === false || !allowedRoles.includes(profile.role)) {
      await supabase.auth.signOut();
      showLogin("Für dieses Benutzerkonto ist kein JF-Express-Zugang freigeschaltet.");
      return;
    }

    activeUserId = session.user.id;
    currentOrganizationId = organizationId;
    currentProfile = profile;
    currentOrganization = organization;
    window.JF_ORGANIZATION_ID = organizationId;
    window.JF_EXPRESS = {
      supabase,
      user: session.user,
      profile,
      organization,
      organizationId
    };
    showApp();
    sessionLabel.textContent = (profile.display_name || profile.username || "Angemeldet") + " · " + organization.name;
    const [initialPage, initialSub] = location.hash.slice(1).split("-");
    render(sections[initialPage] ? initialPage : "start", initialSub || null);
  } catch (error) {
    console.error("JF Express session initialization:", error);
    await supabase.auth.signOut().catch(() => {});
    showLogin("Die Verbindung zur gemeinsamen JF-Digital-Datenbank ist fehlgeschlagen: " + (error.message || "Bitte später erneut versuchen."));
  } finally {
    initializingUserId = null;
  }
}

authForm.addEventListener("submit", async event => {
  event.preventDefault();
  const pin = loginPin.value.trim();
  if (!/^[\p{L}\p{N}]{4,12}$/u.test(pin)) {
    authMessage.textContent = "Bitte einen PIN mit 4 bis 12 Buchstaben und/oder Zahlen eingeben.";
    loginPin.focus();
    return;
  }
  loginSubmit.disabled = true;
  authMessage.textContent = "PIN wird sicher geprüft …";
  try {
    // Die Organisation wird ausschließlich anhand des persönlichen PINs ermittelt.
    const { data, error } = await supabase.functions.invoke("jf-manager-pin-auth", {
      body: { action: "login", pin }
    });
    loginPin.value = "";
    if (error || !data?.session?.access_token || !data?.session?.refresh_token) {
      const detail = await readFunctionError(error, data);
      authMessage.textContent = detail || "Der PIN ist nicht korrekt oder nicht freigeschaltet.";
      return;
    }
    const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token
    });
    if (sessionError || !sessionData.session) {
      authMessage.textContent = "Die Sitzung konnte nicht hergestellt werden: " + (sessionError?.message || "Keine gültige Sitzung erhalten.");
      return;
    }
    await initializeSession(sessionData.session);
  } catch (error) {
    loginPin.value = "";
    authMessage.textContent = "Verbindungsfehler bei der Anmeldung: " + (error.message || "Bitte Verbindung prüfen.");
  } finally {
    loginSubmit.disabled = false;
  }
});

const appContent = document.getElementById("appContent");
const breadcrumb = document.getElementById("breadcrumbCurrent");
const navItems = [...document.querySelectorAll(".tabbar [data-page]")];
const ribbon = document.getElementById("ribbon");
const root = document.documentElement;
const homeMarkup = appContent.innerHTML;
const sections = {
  start: { title: "Start", items: [["overview", "Start", "▦"]] },
  schnelleingabe: { title: "Schnelleingabe", items: [["eingabe", "Eingabe", "＋"], ["pruefung", "Prüfung", "✓"], ["hinweise", "Hinweise", "ⓘ"], ["verzeichnis", "Verzeichnis", "▤"]] },
  protokoll: { title: "Protokoll", items: [["verlauf", "Verlauf", "◷"], ["archiv", "Archiv", "▣"]] },
  einstellung: { title: "Einstellung", items: [["allgemein", "Allgemein", "⚙"], ["erscheinungsbild", "Erscheinungsbild", "◐"]] }
};
const descriptions = {
  overview: ["Übersicht", "Der zentrale Arbeitsbereich von JF Express."],
  eingabe: ["Eingabe", "Hier entsteht die strukturierte Schnelleingabe für JF Manager."],
  pruefung: ["Prüfung", "Eingaben werden künftig vor der Übertragung auf Vollständigkeit und Plausibilität geprüft."],
  hinweise: ["Hinweise", "Wichtige Hinweise zu Eingaben, Nummernkreisen und Sachbereichen."],
  verzeichnis: ["Verzeichnis", "Übersicht der verfügbaren Nummern und Sachbereiche."],
  verlauf: ["Verlauf", "Nach der Anbindung an JF Manager erscheinen hier die zuletzt übertragenen Vorgänge."],
  archiv: ["Archiv", "Abgeschlossene und ältere Vorgänge werden hier nachvollziehbar abgelegt."],
  allgemein: ["Allgemein", "Allgemeine Programmeinstellungen."],
  erscheinungsbild: ["Erscheinungsbild", "Hier kann die Darstellung von JF Express angepasst werden."]
};
function setTheme() {
  const dark = root.dataset.theme === "dark";
  if (dark) delete root.dataset.theme;
  else root.dataset.theme = "dark";
  localStorage.setItem("jf-express-theme", dark ? "light" : "dark");
}
function render(page, selected = null) {
  const section = sections[page] ? page : "start";
  const active = selected || sections[section].items[0][0];
  breadcrumb.textContent = sections[section].title;
  navItems.forEach(item => item.classList.toggle("active", item.dataset.page === section));
  ribbon.innerHTML = sections[section].items.map(([key, label, icon]) =>
    `<button type="button" class="ribbon-button large ${key === active ? "selected" : ""}" data-sub="${key}" aria-current="${key === active ? "page" : "false"}"><span class="ribbon-symbol" aria-hidden="true">${icon}</span><span>${label}</span></button>`
  ).join("");
  if (section === "start" && active === "overview") {
    appContent.innerHTML = homeMarkup;
  } else if (active === "eingabe" && window.JF_EXPRESS_QUICK_ENTRY) {
    appContent.innerHTML = window.JF_EXPRESS_QUICK_ENTRY.view();
    window.JF_EXPRESS_QUICK_ENTRY.init(window.JF_EXPRESS);
  } else if (active === "verzeichnis" && window.JF_EXPRESS_QUICK_ENTRY) {
    appContent.innerHTML = window.JF_EXPRESS_QUICK_ENTRY.directoryView();
  } else {
    const [title, desc] = descriptions[active] || descriptions.overview;
    appContent.innerHTML = `<div class="page-heading"><div><div class="eyebrow">JF EXPRESS · ${sections[section].title.toUpperCase()}</div><h1>${title}</h1><p>${desc}</p></div></div><div class="panel"><div class="panel-header"><h2>${title}</h2></div><div class="panel-body"><p>${desc}</p>${active === "erscheinungsbild" ? '<button class="secondary-btn" data-theme-action>Darstellung wechseln</button>' : '<span class="status planned">In Vorbereitung</span>'}</div></div>`;
  }
  history.replaceState(null, "", "#" + section + (active !== sections[section].items[0][0] ? "-" + active : ""));
}

document.addEventListener("click", event => {
  const theme = event.target.closest("[data-theme-action]");
  if (theme) { setTheme(); return; }
  const page = event.target.closest("[data-page]");
  if (page) { render(page.dataset.page); return; }
  const sub = event.target.closest("[data-sub]");
  if (sub) {
    const section = Object.keys(sections).find(key => sections[key].items.some(([itemKey]) => itemKey === sub.dataset.sub));
    if (section) render(section, sub.dataset.sub);
  }
});
if (localStorage.getItem("jf-express-theme") === "dark") root.dataset.theme = "dark";
document.getElementById("themeToggle").addEventListener("click", setTheme);
document.getElementById("refreshButton").addEventListener("click", () => {
  const [page, sub] = location.hash.slice(1).split("-");
  render(page || "start", sub || null);
});
document.getElementById("closeButton").addEventListener("click", () => {
  sessionLabel.textContent = "JF Express bleibt geöffnet";
});
document.getElementById("minimizeButton").addEventListener("click", () => desktopApp.classList.toggle("compact-view"));
document.getElementById("maximizeButton").addEventListener("click", () => desktopApp.classList.toggle("maximized-view"));
signOutButton.addEventListener("click", async () => {
  signOutButton.disabled = true;
  const { error } = await supabase.auth.signOut();
  signOutButton.disabled = false;
  if (error) authMessage.textContent = "Abmeldung fehlgeschlagen: " + error.message;
});

supabase.auth.onAuthStateChange((_event, session) => {
  queueMicrotask(() => { void initializeSession(session); });
});
const { data: initialSession, error: initialSessionError } = await supabase.auth.getSession();
if (initialSessionError) showLogin("Anmeldestatus konnte nicht geladen werden: " + initialSessionError.message);
else await initializeSession(initialSession.session);
