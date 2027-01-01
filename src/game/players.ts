import { guests, firstGuest } from './collections.ts'
import { read, save } from '../ui/elements.ts'

export type Person={
  name:string, role:string, line:string, gender:'w'|'m',
  skin:number, hair:number, shirt:number, trim:number, pants:number, accent:number,
  size:number, breadth:number, stride:number, backdrop:string
}

export const players:Person[]=[
  {name:'Mar',role:'Seglerin',line:'Am liebsten schlägt sie im ersten Morgenlicht ab, bevor die Boote auslaufen.',gender:'w',
    skin:0xf0ac7d,hair:0x59364b,shirt:0xff6f59,trim:0xfff8e9,pants:0x244962,accent:0xe54646,
    size:1.09,breadth:1,stride:1,backdrop:'#a8dadd'},
  {name:'Nura',role:'Kitesurferin',line:'Sie liest den Wind an den Schaumkronen, lange bevor er die Fahne erreicht.',gender:'w',
    skin:0x985139,hair:0x37283d,shirt:0x158a86,trim:0xfff2d8,pants:0x195267,accent:0x67d9c2,
    size:1.12,breadth:.964,stride:1.12,backdrop:'#f9d99b'},
  {name:'Inés',role:'Töpferin',line:'In ihrer Werkstatt stehen neun Schalen. Für jede Bahn des Hinwegs eine.',gender:'w',
    skin:0xd38759,hair:0x873f2a,shirt:0xc25838,trim:0xffdb9a,pants:0xffedc9,accent:0x3b9390,
    size:1.036,breadth:1.075,stride:.864,backdrop:'#afd9ca'},
  {name:'Alma',role:'Leuchtturmwärterin',line:'Von oben kennt sie jeden Winkel der Bucht. Selbst bei Gegenwind.',gender:'w',
    skin:0xe6a57d,hair:0xe4e4ee,shirt:0xa28ad4,trim:0xfffbef,pants:0x484578,accent:0x714e9b,
    size:1.093,breadth:.971,stride:.884,backdrop:'#f7c4aa'},
  {name:'Yuna',role:'Fotografin',line:'Für den perfekten Blick durch die Pinien lässt sie auch mal eine Fähre ziehen.',gender:'w',
    skin:0xf4bc8a,hair:0x2d3144,shirt:0xffb837,trim:0xfff3cf,pants:0x547497,accent:0x307771,
    size:1.012,breadth:.968,stride:1.16,backdrop:'#b7d4ee'},
  {name:'Tomeu',role:'Fischer',line:'Seine längsten Abschläge werden mit jeder Erzählung ein paar Meter länger.',gender:'m',
    skin:0xce8055,hair:0xc2b7ac,shirt:0x206a74,trim:0xfff5dc,pants:0x344961,accent:0xe6a147,
    size:1.078,breadth:1.218,stride:.896,backdrop:'#efc28e'},
  {name:'Nico',role:'Rettungsschwimmer',line:'Ein Sprung von der Mole und eine Runde im Abendlicht gehören für ihn zusammen.',gender:'m',
    skin:0xf0a576,hair:0x884a34,shirt:0x319cbe,trim:0xfafff7,pants:0xffedcd,accent:0xe97439,
    size:1.135,breadth:1.065,stride:1.15,backdrop:'#bedaaf'},
  {name:'Sami',role:'Botaniker',line:'Jede Runde endet mit einem neuen Blatt im Herbarium und Sand in den Schuhen.',gender:'m',
    skin:0xc77a4f,hair:0x452b34,shirt:0x426e48,trim:0xffedae,pants:0xaa572f,accent:0xeaa53e,
    size:1.114,breadth:1.065,stride:.954,backdrop:'#ffcfab'},
  {name:'Elio',role:'Pianist',line:'Er zählt beim Ausholen leise den Takt. Abends spielt er unten am Hafen.',gender:'m',
    skin:0x854531,hair:0xdee0d8,shirt:0xffe6a5,trim:0xfff6e5,pants:0x346460,accent:0x35615e,
    size:1.053,breadth:1.173,stride:.817,backdrop:'#b5d5e4'},
  ...guests,
]

export function playerId(value:unknown){
  return typeof value==='number'&&Number.isInteger(value)&&players[value]?value:0
}
let session:number|undefined
export const selectedPlayer=()=>session??playerId(read('player',firstGuest))
export function selectPlayer(id:number){
  session=playerId(id)
  save('player',session)
}
export const opponentId=(level:number)=>[0,5,2,3][level]??0
