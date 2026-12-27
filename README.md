# Die Zaubertafel

Ein interaktives Mathe-Lernspiel für Kinder (Klasse 1–6), das direkt im Browser läuft. Die Antwort wird mit Kreide auf die Tafel geschrieben, und die Tafel liest mit.

**▶️ [Jetzt spielen](https://johannesrabauer.github.io/l-die-zaubertafel/)**

## Features

- Schultafel mit Holzrahmen, Kreidestaub und Schwamm, dazu Kreidi, die Zauberkreide
- Handschrifterkennung nach einer kurzen Pause, mit einfachem Verbessern. Ist die Tafel unsicher, fragt sie nach und zählt keinen Fehler
- Eintippen über Zahlenfeld oder Tastatur als Alternative
- Aufgaben nach Klassenstufen 1–6, die sich dem Können anpassen, mit Tipps, Bildern und Lösungsweg
- Vier Spielmodi: Üben, Punkte, Zeit und Malen
- Jede gelöste Aufgabe bringt einen Stern. Mit Sternen wächst das eigene Tafelbild
- Funktioniert auf Computer, Tablet und Smartphone
- Keine Installation, kein Tracking, keine externen Abhängigkeiten. Alles Gespeicherte bleibt im Browser

## Technologie

Vanilla HTML5, CSS3 und JavaScript – kein Framework, kein Build-Schritt.

Zwei fertige Dateien im Repo wurden mit Skripten erzeugt. Die Skripte braucht man nur, wenn man etwas daran ändern möchte (Node.js genügt):

| Datei | Skript |
|-------|--------|
| `recognize-weights.js` – Gewichte der Handschrifterkennung | `node tools/train-digits.js 60000` |
| `kreide.woff` – eigene Kreideschrift | `node tools/build-font.js` |

## Lokal starten

Beliebigen statischen Server verwenden, z.B.:

```bash
npx serve .
```
