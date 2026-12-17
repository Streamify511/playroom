# PLAYROOM — iPad Game Launcher

Ein lokaler, installierbarer PWA-Prototyp mit echter IndexedDB-Speicherung für **eigenständige HTML-Dateien**.

## Voraussetzungen
- Node.js 20 oder neuer
- Safari auf iPadOS für den späteren Praxistest
- Hosting über HTTPS (z. B. GitHub + Netlify/Vercel)

## Lokal starten
```bash
npm ci
npm run dev
```
Vite zeigt eine lokale URL an. Zum Produktions-Build:
```bash
npm run build
npm run preview
```
Der fertige Build liegt in `dist/`.

## Auf Netlify veröffentlichen
Das GitHub-Repository in Netlify importieren. Die Projektdateien liegen direkt im Repository-Stamm; das Basisverzeichnis bleibt leer. Der Build-Befehl ist `npm run build`, das Veröffentlichungsverzeichnis ist `dist`. Das ZIP-Archiv muss für den Build nicht entpackt werden.

## iPad installieren
1. Die veröffentlichte HTTPS-Adresse in Safari öffnen.
2. Teilen-Symbol antippen.
3. „Zum Home-Bildschirm“ auswählen.
4. „Hinzufügen“ antippen.

## Updates
Änderungen committen und nach GitHub pushen:
```bash
git add .
git commit -m "Update"
git push
```
Netlify/Vercel baut nach dem Push automatisch neu. Bei hartnäckigen alten Assets Safari schließen und die Website erneut öffnen; Service-Worker-Version in `public/sw.js` bei größeren Updates erhöhen.

## Aktueller Funktionsumfang
- HTML/HTM-Datei lokal importieren (aktuell mit vorsichtiger 200-MB-Grenze)
- Import wird in IndexedDB abgelegt und bleibt nach Reload normalerweise erhalten
- Suche, Favoriten, Sortierung, zuletzt gestartet
- Spielstart in einem sandboxed iframe
- Löschen einzelner Spiele
- Speicherverbrauch der gespeicherten Dateien plus Browser-Schätzung
- Bibliotheks-Metadaten exportieren
- PWA-Manifest, Service Worker und Installationshinweis

## Bewusste Einschränkungen / Sicherheit
- **Keine** ZIP-, RAR- oder 7Z-Extraktion. Insbesondere keine 15–100-GB-Archive: Browser-Speicherlimits, Quoten, Eviction und fehlende verlässliche Streaming-Entpackung machen ein solches Versprechen unseriös.
- Keine EXE-Ausführung; Windows-Spiele laufen nicht nativ in iPadOS.
- Einzelne WASM-Dateien sind keine vollständigen Spiele. Sie benötigen einen passenden Loader, Assets und eine Web-Oberfläche.
- HTML-Spiele mit separaten Assets/Ordnern funktionieren nicht als einzelne HTML-Datei. Der Importer akzeptiert nur eigenständige HTML-Dokumente.
- Der Player ist sandboxed, aber keine vollständige Sicherheits-Sandbox gegen alle Browser-/Web-Risiken. Importierte HTML-Seiten können versuchen, Netzwerkressourcen zu laden. Nur vertrauenswürdige Dateien verwenden.
- Keine automatische Spielzeitmessung, Controller-Mapping, Cloud-Saves, Cover-Metadaten, Backup der Spieldateien oder Restore.
- Browser-Speicher kann von iPadOS bei Platzmangel entfernt werden. Export der Bibliothek enthält nur Metadaten, keine Spiel-Binärdaten.
- iPadOS-spezifische Installations-, Offline-, Controller- und Speichertests müssen auf echten Geräten durchgeführt werden.

## Vor öffentlichem Einsatz
Security Review und echte iPadOS-Tests durchführen. Für produktive Archiv-Imports braucht es eine dedizierte, begrenzte Streaming-Extraktionspipeline (z. B. OPFS + geprüfte WASM-Bibliothek) mit Limits für entpackte Größe, Dateianzahl, Pfade und Kompressionsverhältnis. Nicht einfach `file.arrayBuffer()` auf große Archive anwenden.
