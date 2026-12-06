import * as THREE from 'three';
import { BindingFinish, BookDocument, BookPageData } from '../types/book';

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Generates a linear bump/roughness texture for leather, linen bookcloth, or vellum.
 * Intentionally stays in NoColorSpace (linear) per Three.js PBR specification.
 */
export function createBindingBumpTexture(
  grainType: BindingFinish['grainType'],
  anisotropy: number,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  if (grainType === 'linen') {
    // Crisp crosshatch woven bookcloth pattern
    for (let y = 0; y < size; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, y, size, 1.5);
    }
    for (let x = 0; x < size; x += 3) {
      ctx.fillStyle = x % 6 === 0 ? 'rgba(255,255,255,0.11)' : 'rgba(0,0,0,0.11)';
      ctx.fillRect(x, 0, 1.5, size);
    }
  } else if (grainType === 'leather') {
    // Organic pebbled Morocco leather grain
    for (let i = 0; i < 6500; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 1.2 + Math.random() * 2.8;
      const bright = Math.random() > 0.45 ? 165 : 95;
      ctx.fillStyle = `rgba(${bright},${bright},${bright},0.28)`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Soft fine parchment / vellum fibers
    for (let i = 0; i < 3200; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const len = 3 + Math.random() * 8;
      const angle = Math.random() * Math.PI * 2;
      ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 4);
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates front cover, back cover, or spine CanvasTexture in SRGBColorSpace.
 */
export function createCoverTexture(
  book: BookDocument,
  finish: BindingFinish,
  side: 'front' | 'back' | 'spine',
  anisotropy: number,
  onAsyncImageReady?: () => void,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  if (side === 'spine') {
    canvas.width = 256;
    canvas.height = 1400;
  } else {
    canvas.width = 1024;
    canvas.height = 1400;
  }

  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;

  const drawBase = () => {
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = side === 'spine' ? finish.spineColor : finish.coverColor;
    ctx.fillRect(0, 0, w, h);

    // Subtle fabric/leather sheen gradient
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, 'rgba(255,255,255,0.06)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Fine surface grain speckles
    for (let i = 0; i < (side === 'spine' ? 1200 : 4500); i++) {
      const gx = Math.random() * w;
      const gy = Math.random() * h;
      ctx.fillStyle =
        Math.random() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(gx, gy, 2, 2);
    }

    if (side === 'spine') {
      // Gold-tooled spine lines & title rotated vertically
      ctx.strokeStyle = finish.foilColor;
      ctx.lineWidth = 3;
      const bandYs = [130, 320, 1080, 1270];
      bandYs.forEach((by) => {
        ctx.beginPath();
        ctx.moveTo(22, by);
        ctx.lineTo(w - 22, by);
        ctx.stroke();
      });

      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = finish.foilColor;
      ctx.font = '600 44px "Cormorant Garamond", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const spineTitle =
        book.title.length > 34 ? `${book.title.slice(0, 32)}…` : book.title;
      ctx.fillText(spineTitle, 0, 0);
      ctx.restore();

      ctx.fillStyle = finish.foilColor;
      ctx.font = '500 24px "Cormorant Garamond", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('MMXXVI', w / 2, h - 75);
      return;
    }

    // Outer blind/gold rule frame
    const pad = 68;
    ctx.strokeStyle = finish.foilColor;
    ctx.lineWidth = 3;
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

    ctx.lineWidth = 1.2;
    ctx.globalAlpha = 0.65;
    ctx.strokeRect(pad + 14, pad + 14, w - (pad + 14) * 2, h - (pad + 14) * 2);
    ctx.globalAlpha = 1;

    // Corner filigree squares
    const cornerSize = 18;
    [
      [pad, pad],
      [w - pad - cornerSize, pad],
      [pad, h - pad - cornerSize],
      [w - pad - cornerSize, h - pad - cornerSize],
    ].forEach(([cx, cy]) => {
      ctx.strokeRect(cx, cy, cornerSize, cornerSize);
    });

    if (side === 'front') {
      // Hinge crease shadow on left edge
      const crease = ctx.createLinearGradient(0, 0, 72, 0);
      crease.addColorStop(0, 'rgba(0,0,0,0.34)');
      crease.addColorStop(0.5, 'rgba(255,255,255,0.06)');
      crease.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = crease;
      ctx.fillRect(0, 0, 72, h);

      // Author at top
      ctx.fillStyle = finish.foilColor;
      ctx.textAlign = 'center';
      ctx.font = '600 32px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(book.author.toUpperCase(), w / 2, 185);

      // Decorative rule under author
      ctx.beginPath();
      ctx.moveTo(w / 2 - 90, 215);
      ctx.lineTo(w / 2 + 90, 215);
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Main Title
      ctx.font = '700 84px "Cormorant Garamond", Georgia, serif';
      const titleLines = wrapLines(ctx, book.title, w - 260);
      let y = 340;
      for (const line of titleLines.slice(0, 4)) {
        ctx.fillText(line, w / 2, y);
        y += 96;
      }

      // Subtitle
      ctx.globalAlpha = 0.88;
      ctx.font = 'italic 400 34px "Cormorant Garamond", Georgia, serif';
      const subLines = wrapLines(ctx, book.subtitle, w - 290);
      y += 26;
      for (const line of subLines.slice(0, 3)) {
        ctx.fillText(line, w / 2, y);
        y += 46;
      }
      ctx.globalAlpha = 1;

      // Central emblem or custom cover artwork
      if (!book.coverImageUrl) {
        drawCoverEmblem(ctx, w / 2, 920, finish.foilColor);
      }

      // Bottom edition mark
      ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
      ctx.globalAlpha = 0.8;
      ctx.fillText(book.edition, w / 2, h - 135);
      ctx.globalAlpha = 1;
    } else {
      // Back cover blurb & colophon
      ctx.fillStyle = finish.foilColor;
      ctx.textAlign = 'center';
      ctx.font = '600 30px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('ÜBER DIESE AUSGABE', w / 2, 230);

      ctx.globalAlpha = 0.85;
      ctx.font = '400 34px "Cormorant Garamond", Georgia, serif';
      const blurbLines = wrapLines(ctx, book.blurb || book.subtitle, w - 300);
      let y = 330;
      for (const line of blurbLines.slice(0, 9)) {
        ctx.fillText(line, w / 2, y);
        y += 50;
      }

      ctx.globalAlpha = 0.7;
      ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('BUCHATELIER 3D · WEIMAR EDITION', w / 2, h - 140);
      ctx.globalAlpha = 1;
    }
  };

  drawBase();

  if (side === 'front' && book.coverImageUrl) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      drawBase();
      const boxW = 460;
      const boxH = 380;
      const bx = (canvas.width - boxW) / 2;
      const by = 695;

      ctx.save();
      ctx.strokeStyle = finish.foilColor;
      ctx.lineWidth = 3;
      ctx.strokeRect(bx - 8, by - 8, boxW + 16, boxH + 16);

      ctx.beginPath();
      ctx.rect(bx, by, boxW, boxH);
      ctx.clip();

      const scale = Math.max(boxW / img.width, boxH / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, bx + (boxW - dw) / 2, by + (boxH - dh) / 2, dw, dh);
      ctx.restore();

      texture.needsUpdate = true;
      onAsyncImageReady?.();
    };
    img.src = book.coverImageUrl;
  }

  texture.needsUpdate = true;
  return texture;
}

function drawCoverEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  color: string,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.arc(cx, cy, 110, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 94, 0, Math.PI * 2);
  ctx.lineWidth = 1;
  ctx.stroke();

  // 8-point typographic compass star
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const outer = i % 2 === 0 ? 82 : 52;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
    ctx.lineWidth = i % 2 === 0 ? 2 : 1;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function createEndpaperTexture(
  finish: BindingFinish,
  anisotropy: number,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = finish.endpaperColor;
  ctx.fillRect(0, 0, size, size);

  // Subtle geometric diamond trellis pattern (classic French endpaper)
  ctx.strokeStyle = finish.endpaperAccent;
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = 1.5;

  const step = 48;
  for (let y = -step; y < size + step; y += step) {
    for (let x = -step; x < size + step; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, y + step / 2);
      ctx.lineTo(x + step / 2, y);
      ctx.lineTo(x + step, y + step / 2);
      ctx.lineTo(x + step / 2, y + step);
      ctx.closePath();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x + step / 2, y + step / 2, 3, 0, Math.PI * 2);
      ctx.fillStyle = finish.endpaperAccent;
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createPageEdgeTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e8dfc9';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < canvas.height; y += 2) {
    const shade = 212 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${shade}, ${shade - 9}, ${shade - 26})`;
    ctx.fillRect(0, y, canvas.width, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function drawPageIllustration(
  ctx: CanvasRenderingContext2D,
  kind: BookPageData['illustration'],
  cx: number,
  cy: number,
) {
  if (!kind || kind === 'none') return;
  ctx.save();
  ctx.strokeStyle = '#2f2b26';
  ctx.fillStyle = '#2f2b26';
  ctx.globalAlpha = 0.82;

  if (kind === 'compass') {
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, 74, 0, Math.PI * 2);
    ctx.stroke();
    for (let a = 0; a < 12; a++) {
      const ang = (a * Math.PI) / 6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 74, cy + Math.sin(ang) * 74);
      ctx.lineTo(cx + Math.cos(ang) * 92, cy + Math.sin(ang) * 92);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx, cy - 66);
    ctx.lineTo(cx + 14, cy);
    ctx.lineTo(cx, cy + 66);
    ctx.lineTo(cx - 14, cy);
    ctx.closePath();
    ctx.stroke();
  } else if (kind === 'architecture') {
    ctx.lineWidth = 1.8;
    ctx.strokeRect(cx - 130, cy - 70, 260, 140);
    // Golden ratio subdivision arcs & columns
    ctx.beginPath();
    ctx.moveTo(cx - 130 + 160, cy - 70);
    ctx.lineTo(cx - 130 + 160, cy + 70);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - 130, cy + 70, 160, -Math.PI / 2, 0);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const x = cx - 104 + i * 36;
      ctx.strokeRect(x, cy - 35, 12, 105);
    }
  } else if (kind === 'botanical') {
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 88);
    ctx.quadraticCurveTo(cx - 12, cy, cx + 8, cy - 84);
    ctx.stroke();
    for (let i = -2; i <= 2; i++) {
      const ly = cy + i * 26;
      const dir = i % 2 === 0 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(cx, ly);
      ctx.quadraticCurveTo(cx + dir * 56, ly - 24, cx + dir * 74, ly - 4);
      ctx.quadraticCurveTo(cx + dir * 42, ly + 14, cx, ly);
      ctx.stroke();
    }
  } else if (kind === 'orbit') {
    ctx.lineWidth = 1.6;
    [36, 68, 102].forEach((r, idx) => {
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 1.4, r * 0.72, -0.25 + idx * 0.15, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 88, cy - 38, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function createPageTexture(
  page: BookPageData,
  pageNumber: number,
  totalPages: number,
  isVerso: boolean,
  anisotropy: number,
  onAsyncImageReady?: () => void,
): THREE.CanvasTexture {
  const w = 1024;
  const h = 1360;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;

  const renderPage = (customImg?: HTMLImageElement) => {
    // Warm uncoated book paper base
    ctx.fillStyle = '#f3ecdc';
    ctx.fillRect(0, 0, w, h);

    if (page.fullPageImageUrl && customImg) {
      const padX = 28;
      const padY = 28;
      const availW = w - padX * 2;
      const availH = h - padY * 2;
      const sc = Math.min(availW / customImg.width, availH / customImg.height);
      const dw = customImg.width * sc;
      const dh = customImg.height * sc;
      const dx = (w - dw) / 2;
      const dy = (h - dh) / 2;
      ctx.drawImage(customImg, dx, dy, dw, dh);
    }

    // Subtle paper fiber noise
    for (let i = 0; i < (page.fullPageImageUrl ? 1800 : 4000); i++) {
      const px = Math.random() * w;
      const py = Math.random() * h;
      ctx.fillStyle =
        Math.random() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(120,100,72,0.03)';
      ctx.fillRect(px, py, 2, 2);
    }

    // Gutter shadow along spine edge (left side for recto, right side for verso)
    const gutter = isVerso
      ? ctx.createLinearGradient(w - 110, 0, w, 0)
      : ctx.createLinearGradient(0, 0, 110, 0);
    if (isVerso) {
      gutter.addColorStop(0, 'rgba(60, 46, 30, 0)');
      gutter.addColorStop(0.7, 'rgba(60, 46, 30, 0.09)');
      gutter.addColorStop(1, 'rgba(40, 30, 18, 0.28)');
    } else {
      gutter.addColorStop(0, 'rgba(40, 30, 18, 0.28)');
      gutter.addColorStop(0.3, 'rgba(60, 46, 30, 0.09)');
      gutter.addColorStop(1, 'rgba(60, 46, 30, 0)');
    }
    ctx.fillStyle = gutter;
    ctx.fillRect(0, 0, w, h);

    if (page.fullPageImageUrl) {
      // Subtle page number only if PDF image failed or hasn't loaded yet
      if (!customImg) {
        ctx.fillStyle = '#736858';
        ctx.font = '500 22px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`Seite ${pageNumber}`, w / 2, h / 2);
      }
      return;
    }

    // Margins following classic book proportions (wider outer margin)
    const marginInner = 118;
    const marginOuter = 132;
    const leftX = isVerso ? marginOuter : marginInner;
    const rightX = isVerso ? w - marginInner : w - marginOuter;
    const textWidth = rightX - leftX;

    // Running header
    ctx.fillStyle = '#736858';
    ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    if (page.runningHeader) {
      ctx.fillText(page.runningHeader, (leftX + rightX) / 2, 92);
    }

    // Thin hairline under running header
    ctx.strokeStyle = 'rgba(70, 58, 44, 0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(leftX, 114);
    ctx.lineTo(rightX, 114);
    ctx.stroke();

    let cursorY = 185;

    // Chapter heading
    if (page.chapterTitle) {
      ctx.fillStyle = '#1f1b17';
      ctx.textAlign = 'left';
      ctx.font = '600 54px "Cormorant Garamond", Georgia, serif';
      const titleLines = wrapLines(ctx, page.chapterTitle, textWidth);
      for (const line of titleLines) {
        ctx.fillText(line, leftX, cursorY);
        cursorY += 62;
      }
      cursorY += 24;
    }

    // Body prose with optional editorial drop cap
    const bodyText = page.body.trim();
    if (bodyText) {
      ctx.fillStyle = '#25211c';
      ctx.textAlign = 'left';
      const fontSize = 33;
      const lineHeight = 50;
      ctx.font = `400 ${fontSize}px "Cormorant Garamond", Georgia, serif`;

      if (page.dropCap && bodyText.length > 1) {
        const firstChar = bodyText.charAt(0).toUpperCase();
        const rest = bodyText.slice(1);

        // Draw ornate drop cap
        ctx.save();
        ctx.fillStyle = '#7e2a2f';
        ctx.font = '700 108px "Cormorant Garamond", Georgia, serif';
        ctx.fillText(firstChar, leftX, cursorY + 64);
        const capWidth = ctx.measureText(firstChar).width + 18;
        ctx.restore();

        // Wrap first 2 lines next to drop cap
        ctx.font = `400 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
        const words = rest.split(/\s+/);
        const topLines: string[] = [];
        let remainingIdx = 0;

        for (let lineIdx = 0; lineIdx < 2; lineIdx++) {
          let line = '';
          while (remainingIdx < words.length) {
            const candidate = line ? `${line} ${words[remainingIdx]}` : words[remainingIdx];
            if (ctx.measureText(candidate).width > textWidth - capWidth && line) {
              break;
            }
            line = candidate;
            remainingIdx++;
          }
          if (line) topLines.push(line);
        }

        topLines.forEach((line, i) => {
          ctx.fillText(line, leftX + capWidth, cursorY + i * lineHeight);
        });
        cursorY += Math.max(topLines.length, 2) * lineHeight;

        const restText = words.slice(remainingIdx).join(' ');
        if (restText) {
          const restLines = wrapLines(ctx, restText, textWidth);
          for (const line of restLines) {
            if (cursorY > h - 220) break;
            ctx.fillText(line, leftX, cursorY);
            cursorY += lineHeight;
          }
        }
      } else {
        const paragraphs = bodyText.split('\n\n');
        for (const para of paragraphs) {
          const lines = wrapLines(ctx, para, textWidth);
          for (const line of lines) {
            if (cursorY > h - 220) break;
            ctx.fillText(line, leftX, cursorY);
            cursorY += lineHeight;
          }
          cursorY += 18;
        }
      }
    }

    // Optional pull quote
    if (page.quote && cursorY < h - 240) {
      cursorY += 26;
      ctx.save();
      ctx.strokeStyle = 'rgba(126, 42, 47, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(leftX + 40, cursorY - 22);
      ctx.lineTo(rightX - 40, cursorY - 22);
      ctx.stroke();

      ctx.fillStyle = '#53483b';
      ctx.font = 'italic 500 35px "Cormorant Garamond", Georgia, serif';
      ctx.textAlign = 'center';
      const qLines = wrapLines(ctx, page.quote, textWidth - 70);
      cursorY += 26;
      for (const line of qLines) {
        ctx.fillText(line, (leftX + rightX) / 2, cursorY);
        cursorY += 46;
      }
      ctx.restore();
    }

    // Custom uploaded page image or procedural editorial engraving
    if (customImg) {
      const availH = Math.max(180, h - 165 - cursorY);
      const boxW = Math.min(textWidth, 540);
      const boxH = Math.min(availH, 360);
      const ix = (leftX + rightX - boxW) / 2;
      const iy = cursorY + 24;

      ctx.save();
      ctx.strokeStyle = 'rgba(60, 48, 34, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(ix - 4, iy - 4, boxW + 8, boxH + 8);
      ctx.beginPath();
      ctx.rect(ix, iy, boxW, boxH);
      ctx.clip();
      const sc = Math.max(boxW / customImg.width, boxH / customImg.height);
      const dw = customImg.width * sc;
      const dh = customImg.height * sc;
      ctx.drawImage(customImg, ix + (boxW - dw) / 2, iy + (boxH - dh) / 2, dw, dh);
      ctx.restore();
    } else if (page.illustration && page.illustration !== 'none' && cursorY < h - 300) {
      const centerIllY = Math.min(h - 270, cursorY + 145);
      drawPageIllustration(ctx, page.illustration, (leftX + rightX) / 2, centerIllY);
    }

    // Folio page number at bottom
    ctx.fillStyle = '#736858';
    ctx.font = '500 22px "JetBrains Mono", monospace';
    ctx.textAlign = isVerso ? 'left' : 'right';
    ctx.fillText(
      `${pageNumber} / ${totalPages}`,
      isVerso ? leftX : rightX,
      h - 72,
    );
  };

  renderPage();

  const imgSrc = page.fullPageImageUrl || page.customImageUrl;
  if (imgSrc) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      renderPage(img);
      texture.needsUpdate = true;
      onAsyncImageReady?.();
    };
    img.src = imgSrc;
  }

  texture.needsUpdate = true;
  return texture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48,
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createStudioDeskTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b1d22';
  ctx.fillRect(0, 0, size, size);

  // Subtle dark walnut / slate architectural grain
  for (let i = 0; i < 2400; i++) {
    const y = Math.random() * size;
    const x = Math.random() * size;
    const len = 30 + Math.random() * 90;
    ctx.strokeStyle =
      Math.random() > 0.5 ? 'rgba(255,255,255,0.015)' : 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (Math.random() - 0.5) * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}
