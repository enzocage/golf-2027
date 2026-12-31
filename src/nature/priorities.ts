/** Stable catalog IDs, also used in the exported text selection. */
export const priorities=[
  11,12,16,19,20,31,32,34,35,
  50,51,52,54,68,73,74,75,76,
  99,100,101,104,109,110,112,127,129,134,138,141,
] as const
const priority=new Set<number>(priorities)
export const priorityIds=priorities.map(n=>String(n).padStart(3,'0'))

/** Keep each habitat's distinct palette, including less common species. */
export function weighted(ids:number[]){
  return ids.flatMap(id=>priority.has(id)?[id,id,id,id]:[id])
}
