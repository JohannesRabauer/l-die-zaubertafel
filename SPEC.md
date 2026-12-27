# Die Zaubertafel – Technische Spezifikation

## 1. Übersicht

**Die Zaubertafel** ist ein interaktives Mathe-Lernspiel für Kinder (Klasse 1–6), das direkt im Browser läuft. Es simuliert eine grüne Schultafel, auf der Kinder mit Kreide schreiben, rechnen und zeichnen können. Das Spiel wird als statische Single-Page-Application über GitHub Pages bereitgestellt.

**Technologie:** Reines HTML5, CSS3, JavaScript (Vanilla, kein Framework). Kein Backend, kein Build-Schritt.

**Ziel-URL:** `https://johannesrabauer.github.io/l-die-zaubertafel/`

---

## 2. Architektur

```
/
├── index.html            # Alle Ansichten und gezeichneten Figuren (SVG)
├── style.css             # Alle Styles
├── app.js                # Hauptlogik (Spielmodi, UI-Steuerung)
├── canvas.js             # Schreibfläche (Striche, Kreide, Schwamm, Staub)
├── recognize.js          # Handschrifterkennung aus den Strichen
├── recognize-weights.js  # Gewichte dazu (erzeugt)
├── math.js               # Aufgaben, Prüfung, Lösungswege
├── help.js               # Bilder zu den Aufgaben (Punkte, Zahlenstrahl, ...)
├── pictures.js           # Zeichnungen des Tafelbilds
├── rewards.js            # Punkte, Serien, Rekorde, Sterne
├── sound.js              # Töne (Web Audio)
├── kreide.woff           # Eigene Kreideschrift (erzeugt)
└── tools/                # Skripte für die erzeugten Dateien
```

---

## 3. Benutzeroberfläche

### 3.1 Startbildschirm

- Tafel im Holzrahmen, Titel in Kreideschrift, Kreidi, Altersangabe, Impressum und Datenschutz
- **Klasse:** 1, 2, 3, 4, 5–6, Frei. **Spiel:** Üben (vorgewählt), Punkte, Zeit, Malen
- **Start-Button:** heißt "Wähle deine Klasse", solange die Klasse fehlt, und zeigt beim Antippen auf die Auswahl. Malen geht ohne Klasse
- Sterne-Button: führt zum gesammelten Tafelbild

### 3.2 Spielbildschirm

| Bereich | Inhalt |
|---------|--------|
| Kopfzeile | Zurück, Klasse, Uhr (Zeit), Punkte, Sterne, Ton |
| Aufgabe | Aufgabe mit Antwortfeld. Das Gelesene erscheint im Feld, Antippen verbessert es |
| Kreidi | Sprechblase mit Anleitung, Tipp und Lösungsweg, darunter das Bild zur Aufgabe |
| Schreibfläche | Bei schriftlichen Aufgaben mit "Platz zum Rechnen", der nicht gelesen wird |
| Ablage | Kreide, Schwamm, Alles weg, Tippen, Tipp (Malen: fünf Farben und Zaubern) |

Querformat: Aufgabe links, Schreibfläche rechts. Hochformat: übereinander.

---

## 4. Funktionale Anforderungen

### 4.1 Tafel (Canvas)

| Feature | Beschreibung |
|---------|-------------|
| Zeichnen | Maus/Touch-Eingabe → weiße Linie auf grünem Canvas |
| Kreide-Effekt | Weiche Kurve mit Kreidekorn, schnelle Striche sind dünner, Stifte mit Druck zeichnen dicker |
| Radierer | Schwamm löscht in 24px-Radius und teilt dabei die Striche |
| Alles löschen | Wisch-Animation (von links nach rechts), dann leere Tafel mit leichtem Schleier |
| Responsiv | Canvas füllt die Schreibfläche in der vollen Auflösung des Bildschirms |
| Touch-Support | `touchstart`, `touchmove`, `touchend` Events behandeln |
| Pointer Events | `pointerdown`, `pointermove`, `pointerup` als primäre Events |

### 4.2 Aufgabengenerierung

Jede Klasse hat drei Stufen. Vier richtige Antworten in Folge führen eine Stufe höher, zwei Aufgaben mit Fehlern eine Stufe zurück. Zeichen wie in der Schule: `·` und `:`.

| Klasse | Inhalt |
|--------|--------|
| 1 | Plus, Minus, Ergänzen, Nachbarzahlen bis 10, dann bis 20, dann mit Zehnerübergang |
| 2 | Plus, Minus, Ergänzen bis 100, Zahlenreihen, Verdoppeln, Halbieren, erste Malreihen |
| 3 | Einmaleins, Teilen, Teilen mit Rest, Rechnen bis 1000, kurze Textaufgaben |
| 4 | Schriftlich Plus, Minus, Mal, Teilen durch einstellige Zahlen (auch mit Rest), Runden, Textaufgaben |
| 5–6 | Brüche, Dezimalzahlen, Prozent, negative Zahlen, Punkt vor Strich |
| Frei | Rechenart und Zahlenraum (10 bis 10 000) selbst wählen |

In Klasse 1 bis 4 gibt es keine negativen Ergebnisse und keine Kommazahlen.

### 4.3 Antwort-Erkennung

- **Primär:** Handschrift. 0,75 s nach dem letzten Strich wird gelesen
- Ist das Gelesene richtig, geht es sofort weiter. Sonst fragt Kreidi nach, geprüft wird erst mit "Prüfen"
- **Unsicher gelesene Ziffern** sind rosa. Vor einem Fehler fragt die Tafel immer erst nach
- **Alternative:** Zahlenfeld oder Tastatur
- Ergebnis und Rest sowie Zähler und Nenner haben eigene Felder. Brüche dürfen ungekürzt sein, sonst wird genau verglichen

### 4.4 Spielmodi

#### Üben
- Unbegrenzte Aufgaben ohne Uhr. Nach Fehlern Tipp und Bild, nach dem dritten Fehler der Lösungsweg
- Nicht gelöste Aufgaben kommen später noch einmal

#### Punkte
- Richtige Antwort: +10 Punkte. Serie ohne Fehler: 3× → +5, 5× → +10, 10× → +20 extra
- Rekord wird gespeichert. Der Zurück-Button zeigt das Ergebnis

#### Zeit
- 30, 60 oder 120 Sekunden. Die Uhr läuft nur, solange eine Aufgabe offen und das Spiel sichtbar ist
- Am Ende Zusammenfassung mit Rekord (eigener Rekord je Zeit)

#### Malen
- Fünf Farben, Schwamm und "Zaubern" (das Bild tanzt). Das Bild bleibt gespeichert

---

## 5. Feedback und Motivation

- Richtig: Stern, Funken, Kreidi freut sich, der Schwamm wischt die Tafel
- Falsch: ruhiger Hinweis, kein Punktabzug
- Alle gelösten Aufgaben zählen als Sterne. 16 Zeichnungen (ab 3 bis 250 Sternen) füllen das Tafelbild

---

## 6. Persistenz (localStorage)

| Schlüssel | Inhalt |
|-----------|--------|
| `zaubertafel_settings` | `{ grade, mode, time, pad, ops, max }` |
| `hs_<klasse>_<modus>` | Rekord. Zeit mit 30 oder 120 s: `hs_<klasse>_zeit_30` bzw. `_120` |
| `zaubertafel_fortschritt` | `{ stars, levels }` |
| `zaubertafel_ton` | `an` oder `aus` |
| `zaubertafel_bild` | Zeichnung aus dem Modus Malen |

Fehlende oder beschädigte Werte werden durch Startwerte ersetzt.

---

## 7. Responsive Design

Die Striche werden als Punkte gespeichert und bei jeder neuen Größe neu gezeichnet. Beim Drehen geht nichts verloren.

### Touch-Optimierung
- Alle Buttons: min. 44×44px
- Kein Hover-abhängiges UI
- Touch-Delay entfernt (`touch-action: manipulation`)
- Scroll-Lock während Tafel-Interaktion (`preventDefault` auf Canvas)

---

## 8. Barrierefreiheit

- Semantisches HTML5 (`<main>`, `<nav>`, `<button>`, `<label>`)
- ARIA-Labels für Canvas und interaktive Elemente
- Fokus-Management bei Moduswechsel
- Kontrastverhältnis ≥ 4.5:1 für Text
- Tastatur-Navigation für Eingabefeld und Buttons
- `prefers-reduced-motion`: Animationen deaktivieren

---

## 9. Performance

- Kein Framework, kein Bundler → sofortige Ladezeit
- Canvas statt DOM für Zeichenfläche
- RequestAnimationFrame für flüssige Zeichnung
- Gesamtgröße < 200KB, ohne Bilddateien
- Keine externen Abhängigkeiten

---

## 10. Deployment

### GitHub Actions Workflow
- **Trigger:** Push auf `main`
- **Aktion:** Inhalte des Root-Verzeichnisses als GitHub Pages Artifact hochladen
- **Methode:** `actions/upload-pages-artifact` + `actions/deploy-pages`
- **Keine Build-Phase nötig** (statische Dateien)

### Voraussetzungen
- GitHub Pages aktiviert (Source: GitHub Actions)
- Repository Settings → Pages → Source: "GitHub Actions"

---

## 11. Nicht-funktionale Anforderungen

| Anforderung | Zielwert |
|-------------|----------|
| Ladezeit | < 1s (First Contentful Paint) |
| Unterstützte Browser | Chrome 90+, Firefox 90+, Safari 14+, Edge 90+ |
| Offline-fähig | Nein (kein Service Worker in v1) |
| Datenschutz | Keine externen Requests, keine Tracking, nur localStorage |
| Sprache | Deutsch |
| Schriftart | Eigene Kreideschrift aus dem Repo (keine externen Fonts laden) |

---

## 12. Abgrenzung (Out of Scope für v1)

- Mehrspieler-Modus
- Benutzerkonten / Server-seitige Speicherung
- Offline-Modus (Service Worker)
- Druckfunktion
- Eltern-Dashboard / Statistiken
