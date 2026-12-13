// Frame the existing photograph without altering its pixels or cropping its face.
export function makePortraitTexture(photo) {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 768;
  const ctx = canvas.getContext("2d");
  const arch = (inset) => {
    const radius = 233 - inset;
    ctx.beginPath(); ctx.moveTo(23 + inset, 752 - inset);
    ctx.lineTo(23 + inset, 247);
    ctx.arc(256,247,radius,Math.PI,0);
    ctx.lineTo(489 - inset,752 - inset); ctx.closePath();
  };
  arch(0);
  const gradient = ctx.createLinearGradient(0,0,512,768);
  gradient.addColorStop(0,"#98506a"); gradient.addColorStop(.5,"#76253f"); gradient.addColorStop(1,"#38101f");
  ctx.fillStyle=gradient;ctx.fill();
  ctx.strokeStyle="#b89b5e";ctx.lineWidth=5;ctx.stroke();
  ctx.save();arch(19);ctx.clip();
  ctx.fillStyle="#fcfbf8";ctx.fillRect(0,0,512,768);
  const scale=428/photo.naturalWidth;
  const height=photo.naturalHeight*scale;
  ctx.drawImage(photo,42,733-height,428,height);
  ctx.restore();
  return canvas;
}
