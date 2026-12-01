(() => {
  const assetRoot = new URL('assets/', document.currentScript.src);
  const skies = new Map();

  function makeCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  function cloudBand(atlas, height, near) {
    const width = atlas.naturalWidth;
    const tile = makeCanvas(width * 2, height);
    const ctx = tile.getContext('2d');
    ctx.drawImage(atlas, 0, height, width, height, 0, 0, width, height);
    ctx.save();
    ctx.translate(width * 2, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(atlas, 0, height, width, height, 0, 0, width, height);
    ctx.restore();

    const blend = ctx.createLinearGradient(0, height * .22, 0, height * .78);
    blend.addColorStop(0, near ? 'white' : 'transparent');
    blend.addColorStop(1, near ? 'transparent' : 'white');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = blend;
    ctx.fillRect(0, 0, tile.width, height);
    return ctx.createPattern(tile, 'repeat-x');
  }

  function prepare(portrait) {
    const sky = { ready: false };
    skies.set(portrait, sky);
    const atlas = new Image();
    atlas.onload = () => {
      const width = atlas.naturalWidth;
      const height = Math.round(atlas.naturalHeight / 3);
      const layer = makeCanvas(width, height);
      Object.assign(sky, {
        atlas, layer, ctx: layer.getContext('2d'),
        near: cloudBand(atlas, height, true), far: cloudBand(atlas, height, false),
        frame: -1, ready: true
      });
    };
    atlas.src = new URL(`garden-${portrait ? 'portrait' : 'landscape'}-sky.webp`, assetRoot).href;
    return sky;
  }

  function paintBand(ctx, pattern, offset, width, height) {
    const x = offset % (width * 2);
    ctx.save();
    ctx.translate(x, 0);
    ctx.fillStyle = pattern;
    ctx.fillRect(-x, 0, width, height);
    ctx.restore();
  }

  window.paintGardenSky = function paintGardenSky(context, art, seconds, portrait) {
    const sky = skies.get(portrait) || prepare(portrait);
    if (!sky.ready) return;
    const { ctx, layer, atlas, near, far } = sky;
    const { width, height } = layer;
    const frame = Math.floor(seconds * 24);
    if (frame !== sky.frame) {
      sky.frame = frame;
      const travel = frame / 24 * width * (portrait ? .018 : .013);
      // Move only deviations from the sunset's local color. Higher wisps pass
      // the viewer faster than the distant cloud bank behind the roofline.
      ctx.globalCompositeOperation = 'copy';
      ctx.drawImage(atlas, 0, 0, width, height, 0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';
      paintBand(ctx, far, travel * .47, width, height);
      paintBand(ctx, near, travel, width, height);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(atlas, 0, height * 2, width, height, 0, 0, width, height);
    }
    context.drawImage(layer, 0, 0, art.naturalWidth, height * art.naturalWidth / width);
  };
})();
