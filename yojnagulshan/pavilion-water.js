(() => {
  const motion = window.PavilionMotion ||= {};
  const turn = Math.PI * 2;

  // Each outlet follows a painted stream on the Pallava mandap's fountain.
  // These coordinates use the 1500 × 927 background raster.
  // Start X/Y, landing X/Y, width at the lip.
  const outlets = [
    [735, 546, 734, 568, 1.2], [768, 546, 769, 568, 1.2],
    [717, 579, 716, 613, 2.1], [725, 581, 724, 613, 1.5],
    [772, 581, 772, 614, 1.4], [782, 579, 784, 614, 2.0],
    [690, 624, 688, 693, 2.4], [700, 625, 699, 693, 1.4],
    [716, 627, 715, 696, 3.0], [720, 628, 719, 695, 2.0],
    [752, 627, 752, 694, 1.5], [790, 627, 789, 694, 2.4],
    [800, 628, 801, 695, 1.6], [812, 625, 815, 694, 2.6],
    [658, 710, 653, 785, 2.9], [668, 712, 665, 787, 2.7],
    [688, 714, 683, 792, 2.7], [712, 715, 707, 795, 3.1],
    [752, 716, 751, 792, 1.7], [793, 715, 791, 792, 2.8],
    [811, 714, 815, 789, 2.1], [830, 712, 833, 789, 2.4],
    [839, 710, 844, 785, 3.1]
  ];

  function poolSurface() {
    const pool = new Path2D();
    pool.moveTo(337, 829);
    pool.bezierCurveTo(345, 795, 552, 762, 752, 758);
    pool.bezierCurveTo(949, 762, 1149, 793, 1165, 825);
    pool.bezierCurveTo(1167, 854, 967, 878, 750, 878);
    pool.bezierCurveTo(537, 878, 346, 852, 337, 829);
    pool.closePath();
    return pool;
  }

  function waterOcclusions() {
    // Holes in the water mask keep the stone base, the petal garland and the
    // two foreground brass lanterns completely anchored during refraction.
    const mask = new Path2D();
    mask.rect(300, 735, 900, 180);
    mask.moveTo(710, 743); mask.lineTo(786, 743); mask.lineTo(783, 773);
    mask.bezierCurveTo(840, 772, 887, 782, 899, 795);
    mask.bezierCurveTo(875, 819, 625, 823, 601, 798);
    mask.bezierCurveTo(605, 783, 652, 774, 713, 773);
    mask.closePath();
    for (const center of [392, 1114]) {
      mask.moveTo(center - 31, 890); mask.lineTo(center - 32, 813);
      mask.lineTo(center - 35, 808); mask.lineTo(center - 26, 800);
      mask.quadraticCurveTo(center - 30, 782, center - 6, 773);
      mask.lineTo(center - 5, 748); mask.lineTo(center + 5, 748); mask.lineTo(center + 6, 773);
      mask.quadraticCurveTo(center + 30, 782, center + 26, 800);
      mask.lineTo(center + 35, 807); mask.lineTo(center + 31, 813);
      mask.lineTo(center + 31, 890); mask.closePath();
    }
    return mask;
  }

  function seededRandom(seed) {
    let value = seed;
    return () => {
      value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }

  function prepareStream(image, [startX, startY, endX, endY, width], index) {
    const random = seededRandom((index + 41) * 3517);
    const height = endY - startY;
    const count = Math.ceil(height / 10);
    const glints = Array.from({length: count}, (_, i) => ({
      phase: (i + random() * .7) / count,
      speed: 1.2 + random() * .45,
      length: .08 + random() * .16,
      offset: (random() - .5) * width,
      width: 1.25 + random() * width * .72,
      alpha: .42 + random() * .53
    }));
    const left = Math.floor(Math.min(startX, endX) - width - 2);
    const texture = document.createElement('canvas');
    texture.width = Math.ceil(Math.max(startX, endX) + width + 2 - left);
    texture.height = height + 8;
    const source = texture.getContext('2d');
    source.drawImage(image, left, startY - 4, texture.width, texture.height, 0, 0, texture.width, texture.height);
    // Retain a feathered sliver of the original photographed glaze and water
    // texture. Each moving caustic then refracts the actual scene behind it.
    const mask = document.createElement('canvas');
    mask.width = texture.width; mask.height = texture.height;
    const alpha = mask.getContext('2d');
    for (let y = 0; y < mask.height; y++) {
      const fraction = Math.max(0, Math.min(1, (y - 4) / height));
      const x = startX - left + (endX - startX) * Math.sqrt(fraction);
      const gradient = alpha.createLinearGradient(x - width, 0, x + width, 0);
      gradient.addColorStop(0, 'transparent'); gradient.addColorStop(.33, '#000');
      gradient.addColorStop(.67, '#000'); gradient.addColorStop(1, 'transparent');
      alpha.fillStyle = gradient; alpha.fillRect(0, y, mask.width, 1);
    }
    source.globalCompositeOperation = 'destination-in'; source.drawImage(mask, 0, 0);
    const bands = [];
    for (let y = 1; y < height - 2; y += 4) {
      bands.push({y, phase: Math.sqrt(y / height) * height * .285});
    }
    return {startX, startY, endX, endY, width, height, texture, left, bands, glints, seed: random() * turn};
  }

  function fallingY(stream, progress) {
    // A thin sheet leaves the lip slowly and accelerates on its way down.
    return stream.startY + stream.height * (.20 * progress + .80 * progress * progress);
  }

  function fallingX(stream, progress, t) {
    const bend = stream.startX + (stream.endX - stream.startX) * progress;
    const turbulence = Math.sin(progress * 14 - t * 7.1 + stream.seed) +
      .48 * Math.sin(progress * 23 - t * 9.6 + stream.seed * 2);
    return bend + turbulence * progress * stream.width * .16;
  }

  function makeHighlight() {
    const texture = document.createElement('canvas');
    texture.width = 24; texture.height = 64;
    const brush = texture.getContext('2d');
    const across = brush.createLinearGradient(0, 0, 24, 0);
    across.addColorStop(0, 'rgba(116,139,132,0)');
    across.addColorStop(.18, 'rgba(133,155,145,.22)');
    across.addColorStop(.4, 'rgba(222,236,222,.39)');
    across.addColorStop(.57, 'rgba(255,253,237,.93)');
    across.addColorStop(.73, 'rgba(255,254,245,.79)');
    across.addColorStop(1, 'rgba(255,248,221,0)');
    brush.fillStyle = across; brush.fillRect(0, 0, 24, 64);
    brush.globalCompositeOperation = 'destination-in';
    const along = brush.createLinearGradient(0, 0, 0, 64);
    along.addColorStop(0, 'transparent'); along.addColorStop(.26, 'rgba(0,0,0,.43)');
    along.addColorStop(.64, '#000'); along.addColorStop(.82, 'rgba(0,0,0,.74)');
    along.addColorStop(1, 'transparent');
    brush.fillStyle = along; brush.fillRect(0, 0, 24, 64);
    return texture;
  }

  function drawStream(ctx, stream, t, highlight) {
    const {startX, startY, endX, endY, width, height} = stream;
    for (const band of stream.bands) {
      const wave = band.phase - t * 9 + stream.seed;
      const dy = 2.4 * Math.sin(wave) + .6 * Math.sin(wave * 1.8);
      const dx = width * .19 * Math.sin(wave * .82);
      ctx.drawImage(stream.texture, 0, band.y + 4 + dy, stream.texture.width, 4.1,
        stream.left + dx, startY + band.y, stream.texture.width, 4.1);
    }
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(startX + (endX - startX) * .65, startY + height * .28, endX, endY);
    ctx.strokeStyle = 'rgba(215,232,221,.19)';
    ctx.lineWidth = width * 1.35;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(254,250,230,.27)';
    ctx.lineWidth = Math.max(.65, width * .52);
    ctx.stroke();

    // Alternating refracted and reflected edges give each travelling piece
    // dimension; their spacing stretches naturally as the fragments fall.
    for (const glint of stream.glints) {
      const p = (t * glint.speed + glint.phase) % 1;
      const tail = Math.max(0, p - glint.length);
      const x0 = fallingX(stream, tail, t) + glint.offset;
      const x1 = fallingX(stream, p, t) + glint.offset;
      const y0 = fallingY(stream, tail), y1 = fallingY(stream, p);
      const visibility = Math.min(1, p * 12, (1 - p) * 18);
      ctx.globalAlpha = glint.alpha * visibility;
      ctx.drawImage(highlight, (x0 + x1 - glint.width) / 2, y0, glint.width, Math.max(.3, y1 - y0));
    }
    ctx.globalAlpha = 1;
  }

  function drawSplash(ctx, stream, t) {
    // Small, ballistic spray stays close to the places where the water lands.
    const baseWidth = stream.width;
    for (let i = 0; i < 5; i++) {
      const p = (t * (1.75 + .11 * i) + stream.seed + i * .373) % 1;
      const direction = i % 2 === 0 ? 1 : -1;
      const travel = (2.2 + i) * p * baseWidth / 1.9;
      const x = stream.endX + direction * travel;
      const y = stream.endY - (1 + i * .35) * baseWidth * 4 * p * (1 - p);
      ctx.globalAlpha = .55 * Math.sin(Math.PI * p);
      ctx.beginPath();
      ctx.ellipse(x, y, .50 + i * .09, .68 + i * .11, direction * .35, 0, turn);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function ripples(ctx, t) {
    // In perspective these are long, broken highlights attached to wave
    // crests. Their upper halves disappear behind the flower-ringed base.
    for (let i = 0; i < 8; i++) {
      const age = (t * .28 + i / 8) % 1;
      const radius = 100 + 226 * age;
      const opacity = Math.sin(Math.PI * age) * .18;
      const angle = .13 + .13 * Math.sin(i * 2.17 + t * .42);
      ctx.globalAlpha = opacity;
      ctx.strokeStyle = '#fff3cf';
      ctx.lineWidth = .85 + age * .55;
      ctx.beginPath();
      ctx.ellipse(750, 793, radius, radius * .174, 0, angle, angle + .82);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(750, 793, radius, radius * .174, 0, 1.67 + angle, 2.15 + angle);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  motion.water = image => {
    const surface = poolSurface();
    const mask = waterOcclusions();
    const streams = outlets.map((outlet, index) => prepareStream(image, outlet, index));
    const highlight = makeHighlight();
    // Only the water's pixels are needed for the reflection pass. Drawing
    // this small crop is possible with a hosted source without pixel reads.
    const texture = document.createElement('canvas');
    texture.width = 844; texture.height = 132;
    texture.getContext('2d').drawImage(image, 328, 753, 844, 132, 0, 0, 844, 132);
    const stations = [333, 536, 750, 960, 1168];
    const foam = new Path2D();
    foam.ellipse(672, 790, 39, 7, -.045, 0, turn);
    foam.moveTo(865, 791);
    foam.ellipse(826, 790, 39, 7, .045, 0, turn);

    return (ctx, t) => {
      ctx.save();
      ctx.clip(surface);
      ctx.clip(mask, 'evenodd');
      // Sample adjoining reflected bands. Their horizontal stretch differs
      // across the pool, so the two lantern reflections refract independently.
      for (let y = 763; y < 880; y += 2) {
        const depth = (y - 763) / 117;
        const phase = (y - 763) / (4.6 + depth * 3);
        const shiftY = Math.sin(phase * 1.8 - t * 3.9) * (.49 + .76 * depth)
          + .36 * Math.sin(phase * .81 + t * 2.65);
        let previous = Math.sin(phase - t * 3.3) * (1.3 + depth * 2.25);
        for (let i = 1; i < stations.length; i++) {
          const left = stations[i - 1], right = stations[i];
          const next = Math.sin(phase - t * 3.3 + i * 1.31) * (1.3 + depth * 2.25)
            + .67 * Math.sin(phase * 1.67 + t * 2.4 + i);
          ctx.drawImage(texture, left - 328 + previous, y - 753 + shiftY,
            right - left + next - previous, 2.2, left, y, right - left + .2, 2.2);
          previous = next;
        }
      }
      ripples(ctx, t);
      ctx.restore();

      ctx.save();
      ctx.clip(foam);
      for (let y = 782; y < 803; y += 2) {
        const x = Math.sin(y * .66 - t * 5.8) * 1.7;
        const shift = Math.sin(y * .94 - t * 7.3) * 1.05;
        ctx.drawImage(texture, 300 + x, y - 753 + shift, 240, 2.1, 628, y, 240, 2.1);
      }
      ctx.restore();

      ctx.save();
      ctx.lineCap = 'round';
      ctx.fillStyle = '#fff5d7';
      for (const stream of streams) {
        drawStream(ctx, stream, t, highlight);
        if (stream.width >= 2.4) drawSplash(ctx, stream, t);
      }
      ctx.restore();
    };
  };
})();
