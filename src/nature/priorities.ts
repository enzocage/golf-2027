/** Stable IDs from docs/naturauswahl.txt. Independent of a device's bookmarks. */
export const priorities=[
  11,12,16,
  20,21,31,32,34,35,
  38,39,47,48,50,51,52,54,
  55,56,57,58,68,69,70,71,72,
  73,74,75,76,83,
  91,92,93,94,99,100,101,102,103,106,108,
  109,110,112,
  127,129,134,138,141,
  145,146,147,148,149,150,151,152,153,154,155,156,
  157,158,159,160,161,162,163,164,165,166,167,168,
  169,170,171,172,173,174,
  175,176,177,178,179,180,
  181,182,183,184,185,186,187,
  188,189,190,191,192,193,195,199,201,202,203,206,
  208,209,210,211,212,213,214,215,216,217,218,219,
  220,221,222,223,224,225,226,227,228,229,230,231,
  232,233,234,
] as const
const priority=new Set<number>(priorities)
export const preferred=(id:number)=>priority.has(id)
export const priorityIds=priorities.map(n=>String(n).padStart(3,'0'))

/** Keep each habitat's distinct palette, including less common species. */
export function weighted(ids:number[]){
  return ids.flatMap(id=>priority.has(id)?[id,id,id,id]:[id])
}
