# Neun Banner – Handy

Eigenständige Fassung nur fürs Handy (Querformat, ausgelegt auf das iPhone 13 Pro Max). Das PC-Spiel ist ein getrenntes Projekt.

## Auf dem iPhone einrichten

1. <https://null-zen.github.io/neun-banner-handy/> in **Safari** öffnen.
2. Auf **Teilen** tippen, dann **Zum Home-Bildschirm**.
3. Das Spiel über das neue Symbol starten und das Handy quer halten, die Kamera nach links. Nach dem ersten Start läuft es auch ohne Internet.

## Bedienung

- Karte auf die Fahnenspalte ziehen, oder antippen und dann die Spalte antippen. Noch einmal auf die Karte oder daneben tippen hebt die Auswahl auf.
- Eine gelegte Karte bleibt liegen. Sind beide Stapel leer, endet der Zug von selbst.
- Lange drücken zeigt eine Karte groß, bei Fahnen, Stapeln und Taktikzählern einen Hinweis.
- Linke Leiste: die Ablagen (oben Pakt, unten Allianz) und dazwischen der Taktikstapel mit den Zählern gespielter Taktikkarten (oben Pakt, unten Allianz). Ein Tipp auf eine Ablage zeigt alle abgelegten Karten groß im selben Fächer wie bei den Fahnen.
- Rechte Leiste: die Hand des Pakts (grün mit Schwertern Truppen, violett mit Auge Taktik), der Truppenstapel und die Knöpfe. „Passen“ erscheint nur, wenn es erlaubt ist.
- Das goldene Sechseck mit den drei Winkeln öffnet die Formationen.
- Stapel an einer Fahne antippen zeigt im eigenen Zug alle seine Karten groß, ein Tipp daneben schließt sie wieder. Eine Karte darin gedrückt halten zeigt sie mit ihrem Text, danach ist der Fächer wieder da. Lässt sich eine gewählte Handkarte dort anlegen, wird sie stattdessen gelegt.
- Listtaktik auf einen Stapel: im selben Fächer die gewünschte Karte antippen oder ziehen.
- Bannspruch: Karte des Pakts wählen, dann auf das Bannsiegel ziehen oder das Siegel antippen. Alles andere legt sie zurück.
- Portal: eigene Karte wählen, dann auf eine andere Fahne oder zum Abwerfen ins magische Tor rechts ziehen (oder antippen).
- Kundschafter: auf das Fernrohr rechts oder irgendwo aufs Feld ziehen, oder beides antippen. Zum Zurücklegen eine Handkarte ins Feld ziehen, sie fliegt von selbst auf ihren Stapel. Oder sie antippen, dann den leuchtenden Stapel.
- Tafeln und Info-Fenster schließen sich auch, wenn man daneben tippt; auf dem Feld löst dieser Tipp sonst nichts aus. Solange etwas offen ist, wartet der Pakt.
- Verlauf, Regeln und Optionen: Knopf **Menü**.
- Nach der Schlacht zeigt „Feld ansehen“ das Schlussfeld, „Weiter“ führt zurück.

## Bauen

- `npm run bauen` baut die Web-App nach `dist/seite/`.
- `node tools/build-single.js dist/NeunBanner-Handy.html` baut nur die einzelne HTML-Datei.
- `node tools/bake-images.js` und `node tools/bake-icons.js` malen Hintergrund und Symbol neu (brauchen Playwright).

## Prüfen und veröffentlichen

- `npm ci` und `npx playwright install chromium` richten die Tests einmalig ein, `npm test` startet sie: Regeln mit Hunderten simulierten Schlachten, dazu eine ganze Schlacht mit dem Finger, alle Tafeln, jeder Ton und der Start ohne Internet.
- Nach jeder Änderung auf `main` prüft GitHub Actions das Spiel in Chromium und in WebKit, der Technik von Safari. Nur wenn alles besteht, kommt die neue Fassung auf die Seite und als Release dazu.

Schriften: Grenze und Alegreya Sans, SIL Open Font License (Texte in `fonts/`).
