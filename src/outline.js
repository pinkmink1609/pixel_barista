// The outer edge of a sprite as a one-pixel line: where a piece of furniture goes once it is bought.

export function createOutline(image) {
  const { naturalWidth: width, naturalHeight: height } = image;
  const canvas = document.createElement('canvas');
  canvas.className = 'sprite';
  if (width === 0) return canvas; // the picture did not load
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, width, height);
  const isSolid = (x, y) => x >= 0 && x < width && y >= 0 && y < height && data[(y * width + x) * 4 + 3] > 0;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--tan');
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const isInside = isSolid(x - 1, y) && isSolid(x + 1, y) && isSolid(x, y - 1) && isSolid(x, y + 1);
      if (isSolid(x, y) && !isInside) ctx.fillRect(x, y, 1, 1);
    }
  }
  return canvas;
}
