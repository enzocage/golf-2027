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
