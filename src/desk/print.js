// Ordered dots in print space stay fixed as the camera moves.
export const threshold = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];

export function applyPrint(image, strength = 1, alpha = 255) {
  const { data, width, height } = image;
  const original = 1 - strength;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const green = Math.max(0, Math.min(g - r, g - b)) * 1.7;
    const tone = Math.pow((r * .3 + g * .59 + b * .11) / 205, .79);
    const dot = (threshold[(y & 3) * 4 + (x & 3)] + .5) / 16;
    const value = .44 * tone + .56 * (tone > dot ? 1 : 0);
    data[i] = original * r + strength * (16 + 210 * value);
    data[i + 1] = original * g + strength * (18 + 214 * value + green);
    data[i + 2] = original * b + strength * (16 + 206 * value - green);
    data[i + 3] = alpha;
  }
}
