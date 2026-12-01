(() => {
  const motion = window.PavilionMotion ||= {};
  const atlasUrl = new URL('assets/pallava-bells.webp?v=32.1', document.currentScript.src);

  // Each cutout has its own attachment point on the painted stone lintel.
  // Atlas x, scene x and y, sprite width and height, attachment x.
  const strands = [
    [2, 485, 418, 22, 84, 496],
    [27, 499, 415, 22, 154, 509.6],
    [52, 511, 466, 14, 89, 514],
    [69, 585, 485, 20, 69, 595.3],
    [92, 660, 498, 21, 73, 671],
    [116, 688, 469, 20, 75, 697.2],
    [139, 740, 393, 22, 106, 750],
    [164, 794, 469, 20, 76, 803.3],
    [187, 821, 498, 21, 73, 831.6],
    [211, 896, 485, 20, 70, 905.5],
    [234, 973, 466, 13, 102, 979.8],
    [250, 980, 415, 22, 156, 990.3],
    [275, 993, 417, 22, 89, 1002.8]
  ];

  motion.bells = async () => {
    const atlas = new Image();
    atlas.src = atlasUrl;
    await atlas.decode();
    return (ctx, seconds) => {
      if (seconds <= 0) return;
      ctx.save();
      ctx.globalAlpha *= Math.min(1, seconds * 3);
      // The upper atlas contains only the restored pixels behind the cords.
      ctx.drawImage(atlas, 0, 0, 540, 182, 480, 391, 540, 182);
      const strength = .075 * (1 - Math.exp(-1.5 * seconds));
      for (const [sx, left, top, width, height, pivot] of strands) {
        const lag = (pivot - 490) / 540 * .82 + height * .005;
        const wind = .75 * Math.sin(1.47 * seconds - lag)
                   + .18 * Math.sin(1.94 * seconds - 1.37 * lag)
                   + .07 * Math.sin(.62 * seconds + lag);
        ctx.save();
        ctx.translate(pivot, top + 1);
        ctx.rotate(wind * strength);
        ctx.drawImage(atlas, sx, 184, width, height, left - pivot, -1, width, height);
        ctx.restore();
      }
      ctx.restore();
    };
  };
})();
