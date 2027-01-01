# Herkunft der Naturmodelle

Die Auswahl enthält 112 Modelle aus vier ausdrücklich mit [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) veröffentlichten Archiven. Der [Katalog](../public/nature/catalog.json) verknüpft jeden deutschen Anzeigenamen mit dem Kürzel der Sammlung und dem ursprünglichen Modellnamen. Das Kürzel `marea` kennzeichnet die [122 eigens für die Insel entworfenen Formen](../src/nature).

Die Marea-Modelle 109 bis 112 entstehen in [geology.ts](../src/nature/geology.ts). Bei den 14 CC0-Felsen 113 bis 126 verbindet [weathering.ts](../src/nature/weathering.ts) zunächst gemeinsame Kanten, verfeinert die Flächen und arbeitet Schichten, Spalten und verwitterte Ecken heraus. Die GLB-Quelldateien bleiben unverändert. Atelier, Einzel-Export und Golfkurs verwenden die bearbeiteten Formen.

Die [27 Inseltiere und die Möwe](../src/nature/creatures) sind eigene, prozedural modellierte Figuren. Drei Detailstufen teilen sich pro Art ein Skelett mit denselben Gelenken. Das Naturatelier zeigt die hochauflösende Form einzeln oder zu zweit und verwendet in der Sammlung vereinfachte Geometrie. Der Einzel-Export enthält eine statische Ruhepose mit den Farben und Normalen der Figur.

Beim Besuch **Auf dem Platz** wählt die [Standortliste](../src/nature/residents.ts) ein bestimmtes Tier aus den regulär für eine Bahn berechneten Gruppen. Die Kamera folgt dessen Position. Das Atelier blendet für die Nahaufnahme störende Vordergrundpflanzen aus. Die [132 Standardfavoriten](naturauswahl.txt) bleiben in der Kategorie **Spielauswahl** unabhängig von der persönlichen Merkliste sichtbar.

![Alle 234 Modelle mit Kennung und Herkunft](natur.png)

| Sammlung | Herkunft und Ausgabe | Enthalten | Lizenzbeleg |
| --- | --- | ---: | --- |
| `kenney` | [Kenney · Nature Kit 2.1](https://opengameart.org/content/nature-kit) · [Archiv](https://opengameart.org/sites/default/files/Nature%20Kit%20%282.1%29.zip) | 46 | License.txt |
| `quaternius` | [Quaternius · Ultimate Nature Pack, Juni 2019](https://opengameart.org/content/low-poly-nature-pack-1) · [Archiv](https://opengameart.org/sites/default/files/ultimate_nature_pack_by_quaternius_1.zip) | 36 | License.txt in der Ausgabe von 2019 |
| `sjolle` | [sjolle · Squareish Design, Low Poly Nature Pack](https://opengameart.org/content/low-poly-nature-pack-0) · [Archiv](https://opengameart.org/sites/default/files/squareishdesignassets.zip) | 22 | CC0 auf der Veröffentlichungsseite |
| `fabinho` | [FabinhoSC · Low Poly Nature Group](https://opengameart.org/content/low-poly-nature-group) · [Archiv](https://opengameart.org/sites/default/files/lowpolynaturegroup.zip) | 8 | Read.txt |

Die Angaben beziehen sich auf die verlinkten Ausgaben. Für spätere Neuauflagen oder andere Werke derselben Autorinnen und Autoren können andere Nutzungsbedingungen gelten.

## Aufbereitung

Die vier GLB-Dateien enthalten je ein auswählbares Objekt pro Szene-Knoten. Die lange Achse misst eine Einheit, der Fuß steht bei y = 0. Das Spiel skaliert die Modelle entsprechend ihrer Verwendung. Materialfarben und Farbpaletten wurden in lineare Farben an den Eckpunkten umgerechnet. Das Licht wird im Spiel berechnet. Die Quelldateien bleiben bei den Urhebern.

Zum Nachbauen die vier verlinkten Archive in einem Ordner als `nature-kit.zip`, `low-poly-nature-pack-1.zip`, `low-poly-nature-pack-0.zip` und `low-poly-nature-group.zip` ablegen. Das [Konvertierskript](../scripts/nature.py) benötigt Python 3, NumPy und Pillow. Es prüft die SHA-256-Summen vor dem Einlesen. Der übliche Spiel-Build benötigt diese Werkzeuge und Downloads nicht.

```sh
python3 scripts/nature.py /pfad/zu/archiven
npm test
PROOF=docs/natur.png npm run thumbnails
```

Die Vorschaubilder stammen aus derselben Geometrie wie die 3D-Ansicht. Zum erneuten Rendern ist Chromium nötig. Der Pfad lässt sich über `CHROMIUM` setzen.
