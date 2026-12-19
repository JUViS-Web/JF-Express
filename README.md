# JF Express

**JF Express** ist die ergänzende Schnelleingabe-Plattform für JF Manager.

## Design und Oberfläche

JF Express verwendet dieselbe Windows-orientierte Programmstruktur wie JF Manager:

- Titelleiste mit Logo und Fenstersteuerung
- Schnellzugriffsleiste
- Horizontales Registerkarten-Menü
- Funktionsmenüband (Ribbon) mit Symbolgruppen
- Zentrale Arbeitsfläche mit Status- und Inhaltsbereichen
- Statusleiste am unteren Fensterrand

Die eigenständige Farbwelt von JF Express besteht aus Orange, Rot, Anthrazit und neutralen Grautönen. Das originale JF-Express-Logo ist eingebunden. Ein Hell- und Dunkelmodus ist vorbereitet.

## Projektstand

Die erste Datenbankanbindung ist eingebaut: Mitglieder, Betreuerprofile, Erziehungsberechtigte und Bekleidung können aus der gemeinsamen JF-Datenbank geladen und neue Datensätze über die vorhandenen Tabellen angelegt werden. Die SB-/KZ-Zuordnung bleibt bis zur verbindlichen Festlegung des SEVO-Verzeichnisses gesperrt, damit keine falschen Datenbankfelder verändert werden.

## Technische Grundlage

- HTML, CSS und JavaScript
- Responsive Darstellung für Desktop, Tablet und Smartphone
- PWA-Grundkonfiguration
- Hell- und Dunkelmodus

## Projektstruktur

- `index.html` – Programmfenster und Seitenstruktur
- `styles.css` – Windows-orientiertes Designsystem
- `app.js` – Anmeldung, Navigation und Darstellungsmodus
- `quick-entry.js` – Datensatzauswahl und Schnelleingabe mit gemeinsamer JF-Datenbank
- `manifest.webmanifest` – PWA-Metadaten
- `assets/jf-express-logo.webp` – Originales Logo

## Hinweis

Die aktuelle Version ist ein UI-Grundgerüst. Es werden noch keine produktiven Daten gespeichert oder an JF Manager übertragen.
