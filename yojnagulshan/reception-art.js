(() => {
  const width = 412;
  const height = 535;
  const columns = 13, rows = 16;
  const cellWidth = width / columns, cellHeight = height / rows;
  // Tight row bounds of the painted couple. The gold lanterns and roses are a separate layer.
  const bounds = [[2,5],[2,8],[1,8],[1,8],[1,7],[0,7],[1,7],[1,7],
    [1,8],[1,9],[1,9],[1,10],[0,12],[0,12],[0,12],[0,11]];
  const smooth = t => {
    t = Math.max(0, Math.min(1,t));
    return t*t*(3-2*t);
  };
  const near = (x,y,cx,cy,rx,ry) => Math.exp(-(((x-cx)/rx)**2 + ((y-cy)/ry)**2));
  const body = [];
  for (let row=0; row<=rows; row++) {
    for (let col=0; col<=columns; col++) {
      const x=col*cellWidth, y=row*cellHeight;
      const shoulder=1-smooth((y-175)/343);
      const arm=near(x,y,119,136,32,37);
      const elbow=near(x,y,158,181,30,27);
      const bride=near(x,y,210,74,50,53);
      const groom=near(x,y,128,42,59,53);
      const skirt=smooth((y-207)/298)*smooth((x-63)/90);
      const train=skirt*smooth((x-135)/230);
      body.push({x,y,shoulder,arm,elbow,bride,groom,skirt,train,px:x,py:y});
    }
  }

  function firstDance(t) {
    const angle=t*2*Math.PI/6.8;
    const side=Math.sin(angle);
    const rise=1-Math.cos(2*angle);
    const turn=1-Math.cos(angle);
    const follow=Math.sin(angle-.75)+Math.sin(.75);
    for (const p of body) {
      // A slow weight change travels from planted shoes through hips to shoulders.
      // Their linked arms turn together. Silk farther from the waist follows later.
      const upper=p.shoulder;
      const headTilt=(p.groom*.036-p.bride*.042)*turn/2;
      const headY=p.y-(p.groom>p.bride ? 78 : 112);
      const headX=p.x-(p.groom>p.bride ? 124 : 211);
      p.px=p.x + side*13.5*upper - turn*.016*(p.x-155)*upper
        - headTilt*headY - (8*p.arm+4*p.elbow)*side
        + (6*p.skirt+8*p.train)*follow;
      p.py=p.y - rise*2.15*upper - turn*.95*upper + headTilt*headX
        - (5.6*p.arm+2.1*p.elbow)*turn + (2.7*p.skirt+3.4*p.train)*side;
    }
  }

  let atlas;
  const frame=document.createElement('canvas');
  frame.width=600; frame.height=576;
  const brush=frame.getContext('2d');
  let lastTick=-1;

  function paintTriangle(a,b,c,lower,x,y) {
    // Opposite sides of a soft joint need slightly different affine maps.
    // Subpixel overlap covers antialiased shared edges in the transparent watercolor.
    const sx = lower ? (c.px-b.px)/cellWidth : (b.px-a.px)/cellWidth;
    const sy = lower ? (c.py-b.py)/cellWidth : (b.py-a.py)/cellWidth;
    const tx = lower ? (b.px-a.px)/cellHeight : (c.px-b.px)/cellHeight;
    const ty = lower ? (b.py-a.py)/cellHeight : (c.py-b.py)/cellHeight;
    const cx=(a.px+b.px+c.px)/3, cy=(a.py+b.py+c.py)/3;
    const expand=1.105;
    brush.save();
    brush.beginPath();
    brush.moveTo(cx+(a.px-cx)*expand, cy+(a.py-cy)*expand);
    brush.lineTo(cx+(b.px-cx)*expand, cy+(b.py-cy)*expand);
    brush.lineTo(cx+(c.px-cx)*expand, cy+(c.py-cy)*expand);
    brush.closePath(); brush.clip();
    brush.transform(sx,sy,tx,ty,a.px-sx*x-tx*y,a.py-sy*x-ty*y);
    const bleed=1.8;
    brush.drawImage(atlas, 2+x-bleed,2+y-bleed,cellWidth+2*bleed,cellHeight+2*bleed,
      x-bleed,y-bleed,cellWidth+2*bleed,cellHeight+2*bleed);
    brush.restore();
  }

  function danceFrame(t) {
    firstDance(t);
    brush.setTransform(1,0,0,1,0,0);
    brush.clearRect(0,0,600,576);
    brush.translate(109,4);
    for (let row=0; row<rows; row++) {
      const [left,right]=bounds[row];
      for (let col=left; col<=right; col++) {
        const at=row*(columns+1)+col, x=col*cellWidth, y=row*cellHeight;
        const a=body[at], b=body[at+1], d=body[at+columns+1], c=body[at+columns+2];
        paintTriangle(a,b,c,false,x,y);
        paintTriangle(a,d,c,true,x,y);
      }
    }
    brush.setTransform(1,0,0,1,0,0);
    brush.drawImage(atlas,2,541,589,185,6,390,589,185);
  }

  window.paintReception=(ctx,art,seconds)=>{
    if (!atlas) {
      atlas=new Image();
      atlas.src=new URL('reception-dance.webp',art.currentSrc || art.src).href;
    }
    if (!atlas.complete || !atlas.naturalWidth || !brush) return false;
    const tick=Math.floor(seconds*26);
    if (tick!==lastTick) {
      danceFrame(tick/26);
      lastTick=tick;
    }
    ctx.drawImage(frame,0,0);
    return true;
  };
})();
