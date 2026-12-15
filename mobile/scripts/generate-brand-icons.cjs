const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const outputDir = path.resolve(__dirname, '../assets/images');
const size = 1024;
const scale = 2;
const highSize = size * scale;
const drop = [
  [[512, 128], [454, 211], [244, 464], [244, 640]],
  [[244, 640], [244, 784], [364, 900], [512, 900]],
  [[512, 900], [660, 900], [780, 784], [780, 640]],
  [[780, 640], [780, 464], [570, 211], [512, 128]],
];

function sampleBezier([p0, p1, p2, p3], steps = 48) {
  const points = [];
  for (let step = 0; step < steps; step += 1) {
    const t = step / steps;
    const inverse = 1 - t;
    const x = inverse ** 3 * p0[0] + 3 * inverse ** 2 * t * p1[0] + 3 * inverse * t ** 2 * p2[0] + t ** 3 * p3[0];
    const y = inverse ** 3 * p0[1] + 3 * inverse ** 2 * t * p1[1] + 3 * inverse * t ** 2 * p2[1] + t ** 3 * p3[1];
    points.push([x * scale, y * scale]);
  }
  return points;
}

const polygon = drop.flatMap((curve) => sampleBezier(curve));

function hexColor(value) {
  const match = value.match(/^#([0-9a-f]{6})$/i);
  if (!match) throw new Error(`Invalid color: ${value}`);
  return [0, 2, 4].map((offset) => parseInt(match[1].slice(offset, offset + 2), 16));
}

function rasterize(background, foreground, artworkScale = 1) {
  const [r, g, b] = foreground.map((channel) => channel / 255);
  const pixels = Buffer.alloc(highSize * highSize * 4);
  if (background) {
    const color = hexColor(background);
    for (let offset = 0; offset < pixels.length; offset += 4) {
      pixels[offset] = color[0];
      pixels[offset + 1] = color[1];
      pixels[offset + 2] = color[2];
      pixels[offset + 3] = 255;
    }
  }

  for (let y = 0; y < highSize; y += 1) {
    const scanY = y + 0.5;
    const intersections = [];
    for (let index = 0; index < polygon.length; index += 1) {
      const rawFrom = polygon[index];
      const rawTo = polygon[(index + 1) % polygon.length];
      const from = [512 + (rawFrom[0] - 512) * artworkScale, 512 + (rawFrom[1] - 512) * artworkScale];
      const to = [512 + (rawTo[0] - 512) * artworkScale, 512 + (rawTo[1] - 512) * artworkScale];
      if ((from[1] <= scanY && to[1] > scanY) || (to[1] <= scanY && from[1] > scanY)) {
        intersections.push(from[0] + ((scanY - from[1]) * (to[0] - from[0])) / (to[1] - from[1]));
      }
    }
    intersections.sort((left, right) => left - right);
    for (let pair = 0; pair < intersections.length; pair += 2) {
      const start = Math.max(0, Math.ceil(intersections[pair] - 0.5));
      const end = Math.min(highSize, Math.ceil(intersections[pair + 1] - 0.5));
      for (let x = start; x < end; x += 1) {
        const offset = (y * highSize + x) * 4;
        pixels[offset] = Math.round(r * 255);
        pixels[offset + 1] = Math.round(g * 255);
        pixels[offset + 2] = Math.round(b * 255);
        pixels[offset + 3] = 255;
      }
    }
  }

  const output = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const source = [
        ((y * scale) * highSize + x * scale) * 4,
        ((y * scale) * highSize + x * scale + 1) * 4,
        (((y * scale + 1) * highSize) + x * scale) * 4,
        (((y * scale + 1) * highSize) + x * scale + 1) * 4,
      ];
      const target = (y * size + x) * 4;
      const alpha = source.reduce((sum, offset) => sum + pixels[offset + 3], 0) / 4;
      output[target + 3] = Math.round(alpha);
      for (let channel = 0; channel < 3; channel += 1) {
        const premultiplied = source.reduce((sum, offset) => sum + pixels[offset + channel] * pixels[offset + 3] / 255, 0) / 4;
        output[target + channel] = alpha ? Math.round((premultiplied * 255) / alpha) : 0;
      }
    }
  }
  return output;
}

const crcTable = Array.from({ length: 256 }, (_, value) => {
  let crc = value;
  for (let bit = 0; bit < 8; bit += 1) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  return crc >>> 0;
});

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const name = Buffer.from(type);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, checksum]);
}

function png(rgba) {
  const rows = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y += 1) {
    const row = y * (size * 4 + 1);
    rows[row] = 0;
    rgba.copy(rows, row + 1, y * size * 4, (y + 1) * size * 4);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function write(name, background, color, artworkScale = 1) {
  fs.writeFileSync(path.join(outputDir, name), png(rasterize(background, hexColor(color), artworkScale)));
}

fs.mkdirSync(outputDir, { recursive: true });
write('hydrates-icon.png', '#DFF3EE', '#16877C');
write('hydrates-adaptive-foreground.png', null, '#16877C', 0.72);
write('hydrates-adaptive-monochrome.png', null, '#FFFFFF', 0.72);
write('hydrates-splash.png', null, '#16877C');
