import { firstGuest, guests } from '../../game/collections.ts'

export type Pattern='riviera'|'breeze'|'grove'|'tile'|'dusk'
export type Headwear='visor'|'panama'|'band'|'cap'|'kerchief'|'flat'|'bow'|'none'|'sunhat'|'porkpie'
export type Cut='pleats'|'trousers'|'shorts'|'taper'|'wrap'|'culottes'
export type Style={
  pattern:Pattern,hat:Headwear,cut:Cut,iris:number,
  jaw:number,faceWidth:number,eye:number,nose:number,mouth:number,
  chest:number,waist:number,hip:number,leg:number,arm:number,head:number,
  coil:number,sway:number,tempo:number,finish:number
}

// Values in metres on an unscaled skeleton. Shoulder width, reach, femur
// length and the dimensions of the face vary independently of total height.
const styles:Style[]=[
  {pattern:'riviera',hat:'visor',cut:'pleats',iris:0x25736e,jaw:.98,faceWidth:1,eye:1,nose:1,mouth:1,
    chest:.177,waist:.121,hip:.176,leg:.915,arm:.664,head:1,coil:1,sway:.94,tempo:1,finish:1.04},
  {pattern:'riviera',hat:'panama',cut:'trousers',iris:0x895321,jaw:1.13,faceWidth:1.02,eye:.85,nose:1.25,mouth:1.13,
    chest:.199,waist:.146,hip:.166,leg:.905,arm:.684,head:.97,coil:.972,sway:1,tempo:1.053,finish:.934},
  {pattern:'breeze',hat:'band',cut:'shorts',iris:0x743f28,jaw:.93,faceWidth:.986,eye:1.06,nose:.92,mouth:1.125,
    chest:.183,waist:.129,hip:.173,leg:.935,arm:.692,head:.96,coil:1.068,sway:1.14,tempo:.932,finish:1.123},
  {pattern:'breeze',hat:'cap',cut:'shorts',iris:0x3a6e84,jaw:1.03,faceWidth:1,eye:.94,nose:1.04,mouth:1.08,
    chest:.194,waist:.14,hip:.161,leg:.927,arm:.702,head:.962,coil:1.055,sway:1.1,tempo:.948,finish:1.029},
  {pattern:'grove',hat:'kerchief',cut:'culottes',iris:0x636e38,jaw:1.04,faceWidth:1.057,eye:.953,nose:1.173,mouth:.956,
    chest:.183,waist:.146,hip:.192,leg:.895,arm:.658,head:1.048,coil:.851,sway:.775,tempo:1.128,finish:.869},
  {pattern:'grove',hat:'flat',cut:'trousers',iris:0x56522e,jaw:1.162,faceWidth:1.059,eye:.861,nose:1.33,mouth:1.04,
    chest:.218,waist:.184,hip:.189,leg:.874,arm:.692,head:1.036,coil:.833,sway:.89,tempo:1.158,finish:.855},
  {pattern:'tile',hat:'bow',cut:'wrap',iris:0x58312e,jaw:.905,faceWidth:1.016,eye:1.043,nose:.89,mouth:.949,
    chest:.167,waist:.118,hip:.161,leg:.92,arm:.66,head:1.012,coil:.945,sway:.821,tempo:1.098,finish:.982},
  {pattern:'tile',hat:'none',cut:'taper',iris:0x855228,jaw:1.11,faceWidth:1.044,eye:.928,nose:1.18,mouth:1.148,
    chest:.213,waist:.157,hip:.173,leg:.911,arm:.691,head:.991,coil:1.039,sway:1.04,tempo:.982,finish:.993},
  {pattern:'dusk',hat:'sunhat',cut:'pleats',iris:0x8c5332,jaw:.956,faceWidth:.978,eye:1.04,nose:1.031,mouth:1.065,
    chest:.171,waist:.124,hip:.182,leg:.935,arm:.681,head:.988,coil:1.093,sway:1.067,tempo:1.036,finish:1.118},
  {pattern:'dusk',hat:'porkpie',cut:'taper',iris:0x633025,jaw:1.026,faceWidth:.967,eye:.927,nose:1.107,mouth:1.057,
    chest:.198,waist:.142,hip:.164,leg:.953,arm:.706,head:.96,coil:.961,sway:.915,tempo:1.114,finish:.954},
]

// Eyelid rise, outer corner, brow arch, chin projection and nose tip
// width are independent. Shared expressions retain each person's shape.
const features=[
  [.0142,.0038,.012, .001,.016],
  [.0123,-.0006,.009, .007,.019],
  [.0148,.0048,.014,-.002,.021],
  [.0147,.0011,.005, .006,.016],
  [.0138,-.0017,.013,-.002,.019],
  [.0126,-.0008,.009, .01,.023],
  [.0119,.0049,.009,-.006,.017],
  [.0144,.0002,.015, .001,.022],
  [.0133,.005,.012,-.003,.016],
  [.0126,.0027,.007, .007,.021],
]

export function design(id:number){
  const i=id-firstGuest
  const p=guests[i]
  const [lid,rise,arch,chin,tip]=features[i]
  const style=styles[i]
  return {...p,...style,i,lid,rise,arch,chin,tip,female:p.gender==='w',mature:i===4||i===5,
    shoulder:style.chest+.007,high:1.43+(style.leg-.912)*.42,
    neck:1.657+(style.leg-.912)*.49+(p.gender==='w'?.007:0)}
}
export type Design=ReturnType<typeof design>
