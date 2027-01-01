# Marea · Golf im Mittelmeerlicht

Spiele 18 Löcher vom Morgenlicht am Meer bis zur Heimkehr in den Hafen. Schlage den Ball über die Kleine Bucht und durch die Bögen eines verfallenen Aquädukts. Brisa, die Ziege, trägt deine Schläger. [Blood](https://github.com/anomalyco/blood) berechnet die Schläge im Browser über WebAssembly.

**[Offline-Version laden](https://github.com/enzocage/marea-golf/raw/refs/heads/main/index.html)** · [Steuerung](#spielen) · [Inselbuch](#inselbuch) · [Spielfiguren](#spielfiguren) · [Brisa](#brisa) · [Vollbild](#vollbild) · [Auf dem Handy](#auf-dem-handy) · [Naturatelier](#naturmodelle) · [Inseltiere](#tiere-der-insel) · [Entwicklung](#entwicklung)

![Startbildschirm mit Livia und Brisa über der Bucht](docs/screenshots/marea.png)

## Spielen

**[index.html herunterladen](https://github.com/enzocage/marea-golf/raw/refs/heads/main/index.html)** und die gespeicherte Datei in einem aktuellen Browser mit WebGL 2 öffnen. Alle 18 Bahnen, die Naturmodelle, neun Musikstücke und der Blood-Kern sind enthalten. Das Spiel benötigt nach dem Download keine Verbindung. **Abschlagen** startet die erste Runde an der Kleinen Bucht. Unter **Runde wählen** findest du die drei Inselperlen (3, 8 und 16), die ersten oder letzten neun Bahnen, den ganzen Inseltag über 18 Loch und das Training auf einer einzelnen Bahn.

![Das Vollbildsymbol liegt am Abschlag direkt links neben dem Menü](docs/screenshots/abschlag.png)

Ein Klick auf den Lochnamen oder **K** öffnet die Scorekarte. Unter **Menü → Bahn wählen** beginnt eine freie Runde an einer beliebigen Bahn. **Menü → Startseite** bringt dich zur Auswahl zurück.

Nach jedem Schlag speichert Marea den Spielstand im aktuellen Browser. **Weiterspielen** stellt auch Wetter und Replay wieder her. Eine neue Runde ersetzt den Spielstand mit dem ersten Schlag. Bei gesperrtem Browserspeicher gilt der Spielstand nur für das aktuelle Fenster. Auf der Startseite lässt sich die zuletzt abgeschlossene Scorekarte über das Notizbuch aufrufen.

| Aktion | Eingabe |
| --- | --- |
| Zielen | A und D oder Pfeiltasten links und rechts |
| Schläger wechseln | W und S oder Mausrad |
| Empfohlene Linie | R oder Fadenkreuz |
| Möwenblick | V, dann Ziel antippen und mit dem Mausrad zoomen |
| Kurve und Höhe | Q, dann etwa Draw und flache Flugbahn kombinieren |
| Schwung | Maus oder Finger nach unten ziehen und durch den Startpunkt zurückschwingen |
| Drei-Klick | 3× Leertaste oder die gelbe Taste für Start, Kraft und Treffmoment |
| Wetter und Wind | Windanzeige rechts oben |
| Lautstärke | Lautsprechersymbol |
| Letzter Schlag | Replay oder P |
| Vollbild ein oder aus | F oder das Vollbildsymbol, im Naturatelier Umschalt + F |
| Spielfigur wählen | G oder Menü → Spielfigur |
| Scorekarte | K oder Bahnname oben links |
| Schläge des Gegenübers | T oder das kleine Porträt im Duell |
| Hilfe und Pause | Menü oder Esc |

### Inselbuch

Entpacke das Offline-Paket vollständig und öffne **Inselbuch.html** neben **Marea-Offline.html**. Die [132 Favoriten](docs/naturauswahl.txt) lassen sich nach Name, Nummer und Bahn durchsuchen. Gib etwa **Bahn 16** ein und drücke die Eingabetaste, um beim Hirtenhund am Leuchtturm zu landen. Mit **011** gelangst du zum Wiesenbaum im Naturatelier. Der Zurück-Pfeil des Browsers führt wieder zur Übersicht.

![Inselbuch mit direktem Weg zum Hirtenhund am Leuchtturm, Suchfeld und Tierporträts](docs/screenshots/inselbuch.jpg)

Die Filme, die Bilder und die verlinkten 3D-Ansichten im Inselbuch funktionieren ohne Netz. Nur die Links im druckbaren [Bildführer](docs/spielauswahl.pdf) führen zum Onlinespiel. Das [einzelne Spiel](https://github.com/enzocage/marea-golf/raw/refs/heads/main/index.html) läuft auch ohne Begleitmaterial. Das ganze Paket lässt sich [aus dem Repository erstellen](#entwicklung).

### Vollbild

Erlaubt der Browser automatisches Vollbild bereits beim Laden, öffnet Marea sofort bildschirmfüllend. Sonst beginnt das Vollbild bei **Abschlagen**, **Weiterspielen** oder dem ersten Spielzug im Direkteinstieg, sobald der Browser es zulässt. Mit **F**, dem Vollbildsymbol oder im Pausenmenü wechselst du jederzeit zurück. Nach dem Verlassen startet die Automatik erst wieder beim nächsten Laden. Unter **Einstellungen → Spiel → Vollbild beim Start** schaltest du die Automatik aus. Auf manchen Handys und in eingebetteten Ansichten gibt der Browser nur das aktuelle Fenster frei. Die Bedienelemente lassen im Hoch- und Querformat Platz für Displayaussparungen und die Gestenleiste.

### Der erste Schlag

Probiere beim ersten Schlag die Drei-Klick-Steuerung aus. Die Zahl beim Schläger zeigt die vorgeschlagene Kraft an. Triff im zweiten und dritten Schritt jeweils die grüne Zone. Wasser kostet einen Strafschlag. Bei sechs Schlägen über Par endet das Loch automatisch.

![Ball und Fahne in der Verfolgerperspektive am Aquädukt](docs/screenshots/flug.png)

Nach dem Schlag bleibt die Kamera hinter dem Ball. Sie steigt langsam über die Bahn, hält die Fahne im Blick und folgt der Landung bis zum Ausrollen. Für weniger Bewegung gibt es im Menü unter **Einstellungen → Hilfen** die ruhige Kamera.

![Dario jubelt an der Fahne der Kleinen Bucht](docs/screenshots/birdie.png)

Bei einem Birdie läuft die Figur zur Fahne, bei einem Ass lässt sie sich ins Gras fallen. Nach drei misslungenen Schlägen stupst die Ziege sie an. Drücke die Leertaste oder tippe auf die Bahn oder die Ergebnismeldung, um die Szene zu überspringen. Unter **Einstellungen → Hilfen → Reaktionen nach dem Schlag** kannst du sie abschalten.

### Mit Gamepad

Am Standard-Gamepad zielst du mit dem linken Stick und schwingst mit dem rechten. Unter **Einstellungen → Spiel → Schwung-Stick** kannst du beide vertauschen. LB und RB wechseln den Schläger, Y öffnet den Möwenblick. Alternativ drückst du dreimal A. Mit B brichst du das Ausholen ab. Die gewählte Richtung und der Schläger bleiben erhalten.

- **Start** öffnet die Pause. Im Menü wählst du mit ↑ und ↓ ein Feld und passt den Wert mit ← und → an. Mit A bestätigst du.
- **X** öffnet das Replay. Mit LB und RB wechselst du die Kamera, mit dem linken Stick drehst du sie und mit LT und RT zoomst du. **Y** setzt die Kamera zurück. A pausiert, ← und → spulen, ↑ und ↓ ändern das Tempo. B führt zum Ball zurück.

Beim Wechsel in einen anderen Tab pausiert ein laufender Ballflug. Ein begonnener Schwung wird bei Fokusverlust abgebrochen, damit kein versehentlicher Schlag zählt.

## Auf dem Handy

<p align="center">
  <img src="docs/screenshots/mobil-schwung.png" width="31%" alt="Die Geste zum Ausholen bei 51 Prozent Kraft">
  <img src="docs/screenshots/mobil-flug.png" width="31%" alt="Die Flugkamera folgt dem Ball über die Steilküste">
  <img src="docs/screenshots/mobil-replay.png" width="31%" alt="Die Wiederholung mit Kamerawahl, Zeitleiste und Vollbildsymbol">
</p>

Du kannst die Webversion in Safari über **Teilen → Zum Home-Bildschirm** oder in Chrome über **App installieren** hinzufügen, falls der Browser die Option anbietet. Das Sonnensymbol startet das Spiel in einem eigenen Fenster. Für den Start der Webversion wird eine Verbindung benötigt. Zum Spielen ohne Netz enthält die einzelne Datei `index.html` auch die komplette Musik.

- Wische seitlich über die Bahn, um zu zielen. Kleine Bewegungen ändern die Richtung besonders fein.
- Ziehe einen Finger nach unten und schwinge durch den Ausgangspunkt zurück. Lass vor dem Treffpunkt los, um den Schwung abzubrechen.
- Drehe die Kamera mit zwei Fingern und ziehe sie zum Zoomen auseinander. Setzt du beim Ausholen den zweiten Finger auf, bricht der Schlag ab. Im Flug und im Replay genügt ein Finger zum Drehen.
- Doppeltippen öffnet den Möwenblick. Tippe auf die Bahn für einen Vorschlag und mit dem Vogelsymbol zurück zum Ball.
- Tippe unten auf den Schläger für Schlägerwahl, Flugkurven und die Empfehlung. Unter **Einstellungen → Spiel → Touch-Ansicht** kannst du dauerhaft Tasten einblenden.

## Spielfiguren

**[Die fünf Inselpaare im Film · 30 Sekunden, MP4](https://github.com/enzocage/marea-golf/raw/refs/heads/main/docs/inselpaare.mp4)** · Musik von der Insel mit *Mediterranean Solitude*

![Die zehn neuen Golferinnen und Golfer in fünf Paaren](docs/screenshots/inselpaare.webp)

Die Segelmacherin Livia begrüßt dich beim ersten Start. Ihre Farben stammen von den roten Segeln im Hafen. Auf dem Platz kannst du jede der **19 Figuren** spielen. Marea merkt sich deine letzte Wahl.

| Inselpaar | Auf dem Platz | Details |
| --- | --- | --- |
| Riviera | Livia und Matteo | Korallenrotes Poloshirt, Faltenrock und heller Panamahut |
| Levante | Naïma und Ivo | Windblau, Türkis, sonnengelbe Shorts und breite Streifen |
| Olivenhain | Ada und Dario | Gebundenes Kopftuch, Brille, Rautenmuster und Schiebermütze |
| Azulejo | Mei und Luís | Wickelrock, Schleife und kobaltblaue Kachelmuster |
| Abendrot | Pilar und Nilo | Apricot, Brombeertöne und schmale goldene Streifen |

![Livia in der Auswahl mit Porträts aller zehn neuen Figuren](docs/screenshots/spieler.png)

Klicke beim Start auf das Porträt oder drücke im Spiel **G**. Ziehen dreht die Figur. Die Lupe holt ihr Gesicht näher heran. Unter **Inselpaare** wählen die Tasten **1 bis 5** die obere und **6 bis 0** die untere Reihe. Unter **Klassik** warten Mar, Nura, Inés, Alma, Yuna, Tomeu, Nico, Sami und Elio.

### Probeschwung

![Naïma holt mit dem Driver aus, die Zeitlupe ist aktiv](docs/screenshots/schwung.png)

Wähle **Probeschwung** und vergleiche Driver, Eisen 7 und Putter aus sieben Perspektiven. Mit **Zeitlupe** läuft der Schwung bei 30 % Tempo. Ziehe am Zeitregler oder halte mit dem Fadenkreuz direkt am Ballkontakt an. Wenn du jetzt die Figur wechselst, bleiben Zeitpunkt, Kamera und Schläger erhalten.

Beim Drive verlagert sich das Gewicht auf den vorderen Fuß. Die Hüfte führt die Drehung an, dann folgen Brustkorb, Arme und Schläger. Beim Putt bewegen sich vor allem die Schultern. Naïma holt rasch aus, Ada nimmt sich mehr Zeit. Kraft und Ballflug sind für alle gleich. Ein Wechsel während der Runde lässt den Ball liegen. Das Replay zeigt weiterhin die Person, die den Schlag gespielt hat.

## Brisa

![Brisa mit einem Schwalbenschwanz auf der Nase](docs/screenshots/brisa.png)

Tippe auf der Startseite auf Brisa oder drücke **B**. In der Bucht kannst du sie rufen, am Kopf kraulen, Lavendel anbieten, einen Schwalbenschwanz beobachten oder sie dösen lassen. Die Tasten **1–5** spielen dieselben Begegnungen ab. Ziehe mit der Maus oder einem Finger für die Rundumsicht. Mit der Lupe oder **Z** kommst du näher. **Esc** führt dich zurück.

Brisa bleibt an ihrem Platz, wenn du zielst. Achte auf ihre Ohren, wenn Wind aufkommt. Lässt du dir am Abschlag Zeit, geht sie ein paar Schritte, schnuppert am Lavendel und knabbert eine Blüte ab. Ihre Glocke und die Schläger in den Satteltaschen schwingen dabei nach.

Beim Abschlag verfolgt sie den Ball mit dem Kopf. Auf dem Grün legt sie sich auf die tiefere Seite des Lochs. Das hilft beim Lesen des Gefälles. Nach drei misslungenen Schlägen kommt sie zu dir und stupst dich an.

## Gegen Tomeu, Inés oder Alma

![Im Lochspiel zeigt die Rundenauswahl alle drei Schwierigkeitsstufen und die Vorgabe](docs/screenshots/duell.png)

Wähle unter **Runde wählen** eine Strecke und ein Gegenüber. Tomeu riskiert lange Abschläge. Inés wählt sichere Linien. Alma plant mit hoher Präzision und wagt bei Rückstand mehr. Ihre Streuung bleibt dabei gleich. Alle spielen mit derselben Ballphysik. Das Wetter kannst du vor dem ersten Schlag jeder Bahn für beide einstellen.

- Beim **Zählspiel** gewinnt die niedrigere Gesamtschlagzahl nach Vorgabe.
- Beim **Lochspiel** zählt jedes gewonnene Loch einen Punkt. Geteilte Löcher zählen für niemanden. Die Runde geht über alle gewählten Bahnen.
- Die **Vorgabe** gilt für dich. Pro markierter Bahn wird ein Schlag abgezogen. Die Reihenfolge folgt der durchschnittlichen Abweichung von Par in 72 simulierten Inselrunden. Die Scorekarte zeigt Bruttoschläge und die angerechnete Vorgabe getrennt.

Die Spielzüge entstehen im Hintergrund. Tippe auf das Porträt oder drücke **T**, um jeden Schlag dieser Bahn mit allen sieben Replay-Kameras anzusehen. Die Offline-Datei enthält den Planer und braucht keinen Server.

## Heimkehr

![Die Uferpromenade von Bahn 18, dahinter die Terrassen und das Meer](docs/screenshots/hafen.png)

Auf Bahn 1 liegt der Hafen im Morgenlicht. Auf Bahn 18 leuchten an der Promenade die Laternen. Nach dem letzten Schlag bringt dich **Zum Hafen** an den Kai zu Tomeu, Inés und Alma. **Scorekarte** oder **Esc** überspringt die Kamerafahrt. Mit ruhiger Kamera siehst du die drei direkt von vorn.

![Tomeu, Inés und Alma auf der Kaimauer](docs/screenshots/heimkehr.png)

Die Hafenhäuser, der Kai und vier Stege liegen außerhalb des bespielbaren Rasens. Triffst du eines dieser Hindernisse, legt Marea den Ball kostenlos auf den letzten freien Rasen zurück. Für Wasser gilt weiterhin ein Strafschlag.

## Wiederholung

![Vollbild und Replay-Steuerung beim Rundflug über der Kleinen Bucht](docs/screenshots/replay.png)

Nach der Landung öffnet **Replay** den letzten Schlag. Die gespeicherte Spur bleibt bis zum nächsten Schlag erhalten, auch beim Wechsel der Bahn. Wähle eine von sieben Kamerafahrten per Liste oder mit den Tasten 1 bis 7. **C** schaltet weiter. Du kannst jederzeit mit der Maus ziehen, am Rad zoomen und mit **R** die Kamera zurücksetzen.

Die Leertaste pausiert und startet. Die Zeitleiste spult vor und zurück. Links und rechts gehen jeweils eine Dreißigstelsekunde weiter, mit Umschalt eine ganze Sekunde. **Esc** führt zum Spielstand zurück.

## Wetter

![Windrose mit sonnigem Sturm über der Kleinen Bucht](docs/screenshots/wetter.png)

Das Licht bleibt sonnig. Beim **Inseltag** sind die ersten fünf Bahnen windstill. Mittags frischt der Wind auf und lässt gegen Abend wieder nach. **Eigener Wind** erlaubt auf jeder Bahn 0 bis 24 m/s in Schritten von 0,1 m/s. Die Windrose zeigt die Richtung, in die der Wind weht. 0° steht für Rückenwind vom Abschlag zum Loch.

Wähle die Stärke der Böen von 0 bis 45 %. Der Wert beim Zielen ist der Grundwind. Nach dem Abschlag zeigt der Pfeil die aktuelle Strömung. Die [Wetterberechnung in Blood](engine/weather.blood) liefert für Vorschau, Schlag und Gegner dasselbe zeitliche Windprofil. Putts bleiben windunabhängig.

## Klang

![Vier getrennte Regler und Mediterranean Solitude am Abschlag](docs/screenshots/klang.png)

Ein Klick oder Tastendruck aktiviert die Tonwiedergabe im Browser. Das Lautsprechersymbol öffnet vier getrennte Regler für Wind, Hintergrund (Meer, Möwen und Tiere), Musik und Spielgeräusche (Schläger, Ball und Treffer). **Stumm** schaltet alles zusammen aus und erhält die eingestellten Pegel. Die gleichen Regler findest du unter **Einstellungen → Klang**. Unter **Hilfen** lassen sich kurze Klanghinweise einblenden.

Die erste Runde nach dem Öffnen des Spiels beginnt mit **Mediterranean Solitude**. Danach mischt Marea die beiden weiteren Fassungen von **Mediterranean Solitude** mit zwei Versionen von **Sunny Green**, **Intimo Jazz** und drei Versionen von **Ombre d’Estate**. Die [Titelliste](src/game/music.json) ordnet die neun Aufnahmen den [MP3-Dateien](public/music) zu. Im Online-Build wird jeweils nur das aktuelle Stück geladen. Die Effektdateien laden beim Aktivieren des Tons. Die Bildergalerie wird erst beim Öffnen des Naturateliers geladen. Der HTML-Download enthält die gesamte Musik und alle Effekte.

Der **Musikregler** startet bei 20 % und merkt sich Änderungen. Über das Ordnersymbol im Mixer wählst du eigene MP3s für die laufende Sitzung. Sie bleiben auf deinem Gerät. Bei jedem weiteren Rundenstart und nach Liedende folgt ein zufälliger Titel. Jedes Stück kommt einmal dran, bevor sich die Liste neu mischt. Beim Wechsel zur nächsten Bahn läuft das aktuelle Stück weiter. Der Pfeil springt zum nächsten Lied.

Der Wind folgt der Bahn und der Blickrichtung, die Brandung der Entfernung zum Meer. Die Umgebung tritt vor dem Treffer zurück. Holz, Eisen, Wedges und Putter haben eigene Anschläge. Der Ball pfeift abhängig vom Tempo und trifft hörbar auf Sand, Fels, Baum, Gras oder Wasser. Schritte begleiten die Figur nach dem Schlag und beim Gang zum Loch. Die sieben Klangdateien für Effekte, Umgebung und die Ersatzmusik bei fehlender MP3-Wiedergabe sind mit Sound für Marea entstanden.

In der Mittagssonne hörst du Zikaden, auf den letzten drei Bahnen Grillen. Aus der Nähe knarrt die Windmühle auf Bahn 6 im Takt der Flügel. Bei Flaute bleibt sie still. In der Zisterne auf Bahn 7 hallen einzelne Tropfen, am Grün von Bahn 16 summt der Leuchtturm. Wenn du die Kamera drehst, wandern die Geräusche im Stereobild mit. Der Regler **Hintergrund** steuert die Lautstärke dieser Klänge.

### Optionale Sprachproben

Über [GitHub Actions](https://github.com/enzocage/marea-golf/actions/workflows/voice.yml) kannst du einzelne deutsche Sätze mit [Gemini 3.8 Flash TTS](https://ai.google.dev/gemini-api/docs/speech-generation) ausprobieren. Der Schlüssel bleibt außerhalb des Spiels.

1. In [Google AI Studio](https://aistudio.google.com/apikey) einen Schlüssel für die Gemini API anlegen und die Nutzung auf diese API beschränken.
2. Unter [New repository secret](https://github.com/enzocage/marea-golf/settings/secrets/actions/new) als `GEMINI_API_KEY` speichern.
3. Unter **Actions → Marea Sprachprobe → Run workflow** den Branch `main` und zuerst `check` wählen. Das prüft nur das Vorhandensein des Secrets. Die Auswahl von `bucht`, `wind`, `birdie` oder `abend` schickt jeweils einen Satz an Google. Dabei können Kosten entstehen.
4. Die erzeugte WAV-Datei steht für einen Tag als Artefakt namens `marea-sprachprobe` zum Download bereit. Im öffentlichen Repository können angemeldete Nutzer Artefakte einsehen. Die Textauswahl ist daher auf vier öffentliche Spielzeilen beschränkt.

Lokal kann `node --env-file=.env.local scripts/voice.mjs check` eine git-ignorierte `.env.local` mit der Variablen `GEMINI_API_KEY` prüfen. Für eine lokale Aufnahme ersetzt du `check` durch etwa `wind Aoede`. Die Ausgabe liegt in `voice-takes/`. Keine Geheimnisse mit dem Präfix `VITE_` anlegen.

## Der Aquädukt

![Der Aquädukt zur Mittagszeit auf Loch 9](docs/screenshots/aquaedukt.png)

Auf Bahn 9 kannst du flach durch einen Bogen spielen oder den Ball hoch über die eingestürzten Mauerreste schlagen. Für Flugbahn und Grafik verwendet Marea dasselbe Bruchprofil des zweistöckigen Aquädukts.

## Felsküste

![Geschichtete Klippen mit ausgespültem Steinbogen und Gischt auf Bahn 14](docs/screenshots/klippen.png)

An den Steilwänden von Bahn 11 ziehen sich helle und eisenfarbene Bänder durch den Kalkstein. Auf Bahn 14 öffnet sich ein Felsentor zum Meer. Um die beiden Pfeiler und die vorgelagerten Riffe schäumt die Brandung. Der Wind verändert, wie weit sie aufläuft.

Im [Naturatelier](https://marea-golf-2027.enzo-cage.chatgpt.site/#natur-109) findest du alle 18 Felsformen unter **109 bis 126**. Dreh den Gezeitenfelsen ins Licht, um die kleinen Seepocken am Beckenrand zu sehen. Die Küste folgt der Geländeform aus Blood. Die Gezeiten und der Bewuchs sind rein visuell.

## San Teo

![Die Nachbarinsel rechts hinter der Kleinen Bucht im Morgenlicht](docs/screenshots/bucht.png)

Schau auf Bahn 3 vom Grün aus nach rechts. Auf der kleinen Nachbarinsel führt eine in den Kalkstein geschlagene Treppe am verfallenen Kreuzgang vorbei zu den Gehöften und zur Kapelle. Die Brandung läuft um die Felssporne bis zum Holzsteg.

![Alte Kapelle, eingestürzte Laubengänge und der Steg von San Teo](docs/screenshots/san-teo.png)

## Naturmodelle

**[Die Natur von Marea · Bildführer zum Herunterladen (PDF, 10 Seiten)](https://github.com/enzocage/marea-golf/raw/refs/heads/main/docs/spielauswahl.pdf)**

Alle 132 Favoriten mit Bild, Name und Modellnummer. Tippe auf ein Modell, um es im Naturatelier zu drehen. Die 27 Tierbilder auf den Seiten 8 bis 10 öffnen direkt den jeweiligen Standort. Die Bilder im PDF sind auch offline sichtbar. Für die Links brauchst du Zugang zum [Onlinespiel](https://marea-golf-2027.enzo-cage.chatgpt.site/).

![Schaumkronen und türkises Flachwasser vor der Möweninsel](docs/screenshots/moeweninsel.png)

Zwei Wolkenschichten ziehen über die Insel. Licht und Schatten wandern über die Bahn, Gräser und Kronen reagieren auf den Wind. Wellen heben einzelne Schaumkronen an, während die Brandung der tatsächlichen Küstenlinie folgt. Bei Bedarf reduziert die automatische Grafikeinstellung Auflösung, Schattendetails und Sichtweite kleiner Pflanzen.

Im Menü **Naturatelier** öffnen oder lokal [direkt ins Atelier](http://localhost:5173/#natur) springen. Ziehen dreht, das Mausrad zoomt, die Symbole oben wechseln das Licht. Bei **Vergleich** bleibt das erste Modell links stehen. Rechts erscheint jedes neu gewählte Modell. Alle Modelle sind für den Größenvergleich auf die längste Achse normiert.

Die [Spielauswahl im Atelier](https://marea-golf-2027.enzo-cage.chatgpt.site/#natur-standard) zeigt die [132 Standardfavoriten](docs/naturauswahl.txt) für alle 18 Bahnen. Darunter sind alle 27 Tiermodelle. Bei der Auswahl innerhalb ihres Lebensraums bekommen die Favoriten das vierfache Gewicht. Du findest die Liste unter **Alle Kategorien → Spielauswahl**. Tippe unten auf **Spielauswahl**, um durch vier Seiten zu blättern.

Mit dem Herz oder **F** merkst du dir Modelle. **Meine Auswahl** startet auf einem neuen Gerät mit den 132 Favoriten. Deine vorhandene Liste bleibt erhalten. Das Herz oben bringt dich zu deiner persönlichen Auswahl zurück. Mit den Symbolen unten kannst du die jeweilige Liste kopieren oder als Text speichern. Das Dateisymbol neben **Merken** exportiert das einzelne Modell als GLB mit Herkunftshinweis.

![Silberolive und Zitronenbaum im Vergleich bei Morgenlicht](docs/screenshots/naturatelier.png)

Auf den 18 Bahnen findest du 122 eigene Modelle und 112 ausgewählte Arbeiten von Kenney, Quaternius, sjolle und FabinhoSC. Die [Bepflanzung](src/world/planting.ts) folgt Gelände und Wasserlinie. Die Grafik wechselt mit der Entfernung zwischen drei Detailstufen. [Alle 234 in der Bildübersicht](docs/natur.png) · [Quellen, Lizenzen und Aufbereitung](docs/NATUR.md) · [Katalog](public/nature/catalog.json)

### Blumenwiesen

[![Schwalbenschwänze über den Sonnenblumen an Bahn 8](docs/screenshots/sonnenblumen.jpg)](https://marea-golf-2027.enzo-cage.chatgpt.site/#natur-145)

![30 verschiedene Wildblumen und sechs Ziergräser im Spiel](docs/screenshots/blumen.png)

Die [Blumen und Gräser](src/nature/wildflowers.ts) bilden kleine Gemeinschaften. Strandhafer säumt die Küste, leuchtende Blüten stehen in Gruppen und die Halme schwingen im Wind. Im Atelier haben die Neuzugänge die Nummern 145 bis 180.

### Baumriesen

![Kaskadenwacholder an der Möweninsel](docs/screenshots/wacholder.png)

Die [sieben Baumriesen](src/nature/ancients.ts) tragen im Atelier die Nummern 181 bis 187. Die Olive auf Bahn 5 hat einen hohlen, zusammengewachsenen Stamm. Auf der Möweninsel wächst der Wacholder im Bogen über die Felsen. In der Ferne erkennt man Sturmpinie, Wurzelfeige, Silberzeder, Korkeiche und Judasbaum an der Form ihrer Kronen.

### Griechische Ruinen

![Abendlicht am Tempel über der Lagune](docs/screenshots/tempel.png)

Zwanzig [eigene Modelle](src/nature/hellas.ts) im Naturatelier, Nummern 188 bis 207. Der Rundtempel steht oberhalb der Kleinen Bucht. Auf Bahn 13 findet man eine Karyatidenhalle zwischen den Lavendelfeldern und auf Bahn 17 einen Tempel mit halb eingestürztem Giebel. Auch Kleinigkeiten wie die Scherben der Ölkrüge und die einzelnen Steine des Delfinmosaiks lassen sich im Atelier aus der Nähe ansehen.

![Die Sitzreihen am Grün von Bahn 10](docs/screenshots/theater.png)

Die großen Stufen am Grün von Bahn 10 folgen der in Blood berechneten Platzform. Auf Bahn 7 steht ein verwitterter Säulenkranz an der Zisterne.

### Tiere der Insel

**[Inseltiere im Film · 40 Sekunden, MP4](https://github.com/enzocage/marea-golf/raw/refs/heads/main/docs/inseltiere.mp4)**

Folge den Kaninchen an der Kleinen Bucht, sieh dem Pfau beim Öffnen seines Rads zu und besuche Brisa am Meer. Alle Szenen stammen aus dem Spiel. Zur Musik von **Mediterranean Solitude** hörst du die Brandung, die Vögel und Brisas Glocke.

Besuche den [Hirtenhund am Leuchtturm](https://marea-golf-2027.enzo-cage.chatgpt.site/#natur-215-ort), das [Eichhörnchen im Pinienwald](https://marea-golf-2027.enzo-cage.chatgpt.site/#natur-219-ort) oder den [Pfau am Amphitheater](https://marea-golf-2027.enzo-cage.chatgpt.site/#natur-234-ort). Im **Naturatelier** unter **Tiere** öffnet **Auf dem Platz** den Standort des jeweiligen Tiers auf seiner Bahn. Deine Runde wartet dort, wo du sie unterbrochen hast.

![Nahansicht des Hirtenhunds mit Blick über die Bucht und zum Leuchtturm](docs/screenshots/inseltiere.png)

Ziehe zum Drehen. Zoome mit zwei Fingern, dem Mausrad oder den Tasten **+** und **−**. Mit **Pause** kannst du ein Detail von allen Seiten betrachten. Die Pfeile wechseln zum nächsten Tier. **Zum Modell** bringt dich zurück auf die kleine Insel.

![Flamingos und Abendlicht an der Lagune](docs/screenshots/flamingos.png)

[27 Tiermodelle](src/nature/fauna.ts) von 208 bis 234. An der Kleinen Bucht hoppeln Kaninchen zwischen den Blumen. An der Zisterne watscheln Entenküken über die Wiese. Am Waldrand grast Damwild, an der Lagune halten Flamingos das Gleichgewicht. Die [Tiergruppen](src/world/habitats.ts) bewegen sich auf kleinen Flächen am Rand. Die Flugbahn des Balls bleibt frei von Tierkollisionen.

Hufe, Pfoten und Schwimmfüße setzen bei jeder Drehung neu auf. Tiere mit Blick auf einen vorbeifliegenden Ball heben für einen Moment den Kopf. Im Replay folgen sie derselben Spur wie beim Schlag. Bei reduzierter Bewegung entfällt diese Reaktion.

[Wollschaf, Lamm, Esel, Kuh und Damwild](https://marea-golf-2027.enzo-cage.chatgpt.site/#natur-208) haben einzeln bewegliche Ohren, Lider, Kiefer und Gelenke. Beim Grasen treibt die Höhe der Schnauze die Halsbewegung. Die Hufe behalten unabhängig davon Bodenkontakt.

Der [Hirtenhund](https://marea-golf-2027.enzo-cage.chatgpt.site/#natur-215) zieht die Zunge ein, bevor er am Boden schnuppert. Der Kater blinzelt und lässt seine Schwanzspitze kreisen. Hase und Kaninchen spitzen die Ohren. Das [Eichhörnchen](https://marea-golf-2027.enzo-cage.chatgpt.site/#natur-219) dreht eine Eichel zwischen den Pfoten. Beim Igel stellen sich die hell und dunkel gebänderten Stacheln auf.

![Hirtenhund vor dem Leuchtturm](docs/screenshots/hirtenhund.png)

![Damhindin und Kalb neben dem Fairway](docs/screenshots/damwild.png)

Die [Landschildkröte](https://marea-golf-2027.enzo-cage.chatgpt.site/#natur-221) zieht den Kopf unter den Panzer, die Smaragdeidechse züngelt und der Laubfrosch bläht seine Schallblase auf. Am Ufer winkt eine [Strandkrabbe](https://marea-golf-2027.enzo-cage.chatgpt.site/#natur-224) mit den Scheren. Der Schwalbenschwanz bewegt seine vier Flügel beim Landen auf Brisas Nase langsamer als auf den Wiesen.

![Der Blaue Pfau im Naturatelier](docs/screenshots/pfau.png)

Bei der [Stockente](https://marea-golf-2027.enzo-cage.chatgpt.site/#natur-228) schimmert zwischen den grauen Deckfedern ein blaues Band. Die Küken picken im Gras, Flamingos ruhen auf einem Bein und der Wiedehopf stellt seine Haube auf. Der [Blaue Pfau](https://marea-golf-2027.enzo-cage.chatgpt.site/#natur-234) öffnet, schüttelt und senkt sein Rad. Aus der Nähe sind 87 Schmuckfedern in fünf Lagen zu sehen.

Drücke im Spiel **V** für den Möwenblick. Beim Aufstieg begleitet dich dieselbe Möwenart, die über der Bucht kreist. Die Flügelspitzen folgen dem Schlag der Schultern mit leichter Verzögerung.

![Möwenblick über der Kleinen Bucht](docs/screenshots/moewenblick.png)

Im Naturatelier die Kategorie **Tiere** wählen. Die Tiere bewegen sich in der Einzelansicht, im Vergleich und in der Favoritenübersicht. Die GLB-Datei enthält die statische Form in Ruheposition.

![Alle Tiermodelle im Atelier](docs/screenshots/tiere.png)

## Entwicklung

Mit Node ab 22.12 kannst du das Spiel mit dem mitgelieferten WebAssembly-Modul starten. Die Quelldatei `app.html` verwendet Vite. Der portable Einstieg `index.html` wird von `npm run build` erzeugt und kann mit `npm run test:file` in Chromium geprüft werden. Der Ordner `dist/online/` enthält die schlankere Webversion mit separat ladbaren Titeln.

```sh
npm ci
npm run dev
```

[Loch 3](http://localhost:5173/?loch=3) · [Loch 9](http://localhost:5173/?loch=9) · [Loch 18](http://localhost:5173/?loch=18)

Mit `npm run edition` erstellst du aus der mitgelieferten `index.html` und dem Material in `docs/` das komplette Offline-Paket in `dist/Marea-Golf-Offline.zip`. Die entpackte Fassung liegt in `dist/edition/Marea/`. Nach Änderungen am Spiel zuerst `npm run build` ausführen. `npm run test:edition` prüft das Archiv, die Suche und den Einstieg aus dem Inselbuch in beide 3D-Ansichten.

### Technik

Die [Hinweise zu Bibliotheken, Schriften, Symbolen und Naturmodellen](docs/HINWEISE.txt) findest du auch im Spiel unter **Steuerung → Quellen und Lizenzen**.

`npm run build` erzeugt die eigenständige `index.html` und die Webversion in `dist/online/`. Übernimm für eine Website den vollständigen Inhalt dieses Ordners einschließlich `music/`, `audio/`, `nature/`, Manifest und App-Symbolen. Mit `npm run icons` lassen sich die PNG-Symbole aus [icon.svg](public/icon.svg) neu erzeugen.

Die [zehn neuen Figuren](src/game/collections.ts) entstehen aus [modellierten Gesichtern, Kleidung und einem gemeinsamen Skelett](src/world/golf). `npm run portraits` rendert die Porträts für die Auswahl. `npm run pairs` erzeugt das Bild der fünf Paare für diese Seite. Mit `npm run test:players` prüfst du die Auswahl und den Probeschwung im Browser. `npm run test:brisa` prüft die Begegnungen mit [Brisa](src/world/caddie), die Touch-Steuerung und die Rückkehr zum Abschlag.

Der Kern in [engine/flight.blood](engine/flight.blood) integriert Luftwiderstand, Magnus-Auftrieb, Seitendrall und Wind mit 60 festen Zeitschritten pro Sekunde. Alle 18 Bahnen liegen in [engine/course.blood](engine/course.blood). Zweimal Par 36, zusammen 6.100 Meter. [engine/play.blood](engine/play.blood) berechnet die komplette Spur eines Schlags einschließlich Wind, Boden, Hindernissen, Ausrollen, Wasserkontakt und Lochrand. Der typisierte [Browser-Adapter](src/engine.ts) liest diese Daten aus dem WebAssembly-Modul. Three.js zeichnet die Insel mit prozeduralen Modellen, animiertem Wasser und Schatten.

Für den Quellbau des Kerns werden Blood 0.0.28, Clang und wasm-ld benötigt. Die Browser-Tests verwenden Chromium. Installiere es bei Bedarf mit `npx playwright install chromium` oder gib mit der Umgebungsvariablen `CHROMIUM` den Pfad zur ausführbaren Datei an. Die Screenshots in dieser README stammen aus dem WebGL-Renderer von Marea.

```sh
npm run check:engine
npm run engine
npm test
npm run build
npm run test:file
npm run edition
npm run test:edition
npm run test:hosted
npm run test:play
npm run test:reactions
npm run test:menu
npm run test:duel
npm run test:day
npm run test:players
npm run test:fullscreen
npm run test:controls
npm run test:touch
npm run test:studio
npm run test:field
npm run test:audio
npm run test:landmarks
```

Die Gegner planen in [Blood](engine/opponents.blood) mit 40 Kandidaten und je 30 Streuproben. Erst nach der Wahl erhält der Schlag seine eigene Abweichung. Für reproduzierbare Testrunden ohne Grafik dient `node --experimental-strip-types scripts/rounds.mjs 1`. Weitere Argumente wählen die Spielstärke (1–3) und den ersten Startwert.
