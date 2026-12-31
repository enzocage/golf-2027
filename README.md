# Marea · Golf im Mittelmeerlicht

Ein Golftag auf einer Mittelmeerinsel. Das Projekt entsteht mit [Blood](https://github.com/anomalyco/blood) und einem WebAssembly-Build für den Browser.

## Erster Meilenstein · Ballflug

Der physikalische Kern in [engine/flight.blood](engine/flight.blood) integriert Luftwiderstand, Magnus-Auftrieb, Seitendrall und Wind mit 60 festen Zeitschritten pro Sekunde. Die Messstrecke prüft zehn Schläger auf einer ebenen Fläche. Die Flugweite des Drivers beträgt bei Windstille 223 m.

Für den Quellbau werden Blood 0.0.28, Clang und wasm-ld benötigt.

```sh
npm run check:engine
npm run engine
npm test
```

## Zweiter Meilenstein · Der Platz

Alle 18 Bahnen liegen in [engine/course.blood](engine/course.blood). Zweimal Par 36, zusammen 6.100 Meter. [engine/play.blood](engine/play.blood) berechnet die komplette Spur eines Schlags einschließlich Wind, Boden, Hindernissen, Ausrollen, Wasserkontakt und Lochrand. Der typisierte [Browser-Adapter](src/engine.ts) liest diese Daten aus dem mitgelieferten WebAssembly-Modul. Die Tests laufen mit Node ab 22.12 und `npm ci`.
