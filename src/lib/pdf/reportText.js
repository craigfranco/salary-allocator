// All coordinates are PDF points, not screen pixels. Text is measured before placement.
export function cleanText(value) {
  return String(value ?? '').replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...').replace(/\u00a0/g, ' ');
}

export function setText(pdf, options = {}) {
  pdf.setFont(options.font || 'helvetica', options.bold ? 'bold' : 'normal');
  pdf.setFontSize(options.size || 8);
  pdf.setTextColor(options.color || '#1d1f1c');
}

export function textLines(pdf, value, width, options = {}) {
  setText(pdf, options);
  return pdf.splitTextToSize(cleanText(value), Math.max(1, width));
}

export function drawText(pdf, value, x, y, options = {}) {
  setText(pdf, options);
  const lines = Array.isArray(value) ? value.map(cleanText) : cleanText(value);
  pdf.text(lines, x, y, { baseline: 'top', align: options.align || 'left', lineHeightFactor: 1.25 });
}

export function drawWrapped(pdf, value, x, y, width, options = {}) {
  const lines = textLines(pdf, value, width, options);
  drawText(pdf, lines, x, y, options);
  return lines.length * (options.size || 8) * 1.25;
}

export function fillRect(pdf, x, y, width, height, color, radius = 0) {
  pdf.setFillColor(color);
  if (radius) pdf.roundedRect(x, y, width, height, radius, radius, 'F');
  else pdf.rect(x, y, width, height, 'F');
}