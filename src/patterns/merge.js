export function mergePatterns(...objs){
  const out = {};
  for(const obj of objs){
    for(const [k,v] of Object.entries(obj)){
      if(!out[k]) out[k]=v;
      else out[`${k}_2`]=v;
    }
  }
  return out;
}
