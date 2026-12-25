# MioLingo

Kleine Web-App zum täglichen Italienisch-Üben auf dem iPhone, mit Schwerpunkt auf Hören und Sprechen.

**App öffnen:** https://mgrundkoetter.github.io/MioLingo/

In Safari auf Teilen tippen, dann „Zum Home-Bildschirm“. Danach läuft sie auch ohne Internet. Der Lernstand liegt nur auf dem Gerät, ein Backup gibt es unter Einstellungen.

## Entwicklung

```sh
npm install
npm run dev
```

| Befehl | Zweck |
|---|---|
| `npm test` | Unit-Tests und Prüfung der Inhalte |
| `npm run test:e2e` | Browsertests mit iPhone-Profil (einmalig `npx playwright install webkit`) |
| `npm run lint`, `npm run typecheck` | Statische Prüfung |
| `npm run audio` | Fehlende oder geänderte Audiodateien erzeugen (braucht `uv` und `ffmpeg`) |
| `npm run audio:check` | Aussprache per Spracherkennung prüfen (Mac mit Apple Silicon) |

Jeder Push auf `main` wird nach grünen Tests veröffentlicht. Geplant wird über [Issues](https://github.com/mgrundkoetter/MioLingo/issues) und [Milestones](https://github.com/mgrundkoetter/MioLingo/milestones).

## Inhalte ergänzen

Jede Einheit ist eine Datei in `content/units/`. Nach einer Änderung an italienischen Texten `npm run audio` ausführen und die neuen Dateien mit einchecken.

```yaml
- id: s01
  it: "Vorrei un caffè, per favore."
  de: "Ich hätte gern einen Kaffee, bitte."
  alt: ["Per favore, vorrei un caffè."]  # weitere richtige Antworten
  gap: [un, una, uno]                    # Lückenwort, dann falsche Optionen
  why: "*Caffè* ist männlich, also *un*." # *Italienisch* wird abgesetzt. Begründung, Pflicht bei Lücken
  rule: un-una                           # Regel aus dieser oder einer früheren Lektion
```

Jede Lektion beginnt mit genau einer Regel (`rule`), die auf den vorigen aufbaut. Sie erscheint nach den neuen Wörtern und vor den Sätzen.

## Dank

Die Audiodateien sind mit [Piper](https://github.com/OHF-Voice/piper1-gpl) und der Stimme „Serena“ erzeugt, trainiert auf [serena-synthetic-it-27h](https://huggingface.co/datasets/committa/serena-synthetic-it-27h) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Die Schriften sind Bodoni Moda und Manrope (OFL).
