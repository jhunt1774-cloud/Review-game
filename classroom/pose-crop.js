// Clip in source coordinates so adjacent poses cannot leak through the rectangle.
window.PoseCrop={
 draw(ctx,im,r,sx,sy){
  ctx.save();
  ctx.translate(r.dx,r.dy);ctx.scale(r.scale,r.scale);
  if(r.strips){
   ctx.beginPath();
   let y=0;
   for(const [a,b,n] of r.strips){ctx.rect(a-r.x,y,b-a,n);y+=n}
   ctx.clip();
  }
  ctx.drawImage(im,r.x*sx,r.y*sy,r.w*sx,r.h*sy,0,0,r.w,r.h);
  ctx.restore();
 }
};