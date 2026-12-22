# Neun Banner – Handy

Eigenständige Fassung nur fürs Handy (Querformat, ausgelegt auf das iPhone 13 Pro Max). Das PC-Spiel ist ein getrenntes Projekt.

## Auf dem iPhone einrichten

1. <https://null-zen.github.io/neun-banner-handy/> in **Safari** öffnen.
2. Auf **Teilen** tippen, dann **Zum Home-Bildschirm**.
3. Das Spiel über das neue Symbol starten und das Handy quer halten, die Kamera nach links. Nach dem ersten Start läuft es auch ohne Internet.

## Bedienung

- Karte auf die Fahnenspalte ziehen, oder antippen und dann die Spalte antippen. Noch einmal auf die Karte tippen bricht ab.
- Lange drücken zeigt eine Karte groß, bei Fahnen, Stapeln und dem Punktestand einen Hinweis.
- Am linken Rand stehen die gewonnenen Fahnen (oben Pakt, unten Allianz), oben rechts die Handkarten des Pakts: grün Truppen, violett Taktik.
- Verlauf, Ablage, Regeln und Optionen: Knopf **Menü**.

## Bauen

- `node tools/build-app.js` baut die Web-App nach `docs/`.
- `node tools/build-single.js dist/NeunBanner-Handy.html` baut nur die einzelne HTML-Datei.
- `node tools/bake-images.js` und `node tools/bake-icons.js` malen Hintergrund und Symbol neu (brauchen Playwright).

Schriften: Grenze und Alegreya Sans, SIL Open Font License (Texte in `fonts/`).
