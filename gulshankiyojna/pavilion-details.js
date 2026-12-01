(() => {
  const motion = window.PavilionMotion || (window.PavilionMotion = {});

  function surface(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  function softEllipse(width, height, stops) {
    const canvas = surface(width, height);
    const ctx = canvas.getContext('2d');
    ctx.translate(width / 2, height / 2);
    ctx.scale(width / 2, height / 2);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [at, color] of stops) gradient.addColorStop(at, color);
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
    return canvas;
  }

  // The flower, leaf and reflection are all part of the same photograph. Deform a
  // small patch of that photograph in place, pinning its edges to the surrounding pond.
  // This exposes continuous water at the flower's former position as it travels.
  const lotusSites = [
    // Patch bounds, solid leaf span, top of petals, waterline, lateral drift, seed.
    [500, 787, 68, 37, 514, 553, 797, 809, 5.5, 0.8],
    [942, 786, 73, 38, 958, 999, 797, 809, 5.1, 3.2],
    [509, 805, 116, 68, 533, 597, 820, 844, 9.5, 2.1],
    [878, 800, 120, 70, 902, 968, 815, 839, 9.8, 4.9],
    [686, 820, 106, 48, 705, 770, 833, 849, 4.1, 1.55]
  ];

  function floatingLotus(image, site) {
    const [x, y, width, height, left, right, top, contact, excursion, seed] = site;
    const source = surface(width, height);
    source.getContext('2d').drawImage(image, x, y, width, height, 0, 0, width, height);
    const frame = surface(width, height);
    const paint = frame.getContext('2d');
    const mask = softEllipse(width, height, [[0, '#000'], [.74, '#000'], [.85, '#000e'], [.94, '#0006'], [1, '#0000']]);
    const columns = [0, left - x, right - x, width];
    const waterline = contact - y;
    const petalTop = top - y;
    const reflectionDepth = height - waterline;
    const rows = [0, petalTop, (waterline + petalTop) / 2, waterline, ...[.18, .38, .62, .82, 1].map(k => waterline + reflectionDepth * k)];
    const movedRows = new Float32Array(rows.length);
    const sphere = excursion / 10;
    return function draw(ctx, time) {
      const wake = 1 - Math.exp(-time * 1.7);
      const dx = wake * excursion * (.80 * Math.sin(time * .56 + seed) + .23 * Math.sin(time * 1.07 + seed * 2));
      const dy = wake * sphere * (1.95 * Math.sin(time * 1.57 + seed) + .80 * Math.sin(time * .71 + seed * 2.4));
      const rocking = wake * sphere * (.062 * Math.sin(time * 1.34 + seed * .8) + .027 * Math.sin(time * 2.12 + seed));
      for (let n = 0; n < rows.length; n++) {
        const row = rows[n];
        const anchored = row < petalTop ? row / petalTop : Math.min(1, (height - row) / reflectionDepth);
        movedRows[n] = row + dy * anchored;
      }

      paint.clearRect(0, 0, width, height);
      for (let n = 0; n < rows.length - 1; n++) {
        const row = rows[n];
        const sourceHeight = rows[n + 1] - row;
        const mid = row + sourceHeight / 2;
        const depth = Math.max(0, (mid - waterline) / reflectionDepth);
        const anchored = mid < petalTop ? mid / petalTop : 1 - depth * depth;
        const loss = (mid - waterline) * rocking;
        const glimmer = depth * 2.5 * Math.sin(time * 3.9 + seed + depth * 12);
        const slide = dx * anchored + loss * anchored + glimmer * (1 - depth);
        for (let j = 0; j < 3; j++) {
          const sx = columns[j];
          const sw = columns[j + 1] - sx;
          const destX = sx + (j > 0 ? slide : 0);
          const endX = columns[j + 1] + (j < 2 ? slide : 0);
          // Paint a slight overlap between resampled strips to keep subpixel seams closed.
          const bleed = n + 1 === rows.length - 1 ? 0 : .65;
          paint.drawImage(source, sx, row, sw, sourceHeight + bleed,
            destX, movedRows[n], endX - destX + (j < 2 ? .5 : 0),
            movedRows[n + 1] - movedRows[n] + bleed);
        }
      }
      paint.globalCompositeOperation = 'destination-in';
      paint.drawImage(mask, 0, 0);
      paint.globalCompositeOperation = 'source-over';
      ctx.drawImage(frame, x, y);
    };
  }

  // Each lantern has one flame. The smaller copies are its reflection in the
  // neighboring glass panes, so their brightness follows that same wick.
  const lanterns = [
    { x:234, y:823, size:1.02, echoes:[[14,0,.72],[-14,0,.48]] },
    { x:387, y:864, size:1.18, echoes:[[17,1,.62],[-15,-1,.46]] },
    { x:1117, y:865, size:1.15, echoes:[[-17,1,.66]] },
    { x:1260, y:823, size:1.03, echoes:[[-14,-1,.62]] },
    { x:486, y:747, size:.76, echoes:[[8,0,.55]], reflected:[485,834,32] },
    { x:617, y:705, size:.81, echoes:[[-10,1,.45]], reflected:[611,831,38] },
    { x:885, y:706, size:.78, echoes:[[9,1,.55]], reflected:[887,831,38] },
    { x:1020, y:747, size:.76, echoes:[[-8,1,.55]], reflected:[1021,833,27] },
    { x:20, y:615, size:.67 }, { x:112, y:630, size:.57 },
    { x:183, y:641, size:.49 }, { x:243, y:650, size:.42 }, { x:294, y:658, size:.37 },
    { x:1243, y:654, size:.39 }, { x:1302, y:645, size:.47 },
    { x:1376, y:633, size:.56 }, { x:1477, y:617, size:.66 }
  ];

  function glassFlame(image, x, y, size) {
    const width = Math.ceil(20 * size);
    const height = Math.ceil(30 * size);
    const wick = height * .72;
    const crop = surface(width, height);
    const c = crop.getContext('2d');
    c.drawImage(image, x - width / 2, y - wick + 4 * size, width, height, 0, 0, width, height);
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(softEllipse(width, height, [[0,'#000'],[.59,'#000'],[1,'#0000']]),0,0);
    return function draw(ctx, length, lean) {
      ctx.save();
      ctx.translate(x, y + 4 * size);
      ctx.transform(1, 0, lean, length, 0, 0);
      ctx.drawImage(crop, -width / 2, -wick);
      ctx.restore();
    };
  }

  function candleLight(image, lamp, index, amber, shade, sheen) {
    const {x,y,size} = lamp;
    const seed = 1.837 + index * 3.729;
    const wicks = [glassFlame(image, x, y, size)];
    (lamp.echoes || []).forEach(([offset, down, scale]) => wicks.push(glassFlame(image, x + offset, y + down, scale * size)));
    return function draw(ctx, t) {
      // A gentle draft is shared by the garden; local air movement differs at each lamp.
      const draft = Math.sin(t * .86 + x * .0014) * .10;
      const flicker = .49 + draft + .19 * Math.sin(t * 4.2 + seed) +
        .12 * Math.sin(t * 7.8 + 1.4 * Math.sin(t * 1.8 + seed) + seed) +
        .059 * Math.sin(t * 11.9 + seed * 2.1);
      const lean = .065 * Math.sin(t * 4.4 + seed) + draft * .24;
      const length = .79 + flicker * .42;
      for (const wick of wicks) wick(ctx, length, lean);

      // Tint the painted glass in proportion to the wick, retaining its original
      // frame, etched panes, highlights and brass patina at every brightness.
      ctx.globalAlpha = .39 * (1 - flicker);
      ctx.drawImage(shade, x - 17 * size, y - 21 * size, 34 * size, 40 * size);
      ctx.globalAlpha = .63 * flicker;
      ctx.drawImage(amber, x - 25 * size, y - 34 * size, 50 * size, 64 * size);
      if (lamp.reflected) {
        const [rx, ry, spread] = lamp.reflected;
        for (let k = 0; k < 6; k++) {
          const ripple = 1.8 * Math.sin(t * 2.9 + k * 1.5 + seed);
          const ax = rx + 1.2 * Math.sin(t * 1.33 + seed + k);
          const ay = ry + spread * (k / 6 - .5) + ripple * .35;
          ctx.globalAlpha = (.09 + .27 * flicker) * (.7 + .3 * Math.sin(t * 2.6 + k));
          ctx.drawImage(sheen, ax - 6 - ripple, ay, 12 + ripple * 2, 1.7 + k * .13);
        }
      }
      ctx.globalAlpha = 1;
    };
  }

  motion.makeGardenDetails = (image, flowerSites, lampSites, flowerClip) => {
    const flowers = flowerSites.map(site => floatingLotus(image, site));
    const amber = softEllipse(64, 80, [[0,'#fff4bcad'],[.16,'#ffdc7f99'],[.39,'#ffbb514a'],[.74,'#ff9a2615'],[1,'#ff8b1200']]);
    const shade = softEllipse(64, 80, [[0,'#6f2800bf'],[.33,'#854009a1'],[.72,'#904c0e3b'],[1,'#a45d1d00']]);
    const sheen = softEllipse(40, 10, [[0,'#fff1aecc'],[.52,'#ffc6668a'],[1,'#ffb95a00']]);
    const flames = lampSites.map((lamp, i) => candleLight(image, lamp, i, amber, shade, sheen));
    return (ctx, t) => {
      ctx.save();
      if (flowerClip) {
        ctx.save();
        ctx.clip(flowerClip, 'evenodd');
      }
      flowers.forEach(draw => draw(ctx,t));
      if (flowerClip) ctx.restore();
      flames.forEach(draw => draw(ctx,t));
      ctx.restore();
    };
  };
  motion.details = image => motion.makeGardenDetails(image, lotusSites, lanterns);
})();
