(() => {
  const texture = new Image();
  const turns = new Image();
  const tileWidth = 232;
  const tileHeight = 186;
  const eye = {x:190, y:87};
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => {const t=clamp(x); return t*t*(3-2*t);};
  const lerp = (a,b,t) => a+(b-a)*t;

  const left = {direction:1, start:1.35, approach:3.35, hz:3.28, seed:.65, size:1, front:8, tilt:24};
  const right = {direction:-1, start:2.05, approach:3.6, hz:3.04, seed:2.46, size:.94, front:16, tilt:29};

  // These contact points sit on the original upper molding in each illustration.
  const landscape = {perches:[974,1007], sill:394, scale:.55, arc:108};
  const upright = {perches:[619,671], sill:548, scale:.83, arc:126};

  function sprite(context, number) {
    context.drawImage(texture, (number%8)*tileWidth, Math.floor(number/8)*tileHeight,
      tileWidth,tileHeight, -eye.x,-eye.y,tileWidth,tileHeight);
  }

  function shadow(ctx,x,y,scale,strength) {
    if (strength<=0) return;
    ctx.save();
    ctx.translate(x+scale*2,y+.6*scale);
    ctx.scale(scale*(15+5*(1-strength)),scale*2.6);
    const gradient=ctx.createRadialGradient(0,0,0,0,0,1);
    gradient.addColorStop(0,'rgba(78,40,27,'+(.39*strength)+')');
    gradient.addColorStop(1,'rgba(78,40,27,0)');
    ctx.fillStyle=gradient;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }

  // Both feet are registered to one stone contact throughout the turn.
  // Each bird has its own frontal portrait and small independent head inclinations.
  function faceGuests(ctx, perch, sill, scale, age, bird) {
    let frame;
    if (age < .82) {
      const angle = smooth(age/.82);
      frame = angle <= .5
        ? Math.round(angle*14)
        : bird.front + Math.max(0, Math.round((angle-.5)*16)-1);
    } else {
      const glance = (age-.82+bird.seed*1.7)%9;
      const towards = smooth((glance-2.1)/.45)*(1-smooth((glance-3.3)/.65));
      const back = smooth((glance-6.1)/.48)*(1-smooth((glance-6.9)/.5));
      frame = bird.tilt+2+Math.round(2*towards-back);
    }
    const breathing = .004*smooth((age-.82)/.4)*Math.sin(age*2.65+bird.seed);
    shadow(ctx,perch,sill,scale,1);
    ctx.save();
    ctx.translate(perch,sill);
    ctx.scale(bird.direction*scale,scale*(1+breathing));
    const w=184, h=134;
    ctx.drawImage(turns,(frame%8)*w,Math.floor(frame/8)*h,w,h,-131,-110,w,h);
    ctx.restore();
  }

  // Each knot sets the position and the incoming and outgoing velocity.
  // The birds retain forward speed through the arc, then brake over the ledge.
  const course=[
    [0,0,.96,-.74,-1.8], [.43,.51,1.26,-1.29,.18],
    [.78,.883,.83,-.80,2.02], [1,1,.04,0,1.87]
  ];
  function approachAt(u) {
    let n=0;
    while (n+2<course.length && u>course[n+1][0]) n++;
    const a=course[n],b=course[n+1],dt=b[0]-a[0];
    const t=clamp((u-a[0])/dt), p=smooth(t);
    const m0=t*(1-t)*(1-t)*dt, m1=-t*t*(1-t)*dt;
    return {along:lerp(a[1],b[1],p)+m0*a[2]+m1*b[2],
      rise:lerp(a[3],b[3],p)+m0*a[4]+m1*b[4]};
  }

  function drawBird(ctx,width,age,bird,scene,perch) {
    if (age<0) return;
    const dir=bird.direction, scale=scene.scale*bird.size;
    const turnAge = age-bird.approach-.93;
    if (turnAge>=0 && turns.complete && turns.naturalWidth) {
      faceGuests(ctx,perch,scene.sill,scale,turnAge,bird);
      return;
    }
    let x,y,frame,pitch=0,tall=1;
    if (age<bird.approach) {
      const u=age/bird.approach;
      const {along,rise}=approachAt(u);
      const entry=dir===1 ? -24*scale : width+24*scale;
      // The flare pose has its forward toes 15.2 units behind and 54.6 below the eye.
      const contactEye=perch+dir*15.2*scale;
      const startOfFlare=bird.approach-.65;
      const flutter=age-startOfFlare;
      const cycles=flutter*bird.hz+.04*Math.sin(flutter*3.2);
      const phase=(cycles-Math.floor(cycles))*2*Math.PI;
      if (flutter<0) {
        frame=Math.round((cycles-Math.floor(cycles))*20)%20;
      } else {
        frame=20+Math.round(8*smooth(flutter/.65));
      }
      const sweep=1-smooth((u-.70)/.3);
      const lift=scale*5.7*Math.sin(phase-.5)*sweep;
      x=lerp(entry,contactEye,along);
      y=scene.sill-54.6*scale+scene.arc*rise+lift;
      pitch=dir*(.027*Math.sin(phase-.75)*sweep+.032*Math.sin(u*Math.PI*2));
      shadow(ctx,perch,scene.sill,scale,smooth((u-.92)/.08));
    } else {
      const settled=age-bird.approach;
      // Interpolated toes remain on the stone while the legs absorb the landing
      // and the primary feathers tuck against the back.
      const compress=smooth(settled/.13)*(1-smooth((settled-.13)/.29));
      const fold=settled<.36 ? smooth(settled/.36) : 1+smooth((settled-.36)/.57);
      let toeX,toeY;
      if (fold<1) {
        toeX=lerp(-15.2,-18.6,fold); toeY=lerp(54.6,63.3,fold);
      } else {
        toeX=lerp(-18.6,-21.7,fold-1); toeY=lerp(63.3,64.6,fold-1);
      }
      frame=28+Math.round(fold*8);
      tall=1-.082*compress;
      x=perch-dir*toeX*scale;
      y=scene.sill-toeY*scale*tall;
      shadow(ctx,perch,scene.sill,scale,1);
    }
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(pitch);
    ctx.scale(dir*scale,scale*tall);
    sprite(ctx,frame);
    ctx.restore();
  }

  function paintGardenParrots(ctx,art,seconds,portrait) {
    if (!texture.complete || !texture.naturalWidth) return;
    const scene=portrait?upright:landscape;
    drawBird(ctx,art.naturalWidth,seconds-left.start,left,scene,scene.perches[0]);
    drawBird(ctx,art.naturalWidth,seconds-right.start,right,scene,scene.perches[1]);
  }

  texture.src=new URL('assets/garden-ringnecks.webp',document.currentScript.src).href;
  turns.src=new URL('assets/garden-ringneck-turns.webp',document.currentScript.src).href;
  paintGardenParrots.ready=Promise.all([texture.decode(), turns.decode()]).catch(()=>{});
  window.paintGardenParrots=paintGardenParrots;
})();
