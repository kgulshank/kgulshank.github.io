(() => {
  // Measure each bloom on its own painting. Keep the petals together while the
  // water around the leaf and its reflection stretches back to a fixed boundary.
  function bloom(x, top, contact, width, drift, seed) {
    const height = contact - top;
    const halfPatch = Math.ceil(width * .89 + drift * 1.2);
    const above = Math.ceil(height * .38 + 8);
    return [
      x - halfPatch, top - above, halfPatch * 2, above + height * 2 + 10,
      x - width / 2, x + width / 2, top, contact, drift, seed
    ];
  }

  const landscapes = [
    bloom(121, 851, 898, 99, 16, .72),
    bloom(588, 846, 878, 72, 12, 2.6),
    bloom(1088, 846, 878, 68, 11, 4.1),
    bloom(1553, 860, 902, 95, 16, 1.9),
    bloom(1659, 859, 881, 53, 8, 5.2)
  ];
  const portraits = [
    bloom(507, 1098, 1108, 23, 3.2, .2),
    bloom(536, 1107, 1120, 29, 3.5, 3.8),
    bloom(342, 1115, 1129, 33, 3.8, 2.7),
    bloom(523, 1128, 1141, 30, 3.7, .8),
    bloom(376, 1146, 1166, 43, 5.2, 1.9),
    bloom(567, 1146, 1166, 46, 5.8, 3.3),
    bloom(678, 1197, 1236, 73, 9.2, .7),
    bloom(286, 1219, 1253, 78, 10, 4.1),
    bloom(634, 1315, 1367, 105, 14, 2.3),
    bloom(94, 1388, 1453, 130, 16, 5.8),
    bloom(609, 1533, 1629, 189, 22, 2.9)
  ];

  function lamp(x, y, size, reflected) {
    return {x, y, size, reflected};
  }

  // Wicks, glass panes, and the pool reflection beneath each front-row lamp.
  const landscapeLamps = [
    lamp(84, 549, .80), lamp(149, 559, .64), lamp(202, 568, .5),
    lamp(341, 585, .42), lamp(373, 592, .38), lamp(398, 598, .3),
    lamp(1330, 598, .30), lamp(1355, 592, .37), lamp(1386, 586, .43),
    lamp(1476, 574, .52), lamp(1524, 567, .58), lamp(1578, 556, .65),
    lamp(1647, 547, .82),
    lamp(260, 802, 1.28, [260, 879, 28]), lamp(446, 802, 1.25, [446, 878, 31]),
    lamp(1306, 802, 1.22, [1306, 880, 32]), lamp(1487, 802, 1.27, [1487, 878, 27]),
    lamp(365, 753, 1.65, [365, 891, 29]), lamp(1367, 753, 1.65, [1367, 890, 29]),
    lamp(553, 701, 1.02), lamp(1175, 701, 1.04), lamp(554, 760, .78),
    lamp(1176, 760, .78), lamp(506, 721, .68), lamp(1224, 721, .68),
    lamp(593, 709, .61), lamp(1136, 709, .61), lamp(630, 720, .79),
    lamp(1104, 720, .77), lamp(733, 680, .71), lamp(994, 680, .72),
    lamp(866, 678, 1.04, [865, 881, 32])
  ];
  const portraitLamps = [
    lamp(14, 854, .88), lamp(111, 869, .69), lamp(111, 932, .5),
    lamp(828, 869, .7), lamp(828, 932, .5), lamp(935, 854, .88),
    lamp(330, 986, .52), lamp(613, 986, .52), lamp(247, 1084, .91),
    lamp(691, 1084, .91), lamp(115, 1138, 1.1), lamp(821, 1138, 1.12),
    lamp(4, 1187, 1.28), lamp(936, 1187, 1.28),
    lamp(376, 1107, .48), lamp(572, 1118, .57),
    lamp(338, 1172, .91, [338, 1199, 19]), lamp(611, 1176, .96, [611, 1199, 21]),
    lamp(228, 1282, 1.45, [228, 1333, 35]), lamp(722, 1265, 1.42, [722, 1312, 33]),
    lamp(195, 1482, 2.65, [195, 1572, 53]), lamp(780, 1425, 2.3, [780, 1512, 45])
  ];

  // Across the steps the mobile pool narrows into the distance. Pin both
  // stone edges and the waterline while moving the reflected garden in ribbons.
  function pool(art, portrait) {
    const width = art.naturalWidth;
    const height = art.naturalHeight;
    const waterline = portrait ? 1093 : 845;
    const nearBank = portrait ? 1338 : waterline;
    const rows = [];
    for (let y = waterline; y < height;) {
      const depth = (y - waterline) / (height - waterline);
      const band = Math.min(height - y, portrait ? 3 + Math.floor(depth * 5) : 2);
      const fraction = portrait ? Math.max(0, (nearBank - y) / (nearBank - waterline)) : 0;
      const left = 309 * fraction;
      const right = width - 312 * fraction;
      rows.push({y, band, depth, left, right});
      y += band;
    }
    const shore = new Path2D();
    if (portrait) {
      shore.moveTo(309, waterline);
      shore.lineTo(629, waterline);
      shore.lineTo(width, nearBank);
    } else {
      shore.moveTo(0, 855);
      shore.lineTo(width * .23, 848);
      shore.lineTo(width * .5, waterline);
      shore.lineTo(width * .77, 848);
      shore.lineTo(width, 853);
    }
    shore.lineTo(width, height);
    shore.lineTo(0, height);
    if (portrait) shore.lineTo(0, nearBank);
    shore.closePath();

    // Keep each floating oil lamp crisp inside the rippling reflections.
    const bowls = portrait ? [
      [376, 1111, 12, 6], [572, 1118, 13, 8], [338, 1173, 20, 13],
      [611, 1177, 21, 13], [228, 1282, 37, 25], [722, 1266, 35, 25],
      [195, 1483, 64, 42], [780, 1427, 56, 38]
    ] : [];
    for (const [x, y, rx, ry] of bowls) {
      shore.moveTo(x + rx, y);
      shore.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    }
    return {
      shore,
      draw(ctx, t) {
        ctx.save();
        ctx.clip(shore, 'evenodd');
        for (const {y, band, depth, left, right} of rows) {
          const wave = Math.sin(y * .098 - t * 2.23 + Math.sin(y * .027 + t * .75));
          const cross = Math.sin(y * .23 + t * 1.71);
          const strength = (.47 + 2.75 * depth) * Math.min(1, (y - waterline) / 12);
          const dx = strength * (wave + .33 * cross);
          const dy = strength * .26 * Math.sin(y * .16 + t * 1.3);
          // Two different surface slopes meet in the middle of the pool.
          const middle = (left + right) / 2;
          const bend = strength * Math.sin(y * .078 + t * 1.32);
          const fromY = Math.max(0, Math.min(height - band - .5, y + dy));
          ctx.drawImage(art, left, fromY, middle - left, band + .5,
            left - Math.abs(dx) - 1, y, middle - left + Math.abs(dx) + bend + 1.5, band + .5);
          ctx.drawImage(art, middle, fromY, right - middle, band + .5,
            middle + bend, y, right - middle - bend + Math.abs(dx) + 1, band + .5);
        }
        ctx.restore();
      }
    };
  }

  let lastSource;
  let paint;
  window.paintGardenDetails = (ctx, art, seconds, portrait) => {
    if (!art.naturalWidth || !window.PavilionMotion?.makeGardenDetails) return;
    const source = art.currentSrc || art.src;
    if (lastSource !== source) {
      const water = pool(art, portrait);
      const details = window.PavilionMotion.makeGardenDetails(art,
        portrait ? portraits : landscapes, portrait ? portraitLamps : landscapeLamps, water.shore);
      paint = (context, time) => {
        water.draw(context, time);
        details(context, time);
      };
      lastSource = source;
    }
    paint(ctx, seconds);
  };
})();
