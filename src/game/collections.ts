import type { Person } from './players.ts'

/** One island, five pairs. Indices 0–8 in player saves still address the
 * original cast. Each pair has its own colours and cuts. */
export const collections=['Riviera','Levante','Olivenhain','Azulejo','Abendrot'] as const
export const firstGuest=9
export const guests:Person[]=[
  {name:'Livia',role:'Segelmacherin',gender:'w',
    line:'Sie näht die roten Segel im Hafen. Vor dem Abschlag streicht sie einmal über die Naht am Handschuh.',
    skin:0xf9b18a,hair:0x9c3d2c,shirt:0xe7463f,trim:0xfff4db,pants:0xfff6e5,accent:0x1b5462,
    size:.973,breadth:.96,stride:1.04,backdrop:'#a8dfd8'},
  {name:'Matteo',role:'Gitarrenbauer',gender:'m',
    line:'Wenn ein Eisen sauber klingt, hört er noch einen Moment länger zu.',
    skin:0xd08b60,hair:0x3c2422,shirt:0xffedcc,trim:0x18394a,pants:0x24465f,accent:0xc94831,
    size:1.04,breadth:1.07,stride:.964,backdrop:'#ffd297'},
  {name:'Naïma',role:'Regattaseglerin',gender:'w',
    line:'Sie kennt die Brise zwischen den Inseln. Ihre langen Drives starten dicht über der Bucht.',
    skin:0x924e32,hair:0x281923,shirt:0x009584,trim:0xf4ffec,pants:0xffefd3,accent:0xffb032,
    size:1.02,breadth:1.024,stride:1.131,backdrop:'#ffd291'},
  {name:'Ivo',role:'Surflehrer',gender:'m',
    line:'Wenn das Meer ganz glatt ist, leiht er sich einen Satz Schläger und kommt zu Fuß zum ersten Tee.',
    skin:0xec9e6d,hair:0xd7893a,shirt:0x186986,trim:0xfff5df,pants:0xffcb70,accent:0x44d9c3,
    size:1.058,breadth:1.003,stride:1.175,backdrop:'#aae3df'},
  {name:'Ada',role:'Olivenbäuerin',gender:'w',
    line:'Die älteste Olive neben dem Grün hat sie als Kind gepflanzt. Ihr kurzer Rückschwung ist fast lautlos.',
    skin:0xe1a078,hair:0xc9c1b2,shirt:0x6a854d,trim:0xffefd2,pants:0x52755a,accent:0xffbb39,
    size:.923,breadth:1.052,stride:.855,backdrop:'#ffe2ae'},
  {name:'Dario',role:'Winzer',gender:'m',
    line:'Am liebsten spielt er morgens. Zwischen zwei Schlägen erzählt er, wie der alte Platz einmal aussah.',
    skin:0xc4815a,hair:0x706159,shirt:0x9d542c,trim:0xffedc4,pants:0x415343,accent:0xcc9133,
    size:.993,breadth:1.181,stride:.864,backdrop:'#c9dfac'},
  {name:'Mei',role:'Porzellanmalerin',gender:'w',
    line:'Sie zeichnet die Küste in Kobaltblau. Auf dem Grün sieht sie die Linie mit der gleichen Ruhe.',
    skin:0xf6be99,hair:0x251d31,shirt:0xfffdf1,trim:0x1b4e9e,pants:0x2555ad,accent:0x72cade,
    size:.947,breadth:.9,stride:1.024,backdrop:'#f9c8b3'},
  {name:'Luís',role:'Fliesenleger',gender:'m',
    line:'An seinen freien Nachmittagen spielt er am Aquädukt. Die Muster am Brunnen im Hafen sind von ihm.',
    skin:0xb76b45,hair:0x2b1820,shirt:0x317fc0,trim:0xfef5e0,pants:0xefe3c9,accent:0x123975,
    size:1.018,breadth:1.125,stride:.946,backdrop:'#ffe0a2'},
  {name:'Pilar',role:'Tänzerin',gender:'w',
    line:'Ihre Runde endet kurz vor dem ersten Lied auf dem Dorfplatz. Die Schleife im Zopf trägt sie auch auf der Bühne.',
    skin:0xb86a4a,hair:0x39172b,shirt:0x912747,trim:0xffd69b,pants:0xef7867,accent:0xffb647,
    size:.985,breadth:.992,stride:1.077,backdrop:'#f6c6d6'},
  {name:'Nilo',role:'Trompeter',gender:'m',
    line:'Er atmet ein, hält kurz inne und schwingt aus. Abends spielt er auf der Mole für die heimkehrenden Boote.',
    skin:0x713926,hair:0x211625,shirt:0x9762ae,trim:0xffdda2,pants:0x532c58,accent:0xfb8651,
    size:1.08,breadth:1.064,stride:.915,backdrop:'#ffcb93'},
]

export function collectionOf(id:number){
  return id>=firstGuest?collections[Math.floor((id-firstGuest)/2)]: 'Klassik'
}
