(() => {
  const root = new URL('assets/', document.currentScript.src);
  const images = new Map();

  window.paintGardenGarlands = (ctx, art, seconds, portrait) => {
    const type = portrait ? 'portrait' : 'landscape';
    let atlas = images.get(type);
    if (!atlas) {
      atlas = new Image();
      images.set(type, atlas);
      atlas.src = new URL('garden-' + type + '-garlands.webp', root).href;
    }
    if (!atlas.complete || !atlas.naturalWidth) return;

    const strength = Math.min(1, seconds * 1.6);
    window.gardenGarlandLayout[type].forEach(([x,y,w,h,row], i) => {
      // One breeze travels across the roof. Each flower string trails it
      // by a different amount depending on its position and hanging length.
      const lag = x / art.naturalWidth * 2.7 + h * .006;
      const breeze = .71 * Math.sin(seconds * 1.64 - lag)
        + .20 * Math.sin(seconds * 2.27 - lag * 1.5 + i * .32)
        + .09 * Math.sin(seconds * .74 + i * .5);
      const pose = Math.round(12 + 12 * strength * breeze);
      ctx.drawImage(atlas, 1 + pose * (w+2), row, w, h, x, y, w, h);
    });
  };
})();
