export function photoCropRect(width,height,ratio,zoom=1,centerX=width/2,centerY=height/2){
  if(![width,height,ratio,zoom,centerX,centerY].every(Number.isFinite)||width<=0||height<=0||ratio<=0)throw Error('Fotoğraf ölçüleri geçersiz.');
  zoom=Math.max(1,Math.min(4,zoom));
  const cropWidth=Math.min(width,height*ratio)/zoom,cropHeight=cropWidth/ratio;
  const cx=Math.max(cropWidth/2,Math.min(width-cropWidth/2,centerX));
  const cy=Math.max(cropHeight/2,Math.min(height-cropHeight/2,centerY));
  return {x:cx-cropWidth/2,y:cy-cropHeight/2,width:cropWidth,height:cropHeight,cx,cy};
}
