(() => {
  const motion = window.PavilionMotion ||= {};
  const width = 1500;
  const height = 478;
  const bankOriginX = 282;
  const bankOriginY = -12;
  const windSpeed = 16;

  // First foreground edge in each column of the 1500 × 927 Pallava scene.
  // This follows the rose beds, cypresses, shrine caps and gold finial.
  const skyline = [
    [0,350], [45,355], [75,387], [125,386], [177,432], [215,441],
    [269,433], [324,450], [347,389], [361,345], [379,397], [400,458],
    [425,458], [451,454], [457,390], [470,382], [477,346], [505,333],
    [510,283], [543,238], [560,244], [577,230], [607,192], [640,186],
    [651,153], [703,139], [725,128], [740,76], [755,67], [773,130],
    [795,143], [820,146], [847,166], [857,192], [881,193], [921,229],
    [925,255], [949,238], [982,280], [989,333], [1016,372],
    [1041,389], [1050,468], [1068,462], [1097,473], [1115,396],
    [1133,345], [1148,389], [1171,448], [1196,451], [1258,445],
    [1291,454], [1321,422], [1385,420], [1455,378], [1500,370]
  ];

  function smooth(low, high, n) {
    const u = Math.max(0, Math.min(1, (n - low) / (high - low)));
    return u * u * (3 - 2 * u);
  }

  function heightAt(x) {
    const next = skyline.findIndex(point => point[0] >= x);
    if (next <= 0) return skyline[next === 0 ? 0 : skyline.length - 1][1];
    const [left, low] = skyline[next - 1];
    const [right, high] = skyline[next];
    return low + (high - low) * (x - left) / (right - left);
  }

  function surface() {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  function makeMask() {
    const mask = surface();
    const ctx = mask.getContext('2d');
    const pixels = ctx.createImageData(width, height);
    for (let x = 0; x < width; x++) {
      const margin = Math.min(x, width - x);
      const top = 68 + 70 * (1 - smooth(24, 300, margin));
      const edge = heightAt(x) - 5;
      for (let y = Math.floor(top); y < edge; y++) {
        const coverage = smooth(0, 105, margin) * smooth(top, top + 82, y) * smooth(0, 20, edge - y);
        pixels.data[(y * width + x) * 4 + 3] = Math.round(255 * coverage);
      }
    }
    ctx.putImageData(pixels, 0, 0);
    return mask;
  }

  motion.sky = async function createSky(image) {
    const clouds = new Image();
    clouds.src = new URL('pavilion-clouds.webp', image.currentSrc || image.src).href;
    await clouds.decode();
    const mask = makeMask();
    const correction = surface();
    const fixed = correction.getContext('2d');
    const frame = surface();
    const sky = frame.getContext('2d');
    const strength = .81;
    const repeat = clouds.naturalWidth;
    const bank = sky.createPattern(clouds, 'repeat-x');

    function paintClouds(offset) {
      // A single repeating fill samples across the tile boundary at fractional
      // offsets without leaving a one-device-pixel gap between image draws.
      bank.setTransform(new DOMMatrix().translate(offset % repeat, bankOriginY));
      sky.fillStyle = bank;
      sky.fillRect(0, 0, width, height);
    }

    // Remove the registered photograph's contribution once. The remainder
    // carries the chosen painting's sunset colour and paper lighting.
    sky.fillStyle = 'black';
    sky.fillRect(0, 0, width, height);
    sky.globalAlpha = strength;
    paintClouds(bankOriginX);
    fixed.drawImage(image, 0, 0, width, 927);
    fixed.globalCompositeOperation = 'difference';
    fixed.drawImage(frame, 0, 0);
    sky.globalAlpha = 1;

    return function drawSky(ctx, seconds) {
      if (seconds <= 0) return;
      sky.globalCompositeOperation = 'copy';
      sky.drawImage(correction, 0, 0);
      sky.globalCompositeOperation = 'lighter';
      sky.globalAlpha = strength;
      paintClouds(bankOriginX + seconds * windSpeed);
      sky.globalAlpha = 1;
      sky.globalCompositeOperation = 'destination-in';
      sky.drawImage(mask, 0, 0);
      ctx.drawImage(frame, 0, 0);
    };
  };
})();
