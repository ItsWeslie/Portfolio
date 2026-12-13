// Preserve the existing edge-connected background removal algorithm.
export function removePortraitBackground(pixels, w, h) {
  const d = pixels;
  const seen = new Uint8Array(w*h);
  const queue = new Int32Array(w*h);
  let head = 0, tail = 0;
  function visit(i) {
    if (seen[i]) return;
    seen[i] = 1;
    const j = i*4;
    const low = Math.min(d[j], d[j+1], d[j+2]);
    const high = Math.max(d[j], d[j+1], d[j+2]);
    if (low >= 205 && high-low <= 29) queue[tail++] = i;
  }
  for (let x=0; x<w; x++) { visit(x); visit((h-1)*w+x); }
  for (let y=0; y<h; y++) { visit(y*w); visit(y*w+w-1); }
  while (head<tail) {
    const i=queue[head++], x=i%w, y=Math.floor(i/w);
    d[i*4+3]=0;
    if(x>0) visit(i-1);
    if(x<w-1) visit(i+1);
    if(y>0) visit(i-w);
    if(y<h-1) visit(i+w);
  }
  // Soften the one-pixel border without washing out the face.
  for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++){
    const i=y*w+x, j=i*4;
    if(d[j+3]===255 && (d[j-1]===0 || d[j+7]===0 || d[j-w*4+3]===0 || d[j+w*4+3]===0)){
      const low=Math.min(d[j],d[j+1],d[j+2]);
      if(low>150) d[j+3]=Math.round(255*(1-(low-150)/105));
    }
  }
  return pixels;
}
