(() => {
  const cycle = 7.4;
  const clamp = t => Math.max(0, Math.min(1, t));
  const ease = t => { const u = clamp(t); return u * u * (3 - 2 * u); };
  const url = new URL('assets/vivaah-marathi-offering.webp', document.currentScript.src);
  let sheet;

  const bride = {
    x:148,y:369,w:149,h:138, row:2, columns:8,
    wrist:[230,444], tip:[266,484], start:[-10,-15], end:[12,-1.5], angles:[-.18,.11], arc:5.9,
    delay:0, direction:1
  };
  const groom = {
    x:287,y:360,w:93,h:137, row:570, columns:13,
    wrist:[339,424], tip:[322,474], start:[10,-14], end:[-13,-1.4], angles:[-.10,.105], arc:5.5,
    delay:1.02, direction:-1
  };
  const flame = {x:245,y:443,w:121,h:102,row:852,columns:10};

  function tile(ctx, part, index) {
    ctx.drawImage(sheet, 2 + index % part.columns * (part.w+4),
      part.row + Math.floor(index/part.columns)*(part.h+4), part.w,part.h,
      part.x,part.y,part.w,part.h);
  }

  // The wrists lift on a shallow arc, turn toward the kund, then withdraw.
  function reach(time) {
    return ease((time-.32)/1.62) * (1-ease((time-2.91)/1.65));
  }

  function fingertips(hand, fraction) {
    const tilt=hand.angles[0]+fraction*(hand.angles[1]-hand.angles[0]);
    const x=hand.tip[0]-hand.wrist[0], y=hand.tip[1]-hand.wrist[1];
    return [
      hand.wrist[0]+Math.cos(tilt)*x-Math.sin(tilt)*y+hand.start[0]+fraction*(hand.end[0]-hand.start[0]),
      hand.wrist[1]+Math.sin(tilt)*x+Math.cos(tilt)*y+hand.start[1]+fraction*(hand.end[1]-hand.start[1])-hand.arc*Math.sin(Math.PI*fraction)
    ];
  }

  function noise(seed) {
    const n = Math.sin(seed*47.71 + 13.95) * 32541.134;
    return n - Math.floor(n);
  }

  function makeOffering(hand) {
    return Array.from({length:19}, (_,i) => {
      const n=i+(hand===groom ? 71 : 0);
      const release=1.88 + i*.027 + noise(n+.1)*.045;
      const origin=fingertips(hand,reach(release));
      return {
        release, x:origin[0]+(noise(n+2)-.5)*4, y:origin[1]+(noise(n+6)-.5)*2,
        vx:hand.direction*(9+noise(n+1)*13), vy:1+noise(n+2)*7,
        fall:.48+noise(n+5)*.1, scale:.82+noise(n+3)*.5,
        angle:noise(n+6)*Math.PI, spin:(noise(n+4)-.5)*5,
        fill:['#ffe1a4','#f9c762','#fff0bf','#e99f31'][i%4]
      };
    });
  }
  const offerings=[makeOffering(bride),makeOffering(groom)];

  function pour(ctx, grains, local) {
    let heat=0;
    for (const grain of grains) {
      const age=local-grain.release;
      if (age<0) continue;
      const after=age-grain.fall;
      if (after>=0) {
        heat+=Math.exp(-after*5)*.10;
        continue;
      }
      ctx.save();
      ctx.translate(grain.x+grain.vx*age*1.17,grain.y+grain.vy*age+114*age*age);
      ctx.rotate(grain.angle+grain.spin*age);
      ctx.scale(grain.scale,grain.scale);
      ctx.globalAlpha=clamp((grain.fall-age)/.09)*clamp(age/.03);
      ctx.fillStyle=grain.fill;
      ctx.beginPath();
      ctx.ellipse(0,0,2.5,1.05,0,0,Math.PI*2);
      ctx.fill();
      ctx.restore();
    }
    return Math.min(1,heat);
  }

  const warmth=document.createElement('canvas');
  warmth.width=128; warmth.height=96;
  const brush=warmth.getContext('2d');
  if (brush) {
    brush.scale(64,48);
    const gradient=brush.createRadialGradient(1,1,0,1,1,1);
    gradient.addColorStop(0,'#fff4aaff');
    gradient.addColorStop(.38,'#ffcf547d');
    gradient.addColorStop(.74,'#ff9c332c');
    gradient.addColorStop(1,'#ff9a2000');
    brush.fillStyle=gradient;
    brush.fillRect(0,0,2,2);
  }

  function firelight(ctx,t,heat) {
    const flicker=.5+.27*Math.sin(t*8.6+.4*Math.cos(t*4))+.16*Math.sin(t*12.3+1)+.07*Math.sin(t*17.1);
    ctx.save();
    ctx.globalAlpha=.135+.075*flicker+.105*heat;
    ctx.drawImage(warmth,245,461,120,100);
    // Reflected firelight across the narrow engraved lip.
    ctx.globalAlpha=.085+.070*flicker+.1*heat;
    ctx.drawImage(warmth,237,534,135,17);
    ctx.restore();
  }

  window.paintVivaah = (ctx, art, seconds) => {
    if (!sheet) {
      sheet=new Image();
      sheet.src=url.href;
    }
    if (!sheet.complete || !sheet.naturalWidth) return;
    const local=seconds%cycle;
    const brideTime=local-bride.delay, groomTime=local-groom.delay;
    // The Marathi watercolor has a transparent opening on either side of the
    // active wrists. Replace each arm patch so vacated pixels become clear again.
    ctx.drawImage(art,0,0);
    ctx.clearRect(bride.x,bride.y,bride.w,bride.h);
    tile(ctx,bride,Math.round(reach(brideTime)*24));
    ctx.clearRect(groom.x,groom.y,groom.w,groom.h);
    tile(ctx,groom,Math.round(reach(groomTime)*24));
    tile(ctx,flame,Math.floor(seconds*26)%64);
    const heat=pour(ctx,offerings[0],brideTime)+pour(ctx,offerings[1],groomTime);
    firelight(ctx,seconds,Math.min(1,heat));
    return true;
  };
})();
