/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BoundingBox, WatermarkStyle, Channel } from '../types';

/**
 * Erases the contents of a bounding box on a canvas context by blending the 
 * adjacent pixel data (creating an inpainting content-aware gradient effect)
 */
export function inpaintRegion(
  ctx: CanvasRenderingContext2D,
  box: BoundingBox,
  blurRadius: number = 24
) {
  const { x, y, width, height } = box;
  if (width <= 0 || height <= 0) return;

  // Ensure coordinates are integers
  const bx = Math.max(0, Math.floor(x));
  const by = Math.max(0, Math.floor(y));
  const bw = Math.min(ctx.canvas.width - bx, Math.ceil(width));
  const bh = Math.min(ctx.canvas.height - by, Math.ceil(height));

  if (bw <= 0 || bh <= 0) return;

  try {
    // 1. Get surrounding pixel samples to synthesize neighborhood color
    // We sample small strips from top, bottom, left, and right borders of the box
    const sampleSize = 10;
    const colors: { r: number; g: number; b: number; a: number }[] = [];

    // Top sample strip
    if (by > sampleSize) {
      const imgData = ctx.getImageData(bx, by - sampleSize, bw, sampleSize);
      averageImageData(imgData, colors);
    }
    // Bottom sample strip
    if (by + bh + sampleSize < ctx.canvas.height) {
      const imgData = ctx.getImageData(bx, by + bh, bw, sampleSize);
      averageImageData(imgData, colors);
    }
    // Left sample strip
    if (bx > sampleSize) {
      const imgData = ctx.getImageData(bx - sampleSize, by, sampleSize, bh);
      averageImageData(imgData, colors);
    }
    // Right sample strip
    if (bx + bw + sampleSize < ctx.canvas.width) {
      const imgData = ctx.getImageData(bx + bw, by, sampleSize, bh);
      averageImageData(imgData, colors);
    }

    // Default fallback color if strip sampling isn't enough
    let avgColor = { r: 128, g: 128, b: 128, a: 255 };
    if (colors.length > 0) {
      const sum = colors.reduce(
        (acc, c) => ({ r: acc.r + c.r, g: acc.g + c.g, b: acc.b + c.b, a: acc.a + c.a }),
        { r: 0, g: 0, b: 0, a: 0 }
      );
      avgColor = {
        r: Math.round(sum.r / colors.length),
        g: Math.round(sum.g / colors.length),
        b: Math.round(sum.b / colors.length),
        a: Math.round(sum.a / colors.length),
      };
    }

    // Save state
    ctx.save();

    // 2. Perform smooth radial and linear gradient bleed-ins to inpaint the watermark region
    // Draw solid color base of synthesized background
    ctx.fillStyle = `rgba(${avgColor.r}, ${avgColor.g}, ${avgColor.b}, ${avgColor.a / 255})`;
    ctx.fillRect(bx, by, bw, bh);

    // Render gradients to smooth-bleed surrounding content
    // Horizontal bleed from left border
    if (bx > 5) {
      const leftGrad = ctx.createLinearGradient(bx, by, bx + bw / 2, by);
      const leftColor = getPixelColor(ctx, bx - 2, by + bh / 2);
      leftGrad.addColorStop(0, leftColor);
      leftGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = leftGrad;
      ctx.fillRect(bx, by, bw / 2, bh);
    }

    // Horizontal bleed from right border
    if (bx + bw < ctx.canvas.width - 5) {
      const rightGrad = ctx.createLinearGradient(bx + bw, by, bx + bw / 2, by);
      const rightColor = getPixelColor(ctx, bx + bw + 2, by + bh / 2);
      rightGrad.addColorStop(0, rightColor);
      rightGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = rightGrad;
      ctx.fillRect(bx + bw / 2, by, bw / 2, bh);
    }

    // Vertical bleed from top
    if (by > 5) {
      const topGrad = ctx.createLinearGradient(bx, by, bx, by + bh / 2);
      const topColor = getPixelColor(ctx, bx + bw / 2, by - 2);
      topGrad.addColorStop(0, topColor);
      topGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = topGrad;
      ctx.fillRect(bx, by, bw, bh / 2);
    }

    // Vertical bleed from bottom
    if (by + bh < ctx.canvas.height - 5) {
      const bottomGrad = ctx.createLinearGradient(bx, by + bh, bx, by + bh / 2);
      const bottomColor = getPixelColor(ctx, bx + bw / 2, by + bh + 2);
      bottomGrad.addColorStop(0, bottomColor);
      bottomGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = bottomGrad;
      ctx.fillRect(bx, by + bh / 2, bw, bh / 2);
    }

    // 3. Apply high-radius blur filter on this bounding box to bleed textures
    // To do this naturally on Canvas without slowing down:
    ctx.filter = `blur(${Math.min(blurRadius, 16)}px)`;
    // Re-draw the blended section with filter to dissolve hard watermark shapes
    ctx.drawImage(ctx.canvas, bx, by, bw, bh, bx, by, bw, bh);
    ctx.filter = 'none';

    ctx.restore();
  } catch (error) {
    console.warn('Inpainting slice out of bounds or failing:', error);
  }
}

/**
 * Gets CSS rgba string from canvas coordinates
 */
function getPixelColor(ctx: CanvasRenderingContext2D, x: number, y: number): string {
  try {
    const px = Math.max(0, Math.min(ctx.canvas.width - 1, Math.floor(x)));
    const py = Math.max(0, Math.min(ctx.canvas.height - 1, Math.floor(y)));
    const data = ctx.getImageData(px, py, 1, 1).data;
    return `rgba(${data[0]}, ${data[1]}, ${data[2]}, ${data[3] / 255})`;
  } catch {
    return 'rgba(128, 128, 128, 0.5)';
  }
}

/**
 * Accumulates pixel color arrays for averaging
 */
function averageImageData(imgData: ImageData, colors: { r: number; g: number; b: number; a: number }[]) {
  const d = imgData.data;
  let r = 0, g = 0, b = 0, a = 0;
  const len = d.length;
  // Step sample to keep performance high
  let count = 0;
  for (let i = 0; i < len; i += 16) {
    r += d[i];
    g += d[i + 1];
    b += d[i + 2];
    a += d[i + 3];
    count++;
  }
  if (count > 0) {
    colors.push({ r: r / count, g: g / count, b: b / count, a: a / count });
  }
}

/**
 * Draws the elegant "Al-Muzaini" badge overlay on a canvas
 */
export function drawAlMuzainiBranding(
  ctx: CanvasRenderingContext2D,
  box: BoundingBox,
  style: WatermarkStyle,
  channel?: Channel
) {
  const { x, y, width, height } = box;
  const centerX = x + width / 2;
  const centerY = y + height / 2;

  ctx.save();

  // Apply general opacity and rotation relative to the center of the watermark box
  ctx.translate(centerX, centerY);
  ctx.rotate((style.rotation * Math.PI) / 180);

  // Determine label text which is the customText or translated
  const mainText = style.customText || 'Al-Muzaini';
  const subText = style.includeChannelLink && channel ? channel.url.replace(/^https?:\/\/(www\.)?/, '') : '';

  // Apply colors
  let textColor = style.textColor;
  let metalGradient: CanvasGradient | null = null;
  
  // Custom luxury presets
  if (style.textColor === 'gold') {
    metalGradient = ctx.createLinearGradient(-50, -10, 50, 10);
    metalGradient.addColorStop(0, '#D4AF37'); // Metallic Gold
    metalGradient.addColorStop(0.3, '#FFFDD0'); // Cream High-gleam
    metalGradient.addColorStop(0.7, '#C5A028'); // Deep gold
    metalGradient.addColorStop(1, '#E6CA65');
    textColor = 'gold'; // replaced by gradient below
  } else if (style.textColor === 'silver') {
    metalGradient = ctx.createLinearGradient(-50, -10, 50, 10);
    metalGradient.addColorStop(0, '#A6A6A6');
    metalGradient.addColorStop(0.5, '#FFFFFF');
    metalGradient.addColorStop(1, '#7F7F7F');
    textColor = 'silver';
  }

  const activeColor = metalGradient || textColor;

  // Let's draw according to chosen badge style
  switch (style.badgeStyle) {
    case 'arabic-calligraphy': {
      // Deep cultural / luxury aesthetic: Arabic Calligraphy "المزيني" with English Sub-branding
      // Background: Delicate circular or rounded glass backplate
      const radius = Math.max(Math.max(width, height) / 2 * style.fontSize, 36);
      
      // Optional subtle glowing outline
      ctx.shadowColor = 'rgba(212, 175, 55, 0.4)';
      ctx.shadowBlur = 8;
      
      // Glass plate
      ctx.fillStyle = 'rgba(15, 15, 17, 0.72)';
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.6)';
      ctx.lineWidth = 1.5;
      
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Clear shadows for text
      ctx.shadowBlur = 0;

      // Draw elegant Calligraphic Arabic Text "المزيّني"
      ctx.fillStyle = activeColor;
      ctx.textAlign = 'center';
      
      // Traditional Arabic / Calligraphy Font Choice
      ctx.font = `600 ${Math.floor(radius * 0.7)}px "Scheherazade New", Amiri, "Traditional Arabic", serif`;
      ctx.fillText('المزيني', 0, -radius * 0.1);

      // Sub-label Al-Muzaini
      ctx.font = `500 ${Math.floor(radius * 0.25)}px "Inter", "Cinzel", "Times New Roman", serif`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.fillText('Al-Muzaini', 0, radius * 0.35);

      // Channel website
      if (subText) {
        ctx.font = `400 ${Math.floor(radius * 0.16)}px "JetBrains Mono", sans-serif`;
        ctx.fillStyle = 'rgba(212, 175, 55, 0.85)';
        ctx.fillText(subText, 0, radius * 0.65);
      }
      break;
    }

    case 'solid-glass': {
      // Frosted Glass pill badge with soft metallic outlines
      const boxW = Math.max(width * style.fontSize, 160);
      const boxH = Math.max(height * style.fontSize, 50);

      // Glass plate
      ctx.fillStyle = 'rgba(24, 24, 27, 0.8)';
      ctx.strokeStyle = activeColor === 'gold' ? '#D4AF37' : activeColor === 'silver' ? '#CCCCCC' : activeColor;
      ctx.lineWidth = 1.5;

      roundRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 10);
      ctx.fill();
      ctx.stroke();

      // Draw Main brand
      ctx.textAlign = 'center';
      ctx.fillStyle = activeColor;
      ctx.font = `bold ${Math.floor(boxH * 0.38)}px "Inter", sans-serif`;
      ctx.fillText(mainText, 0, subText ? -boxH * 0.08 : boxH * 0.12);

      // Link / subtext
      if (subText) {
        ctx.font = `500 ${Math.floor(boxH * 0.22)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.fillText(subText, 0, boxH * 0.28);
      }
      break;
    }

    case 'accent-badge': {
      // Luxury Gold-shielded badge or accent frame
      const boxW = Math.max(width * style.fontSize, 150);
      const boxH = Math.max(height * style.fontSize, 46);

      // Fill rich charcoal solid color
      ctx.fillStyle = '#09090b';
      ctx.strokeStyle = activeColor;
      ctx.lineWidth = 2;

      // Draw elegant notched box
      ctx.beginPath();
      const padding = 2;
      const x1 = -boxW / 2 + padding;
      const y1 = -boxH / 2 + padding;
      const w1 = boxW - padding * 2;
      const h1 = boxH - padding * 2;
      const notch = 10;

      ctx.moveTo(x1 + notch, y1);
      ctx.lineTo(x1 + w1 - notch, y1);
      ctx.lineTo(x1 + w1, y1 + notch);
      ctx.lineTo(x1 + w1, y1 + h1 - notch);
      ctx.lineTo(x1 + w1 - notch, y1 + h1);
      ctx.lineTo(x1 + notch, y1 + h1);
      ctx.lineTo(x1, y1 + h1 - notch);
      ctx.lineTo(x1, y1 + notch);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Main branding TEXT
      ctx.textAlign = 'center';
      ctx.fillStyle = activeColor;
      ctx.font = `600 ${Math.floor(boxH * 0.36)}px "Cinzel", "Playfair Display", "Times New Roman", serif`;
      ctx.fillText(mainText, 0, subText ? -boxH * 0.06 : boxH * 0.14);

      if (subText) {
        ctx.font = `500 ${Math.floor(boxH * 0.20)}px "Inter", sans-serif`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.fillText(subText, 0, boxH * 0.28);
      }
      break;
    }

    case 'serif': {
      // High-End luxury editorial text style, NO background panel (clean overlay)
      ctx.textAlign = 'center';
      ctx.fillStyle = activeColor;
      ctx.font = `italic 600 ${Math.floor(22 * style.fontSize)}px "Playfair Display", "Georgia", serif`;
      
      // Shadow for readability on complex backgrounds
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetX = 1;
      ctx.shadowOffsetY = 1;

      ctx.fillText(mainText, 0, subText ? -5 : 5);

      if (subText) {
        ctx.shadowBlur = 2;
        ctx.font = `500 ${Math.floor(11 * style.fontSize)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.fillText(subText, 0, 14);
      }
      break;
    }

    case 'minimal':
    default: {
      // Minimalist modern watermarking style
      ctx.textAlign = 'center';
      ctx.fillStyle = activeColor;
      ctx.font = `600 ${Math.floor(18 * style.fontSize)}px "Inter", sans-serif`;
      
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 3;

      ctx.fillText(mainText, 0, subText ? -4 : 4);

      if (subText) {
        ctx.font = `500 ${Math.floor(11 * style.fontSize)}px "Inter", sans-serif`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.fillText(subText, 0, 12);
      }
      break;
    }
  }

  ctx.restore();
}

/**
 * Helper to draw rounded rectangle borders
 */
function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}
