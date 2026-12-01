(() => {
  const motion = window.PavilionMotion ||= {};
  const assets = new URL('assets/', document.currentScript.src);
  const logicalWidth = 496;
  const logicalHeight = 292;
  const shoulder = {x: 350, y: 152};
  // The left lip of the upper Pallava plinth, just below the gilded finial.
  const perch = {x: 697, y: 167};
  const finalScale = .447;
  const arrivalStart = 3.62;
  const touchdown = 5.02;
  const trainLift = 7.25;
  const fullDisplay = 10.9;
  const displayEnd = 14.5;

  const clamp = n => Math.max(0, Math.min(1, n));
  function smooth(n) {
    const u = clamp(n);
    return u * u * (3 - 2 * u);
  }

  async function loadSheet(file) {
    const img = new Image();
    img.src = new URL(file, assets).href;
    await img.decode();
    return img;
  }

  // Time, shoulder X/Y, horizontal and vertical velocity. The curve is tangent
  // continuous at each waypoint; the last velocity carries into the leg compression.
  const approach = [
    [0.12, -92, 329, 208, -77],
    [1.32, 180, 222, 226, -89],
    [2.66, 453, 127, 169, -48],
    [arrivalStart, 596, 92, 111, -11],
    [4.16, 646, 94, 77, 23],
    [touchdown, perch.x - 4.45 * finalScale, perch.y - 88.96 * finalScale, 22, 51]
  ];

  function fly(t) {
    let i = 0;
    while (i + 2 < approach.length && approach[i + 1][0] < t) i++;
    const a = approach[i], b = approach[i + 1];
    const dt = b[0] - a[0], u = clamp((t - a[0]) / dt);
    const eased = smooth(u);
    const outgoing = u * (1 - u) * (1 - u) * dt;
    const incoming = -u * u * (1 - u) * dt;
    return {
      x: a[1] * (1 - eased) + b[1] * eased + a[3] * outgoing + b[3] * incoming,
      y: a[2] * (1 - eased) + b[2] * eased + a[4] * outgoing + b[4] * incoming
    };
  }

  // Each row corresponds to a photographed landing pose. Offsets are measured
  // from its shoulder to the toes. Once the extended toes make contact, the
  // shoulder follows their changing offset rather than letting them skate.
  const arrival = [
    [arrivalStart, -89, 22], [4.16, 45.92, 51.52],
    [touchdown, 4.45, 88.96], [5.23, -4.97, 65.14],
    [5.66, -19.32, 82.25], [6.08, -33.67, 85.56], [6.82, -35.90, 85.95]
  ];
  function landingPhase(t) {
    let i = 0;
    while (i + 2 < arrival.length && arrival[i + 1][0] < t) i++;
    const a = arrival[i], b = arrival[i + 1];
    const u = clamp((t - a[0]) / (b[0] - a[0]));
    // Legs initially compress quickly, then the joints take the bird's weight.
    const f = i === 2 ? 1 - (1 - u) * (1 - u) : smooth(u);
    return {frame: (i + f) * 7, toeX: a[1] + (b[1] - a[1]) * f, toeY: a[2] + (b[2] - a[2]) * f};
  }

  function contactShadow(ctx, t) {
    const proximity = smooth((t - 4.45) / (touchdown - 4.45));
    if (!proximity) return;
    ctx.save();
    ctx.translate(perch.x + 2, perch.y + 1.2);
    ctx.transform(1, -.21, 0, 1, 0, 0);
    ctx.scale(24 - proximity * 4, 5.6 - 2.3 * proximity);
    const shadow = ctx.createRadialGradient(0, .13, .04, 0, .13, 1);
    shadow.addColorStop(0, 'rgba(75,37,16,.44)');
    shadow.addColorStop(.4, 'rgba(97,58,33,.24)');
    shadow.addColorStop(1, 'rgba(97,58,33,0)');
    ctx.globalAlpha = proximity;
    ctx.fillStyle = shadow;
    ctx.fillRect(-1, -.12, 2, 1.45);
    ctx.restore();
  }

  // Divide the photographed fan along its quills. Neighbouring wedges overlap
  // as they gather, so each row of eyes keeps its shape through the turn.
  function separateQuills(sheet) {
    const pivotX = 384, pivotY = 489;
    const radius = 570, halfAngle = 1.62, count = 32;
    const step = 2 * halfAngle / count;
    const pieces = [];
    for (let i = 0; i < count; i++) {
      const start = i * step - halfAngle - .004;
      const end = start + step + .008;
      const x1 = pivotX + Math.sin(start) * radius, y1 = pivotY - Math.cos(start) * radius;
      const x2 = pivotX + Math.sin(end) * radius, y2 = pivotY - Math.cos(end) * radius;
      const x = Math.max(0, Math.floor(Math.min(x1, x2, pivotX)) - 1);
      const y = Math.max(0, Math.floor(Math.min(y1, y2, pivotY)) - 1);
      const slice = document.createElement('canvas');
      slice.width = Math.min(sheet.width, Math.ceil(Math.max(x1, x2, pivotX)) + 1) - x;
      slice.height = Math.min(sheet.height, Math.ceil(Math.max(y1, y2, pivotY)) + 1) - y;
      const cut = slice.getContext('2d');
      cut.translate(-x, -y);
      cut.beginPath();
      cut.moveTo(pivotX, pivotY);
      cut.lineTo(x1, y1);
      cut.lineTo(x2, y2);
      cut.closePath();
      cut.clip();
      cut.drawImage(sheet, 0, 0);
      pieces.push({slice, x: x - pivotX, y: y - pivotY, angle: (start + end) / 2});
    }
    pieces.sort((a, b) => Math.abs(b.angle) - Math.abs(a.angle));
    return {pieces, fringes: fringeFeathers(sheet)};
  }

  function fringeFeathers(sheet) {
    // Select individual eyes and trace the loose vanes of their long shafts.
    return [[380, 75], [445, 100], [290, 102], [514, 127]].map(([x, y], n) => {
      const eyeRadius = Math.hypot(x - 384, y - 489);
      const length = Math.round(eyeRadius + 38);
      const feather = document.createElement('canvas');
      feather.width = 60;
      feather.height = length + 3;
      const c = feather.getContext('2d');
      c.translate(30, length + 1);
      c.beginPath();
      for (const side of [-1, 1]) {
        for (let j = 0; j <= 80; j++) {
          const k = side === -1 ? j : 80 - j;
          const r = k / 80, top = Math.min(1, (1 - r) / .122);
          const taper = Math.sqrt(Math.max(0, top * (2 - top)));
          const vane = 2 + 9.5 * r + 12 * Math.exp(-Math.pow((r - .83) / .18, 2));
          const barbs = 1 - r * .25 * Math.abs(Math.sin(k * 2.2 + n * 1.35 + side * .5));
          c.lineTo(side * vane * taper * barbs, -length * r);
        }
      }
      c.closePath(); c.clip();
      c.rotate(-Math.atan2(x - 384, 489 - y));
      c.drawImage(sheet, -384, -489);
      return feather;
    });
  }

  // Trace the visible edge of the folded wing on the registered perch frame.
  // The feather roots extend slightly underneath it, even while the train rises.
  function trainBoundary(body) {
    const edge = new Path2D();
    const overlap = body ? 0 : 4;
    edge.moveTo(327 + overlap, 0);
    edge.lineTo(327 + overlap, 128);
    edge.bezierCurveTo(296 + overlap, 129, 254 + overlap, 159, 241 + overlap, 183);
    edge.lineTo(235 + overlap, 194);
    edge.lineTo(210 + overlap, logicalHeight + 80);
    const outside = body ? logicalWidth : 0;
    edge.lineTo(outside, logicalHeight + 80);
    edge.lineTo(outside, 0);
    edge.closePath();
    return edge;
  }

  function displayTrain(ctx, t, perchedBird, quills, bodyMask, trainMask) {
    const lift = smooth((t - trainLift) / 2.35) * (1 - smooth((t - 12.15) / (displayEnd - 12.15)));
    const spread = smooth((t - 7.77) / 2.23) * (1 - smooth((t - 11.9) / 1.83));
    const reveal = smooth((spread - .025) / .25);
    const rootX = 281, rootY = 154;
    const closedAngle = -2.13, uprightAngle = -.25;
    const swing = (uprightAngle - closedAngle) * lift;
    const toeX = shoulder.x + arrival.at(-1)[1], toeY = shoulder.y + arrival.at(-1)[2];

    ctx.save();
    ctx.translate(toeX, toeY);
    ctx.transform(1 - .105 * lift, 0, .026 * lift, 1 + .016 * lift, 0, 0);
    ctx.translate(-toeX, -toeY);
    if (reveal > 0) {
      ctx.save();
      ctx.globalAlpha *= reveal;
      ctx.translate(rootX, rootY);
      ctx.rotate(closedAngle + swing);
      ctx.scale(.68, .562);
      // Loose outside shafts trail the dense centre as the train gathers or
      // separates. When the display is complete they merge into the photograph.
      const fringeExposure = smooth((spread - .01) / .13) * (1 - smooth((spread - .55) / .37));
      if (fringeExposure > 0) {
        ctx.save();
        ctx.globalAlpha *= fringeExposure;
        for (const side of [-1, 1]) {
          quills.fringes.forEach((feather, i) => {
            const loosen = Math.sin(Math.PI * spread) * (.017 + .02 * i);
            const stagger = (side * .04 - .08) * Math.sin(Math.PI * spread);
            const angle = side * ((.045 + .955 * spread + stagger) * 1.56 + loosen);
            const length = .92 - .05 * i;
            ctx.save(); ctx.rotate(angle); ctx.scale(.95, length);
            ctx.drawImage(feather, -30, 1 - feather.height); ctx.restore();
          });
        }
        ctx.restore();
      }
      for (const piece of quills.pieces) {
        const side = piece.angle / 1.62;
        const fringe = Math.abs(side);
        // Inner shafts lead the outer feathers. The short, low-amplitude
        // flutter travels towards opposite edges once they are fully raised.
        const stagger = (side * .04 - fringe * .08) * Math.sin(Math.PI * spread);
        const flutter = spread * spread * (.006 * Math.sin(11 * t - side * 3) + .003 * Math.sin(16.1 * t + side));
        const rotation = piece.angle * (-.955 * (1 - spread) + stagger) + flutter * (.35 + fringe);
        ctx.save();
        ctx.rotate(rotation);
        ctx.drawImage(piece.slice, piece.x, piece.y);
        ctx.restore();
      }
      ctx.restore();
    }
    if (reveal < 1) {
      ctx.save();
      ctx.globalAlpha *= 1 - reveal;
      ctx.translate(rootX, rootY);
      ctx.rotate(swing);
      ctx.translate(-rootX, -rootY);
      ctx.clip(trainMask);
      ctx.drawImage(perchedBird, 0, 0);
      ctx.restore();
    }
    ctx.clip(bodyMask);
    ctx.drawImage(perchedBird, 0, 0);
    ctx.restore();
  }

  motion.peacock = async () => {
    const [flaps, landing, fan] = await Promise.all([
      loadSheet('peacock-wingbeats.webp'), loadSheet('peacock-arrival.webp'),
      loadSheet('peacock-fan.webp').catch(() => null)
    ]);
    const quills = fan && separateQuills(fan);
    const bodyMask = trainBoundary(true), trainMask = trainBoundary(false);
    const bird = document.createElement('canvas');
    bird.width = logicalWidth; bird.height = logicalHeight;
    const ink = bird.getContext('2d');
    const plumage = document.createElement('canvas');
    plumage.width = logicalWidth; plumage.height = logicalHeight + 80;
    const plume = plumage.getContext('2d');
    let lastFrame = -1, lastSheet;
    function expose(img, index, columns, cellHeight, isFlight) {
      const col = index % columns, row = Math.floor(index / columns);
      ink.drawImage(img, col * 352, row * cellHeight, 352, cellHeight,
        0, isFlight ? 15 : 0, logicalWidth, isFlight ? 260 : logicalHeight);
    }

    function sample(sheet, frame, isFlight) {
      if (sheet === lastSheet && frame === lastFrame) return;
      lastSheet = sheet; lastFrame = frame;
      const i = Math.floor(frame), u = frame - i;
      const next = isFlight ? (i + 1) % 36 : Math.min(42, i + 1);
      const columns = isFlight ? 6 : 7, cellHeight = isFlight ? 184 : 208;
      ink.clearRect(0, 0, bird.width, bird.height);
      // Adjacent samples are already geometry-warped between measured feather
      // and body landmarks. Add their premultiplied samples at sub-frame time.
      ink.globalAlpha = 1 - u;
      expose(sheet, i, columns, cellHeight, isFlight);
      if (u > .0001) {
        ink.globalCompositeOperation = 'lighter';
        ink.globalAlpha = u;
        expose(sheet, next, columns, cellHeight, isFlight);
        ink.globalCompositeOperation = 'source-over';
      }
      ink.globalAlpha = 1;
    }

    function foldTrain(t, footY) {
      plume.clearRect(0, 0, plumage.width, plumage.height);
      const elapsed = Math.max(0, t - touchdown);
      const droop = smooth(elapsed / 1.23);
      const breath = smooth(elapsed / 1.55) * (.0039 * Math.sin(elapsed * 2.15) + .0011 * Math.sin(elapsed * 3.03));
      const supportY = shoulder.y + footY;
      for (let x = 0; x < logicalWidth; x += 4) {
        const feather = smooth((270 - x) / 234);
        const tip = feather * feather;
        // The train is free to settle downslope. The tips respond later than
        // the supported feathers, with a small damped overshoot after landing.
        const delay = .22 * feather;
        const lag = Math.max(0, elapsed - delay);
        const lift = 7.8 * Math.exp(-2.4 * lag) * Math.sin(7.0 * lag);
        const sway = .95 * Math.sin(t * 1.65 - feather * 1.55);
        const shift = tip * (45 * droop + lift + sway * droop);
        const chest = smooth((x - 280) / 65);
        const height = 1 + breath * chest;
        const strip = Math.min(4, logicalWidth - x);
        plume.drawImage(bird, x, 0, strip, logicalHeight,
          x, shift + supportY * (1 - height), strip, logicalHeight * height);
      }
      return plumage;
    }

    function draw(ctx, seconds) {
      if (seconds < approach[0][0]) return;
      const landed = seconds >= touchdown, flying = seconds < arrivalStart;
      const size = .238 + (finalScale - .238) * smooth((seconds - .08) / 4.72);
      const position = fly(seconds);
      let feathering = bird;
      let angle = 0;

      if (flying) {
        const u = clamp((seconds - approach[0][0]) / (arrivalStart - approach[0][0]));
        const cycle = 7 * u + .39 * Math.sin(2 * Math.PI * u);
        const phase = cycle - Math.floor(cycle);
        sample(flaps, phase * 36, true);
        const lift = Math.sin(Math.PI * u);
        position.y -= 2.9 * lift * Math.cos(2 * Math.PI * phase - .45);
        angle = -.047 * lift + .014 * lift * Math.sin(2 * Math.PI * phase);
      } else {
        const pose = landingPhase(seconds);
        sample(landing, pose.frame, false);
        if (landed) {
          position.x = perch.x - pose.toeX * size;
          position.y = perch.y - pose.toeY * size;
          feathering = foldTrain(seconds, pose.toeY);
        } else {
          angle = -.095 * Math.sin(Math.PI * (seconds - arrivalStart) / (touchdown - arrivalStart));
        }
      }
      contactShadow(ctx, seconds);
      ctx.save();
      ctx.translate(position.x, position.y);
      ctx.rotate(angle);
      ctx.scale(size, size);
      ctx.translate(-shoulder.x, -shoulder.y);
      if (quills && seconds > trainLift && seconds < displayEnd) {
        displayTrain(ctx, seconds, feathering, quills, bodyMask, trainMask);
      } else {
        ctx.drawImage(feathering, 0, 0);
      }
      ctx.restore();
    }
    draw.displayAt = quills ? fullDisplay : trainLift;
    draw.perchedAt = quills ? displayEnd : trainLift;
    return draw;
  };
})();
