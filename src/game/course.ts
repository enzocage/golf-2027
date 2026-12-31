export const names=['Hafen','Weiße Mauer','Kleine Bucht','Zypressenallee','Olivenhain','Windmühle','Zisterne','Treppen',
  'Aquädukt','Amphitheater','Klippenweg','Möweninsel','Lavendelfeld','Steinbogen','Pinienwald','Leuchtturm','Lagune','Heimkehr']
export const clubs=['Driver','Holz 3','Eisen 4','Eisen 5','Eisen 6','Eisen 7','Eisen 8','Eisen 9','Pitching Wedge','Sand Wedge','Putter']
export const lies=['Wasser','Abschlag','Fairway','Grün','Rough','Bunker','Lavendel','Kalkstein','Hafen']
export const total=(num:number,par:number)=>num===1?'Hole-in-one':(['Albatros','Eagle','Birdie','Par','Bogey','Doppelbogey'][num-par+3]||num+' Schläge')
export const holes=Array.from({length:18},(_,i)=>i+1)
