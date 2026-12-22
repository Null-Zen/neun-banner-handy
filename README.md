# Neun Banner – Handy

Eigenständige Fassung nur fürs Handy (Querformat, ausgelegt auf das iPhone 13 Pro Max). Das PC-Spiel ist ein getrenntes Projekt.

## Auf dem iPhone einrichten

1. <https://null-zen.github.io/neun-banner-handy/> in **Safari** öffnen.
2. Auf **Teilen** tippen, dann **Zum Home-Bildschirm**.
3. Das Spiel über das neue Symbol starten und das Handy quer halten, die Kamera nach links. Nach dem ersten Start läuft es auch ohne Internet.

## Bedienung

- Karte auf die Fahnenspalte ziehen, oder antippen und dann die Spalte antippen. Noch einmal auf die Karte tippen bricht ab.
- „Zurück“ hebt die Auswahl einer Karte auf und nimmt nach dem Ausspielen den eigenen Zug zurück, solange noch keine Karte gezogen wurde. Die golden umrandete Karte lässt sich auch wieder auf die Hand ziehen.
- Lange drücken zeigt eine Karte groß, bei Fahnen, Stapeln, Punktestand und Taktikzählern einen Hinweis.
- Neben dem Feld, durch Messingleisten abgetrennt: links die Ablagen (oben Pakt, unten Allianz) und der Truppenstapel, rechts die Hand des Pakts, der Taktikstapel mit den Zählern (oben Pakt, unten Allianz) und die Knöpfe. Ein Tipp auf eine Ablage zeigt alle abgelegten Karten größer.
- Das bunte Sechseck öffnet die Formationen.
- Listtaktik auf einen Stapel: Antippen zeigt alle Karten der Reihe groß, dann die gewünschte antippen oder ziehen.
- Bannspruch: Karte des Pakts wählen, dann auf das Bannsiegel ziehen oder das Siegel antippen. Alles andere legt sie zurück.
- Portal: eigene Karte wählen, dann auf eine andere Fahne oder zum Abwerfen ins magische Tor rechts ziehen (oder antippen).
- Kundschafter: auf das Fernrohr rechts oder irgendwo aufs Feld ziehen, oder das Fernrohr antippen.
- Menütafeln schließen sich auch, wenn man neben die Tafel tippt.
- Am linken Rand stehen die gewonnenen Fahnen (oben Pakt, unten Allianz), oben rechts die Handkarten des Pakts: grün mit Schwertern Truppen, violett mit Auge Taktik.
- Verlauf, Ablage, Regeln und Optionen: Knopf **Menü**.

## Bauen

- `node tools/build-app.js` baut die Web-App nach `docs/`.
- `node tools/build-single.js dist/NeunBanner-Handy.html` baut nur die einzelne HTML-Datei.
- `node tools/bake-images.js` und `node tools/bake-icons.js` malen Hintergrund und Symbol neu (brauchen Playwright).

Schriften: Grenze und Alegreya Sans, SIL Open Font License (Texte in `fonts/`).
