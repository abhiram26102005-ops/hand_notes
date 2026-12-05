// Normalize ink into a fixed canvas, keeping its aspect ratio.
export async function processImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = 'white'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const gray = new Uint8Array(canvas.width * canvas.height);
    // Otsu threshold adapts to paper and lighting while rejecting empty pages.
    const histogram = new Array(256).fill(0);
    for (let i = 0; i < gray.length; i++) {
      const p = i * 4; gray[i] = Math.round(.299 * data.data[p] + .587 * data.data[p + 1] + .114 * data.data[p + 2]); histogram[gray[i]]++;
    }
    let total = 0; histogram.forEach((n, i) => total += n * i);
    let weight = 0, sum = 0, best = 0, threshold = 200;
    for (let i = 0; i < 256; i++) {
      weight += histogram[i]; sum += i * histogram[i];
      if (!weight || weight === gray.length) continue;
      const variance = weight * (gray.length - weight) * (sum / weight - (total - sum) / (gray.length - weight)) ** 2;
      if (variance > best) { best = variance; threshold = i; }
    }
    // Near-uniform images do not contain usable handwriting.
    if (best === 0 || threshold > 245) throw new Error('This image appears blank. Please upload a clear photo of handwriting.');
    let minX = canvas.width, minY = canvas.height, maxX = -1, maxY = -1, ink = 0;
    for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
      const i = y * canvas.width + x;
      if (gray[i] <= threshold) { ink++; minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
      const v = gray[i] <= threshold ? 0 : 255;
      data.data[i * 4] = data.data[i * 4 + 1] = data.data[i * 4 + 2] = v; data.data[i * 4 + 3] = 255;
    }
    if (ink < Math.max(12, gray.length * .0001) || ink > gray.length * .9) throw new Error('This image appears blank or unclear. Please upload a clear photo of handwriting.');
    ctx.putImageData(data, 0, 0);
    const clean = document.createElement('canvas'); clean.width = 256; clean.height = 256;
    const c = clean.getContext('2d', { willReadFrequently: true }); c.fillStyle = 'white'; c.fillRect(0, 0, 256, 256);
    const w = maxX - minX + 1, h = maxY - minY + 1, ratio = Math.min(240 / w, 240 / h);
    c.drawImage(canvas, minX, minY, w, h, (256 - w * ratio) / 2, (256 - h * ratio) / 2, w * ratio, h * ratio);
    const pixels = c.getImageData(0, 0, 256, 256).data;
    const features = new Array(8 * 8 * 9).fill(0);
    for (let y = 1; y < 255; y++) for (let x = 1; x < 255; x++) {
      const at = (xx, yy) => pixels[(yy * 256 + xx) * 4];
      const gx = at(x + 1, y) - at(x - 1, y), gy = at(x, y + 1) - at(x, y - 1);
      const magnitude = Math.hypot(gx, gy); let angle = Math.atan2(gy, gx); if (angle < 0) angle += Math.PI; if (angle >= Math.PI) angle -= Math.PI;
      const bin = Math.min(8, Math.floor(angle / Math.PI * 9)); features[(Math.floor(y / 32) * 8 + Math.floor(x / 32)) * 9 + bin] += magnitude;
    }
    const norm = Math.hypot(...features); if (!norm) throw new Error('No handwriting could be detected in this image.');
    return { features: features.map(v => v / norm), cleaned: clean.toDataURL('image/png'), original: await fileToDataUrl(file) };
  } catch (err) { if (err instanceof DOMException || err instanceof Event) throw new Error('Could not read this image. Please choose a valid image file.'); throw err; }
  finally { URL.revokeObjectURL(url); }
}
function fileToDataUrl(file) { return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error('Could not read this image.')); reader.readAsDataURL(file); }); }
export function similarity(a, b) { return Math.max(0, Math.min(1, a.reduce((sum, value, i) => sum + value * b[i], 0))); }
