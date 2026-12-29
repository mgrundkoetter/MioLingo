# Rangliste

Kleiner Dienst für die gemeinsame Rangliste im Paare-Sprint. Er läuft auf Cloudflare Workers mit der Datenbank D1, beides im kostenlosen Tarif. Die App selbst bleibt auf GitHub Pages.

## Einrichten

1. Anmelden: `npx wrangler@4 login`
2. Datenbank in der EU anlegen: `npm run rangliste:anlegen`. Die ausgegebene `database_id` in `wrangler.jsonc` eintragen.
3. Tabelle anlegen und Dienst veröffentlichen: `npm run rangliste:deploy`. Beim ersten Mal fragt Wrangler nach einem Namen für die Adresse `*.workers.dev`.
4. In `.env` die Adresse des Dienstes ohne Schrägstrich am Ende eintragen, dazu Name und E-Mail für den Hinweis zum Datenschutz. Beides ist öffentlich sichtbar.

Erst mit beiden Angaben in `.env` zeigt die App die Rangliste.

## Lokal ausprobieren

`npm run rangliste:dev` startet Dienst und Datenbank auf Port 8787. Dazu in einem zweiten Terminal:

```sh
VITE_RANGLISTE=http://localhost:8787 VITE_RANGLISTE_KONTAKT=Test npm run dev
```

## Aufrufe

Alle per `POST` mit JSON im Text. Ohne eigenen `Content-Type` spart sich der Browser die Voranfrage, die sonst als Aufruf zählt.

| Adresse | Inhalt | Antwort |
|---|---|---|
| `/melden` | `device`, `group`, `name`, `language`, `week`, `level`, `pairs` | 204 |
| `/liste` | `device`, `group`, `week` | Einträge der Woche in allen Sprachen |
| `/auskunft` | `device` | alle Einträge des Geräts |
| `/umbenennen` | `device`, `name` | 204, alle Einträge des Geräts tragen den neuen Namen |
| `/loeschen` | `device` | 204, alle Einträge des Geräts sind weg |

## Schutz und Grenzen

- Eine Gruppe entsteht mit dem ersten Ergebnis. Ihr Code hat acht zufällige Zeichen, wer ihn kennt, sieht die Liste.
- Gespeichert wird nur die Prüfsumme der Gerätekennung. Der Dienst speichert keine IP-Adressen und führt keine Protokolle.
- Der Dienst lehnt mehr als 150 Paare, mehr als 100 Einträge je Gruppe und Woche und mehr als 20 Aufrufe je Gerät und Minute ab. Geschummelte Werte darunter erkennt er nicht.
- Einträge verschwinden zwei Wochen nach dem Ende ihrer Woche.
