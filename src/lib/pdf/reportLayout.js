import { COLORS, LOGO_URL } from '@/lib/pdf/reportConfig';
import { drawText, fillRect, drawWrapped } from '@/lib/pdf/reportText';

export async function loadReportLogos() {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = () => reject(new Error('Unable to load the report logo. Please try exporting again.'));
    image.src = LOGO_URL;
  });
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 520;
  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0, 520, 520);
  const blue = canvas.toDataURL('image/png');
  context.globalCompositeOperation = 'source-in';
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, 520, 520);
  return { blue, white: canvas.toDataURL('image/png') };
}

export function createReportContext(pdf, cfg, logos) {
  const ctx = { pdf, cfg, logos, left: 24, top: 51, bottom: 566, width: 744, height: 612, frames: [], title: '' };
  ctx.newPage = (title, cover = false) => {
    if (ctx.frames.length) pdf.addPage('letter', 'landscape');
    ctx.frames.push({ title, cover });
    ctx.title = title;
    if (!cover) {
      fillRect(pdf, 0, 0, 792, 33, COLORS.navy);
      drawText(pdf, title.toUpperCase(), 36, 12, { size: 7.5, bold: true, color: COLORS.white });
      if (logos.white) pdf.addImage(logos.white, 'PNG', 706, 6, 21, 21, 'report-logo-white');
      drawText(pdf, `Page ${ctx.frames.length}`, 756, 13, { size: 7, color: '#cbd5e1', align: 'right' });
    }
    return ctx.top;
  };
  ctx.ensure = (y, height) => y + height <= ctx.bottom ? y : ctx.newPage(ctx.title);
  ctx.section = (title, y) => {
    y = ctx.ensure(y, 34);
    const height = drawWrapped(pdf, title.toUpperCase(), ctx.left, y, ctx.width, { size: 7.5, bold: true, color: COLORS.navy });
    pdf.setDrawColor(COLORS.line);
    pdf.setLineWidth(1);
    pdf.line(ctx.left, y + height + 4, ctx.left + ctx.width, y + height + 4);
    return y + height + 11;
  };
  ctx.finish = () => {
    ctx.frames.forEach((frame, index) => {
      if (frame.cover) return;
      pdf.setPage(index + 1);
      pdf.setDrawColor(COLORS.line);
      pdf.setLineWidth(0.6);
      pdf.line(24, 582, 768, 582);
      drawText(pdf, `Rebel Hotel Co. | ${cfg.label} Talent Report 2027`, 24, 594, { size: 6.5, color: COLORS.muted });
      fillRect(pdf, 361, 591, 70, 14, COLORS.navy, 7);
      drawText(pdf, 'CONFIDENTIAL', 396, 595, { size: 5.5, bold: true, color: COLORS.white, align: 'center' });
      drawText(pdf, String(index + 1), 738, 595, { size: 6.5, color: COLORS.muted, align: 'right' });
      if (logos.blue) pdf.addImage(logos.blue, 'PNG', 750, 588, 20, 20, 'report-logo-blue');
    });
  };
  return ctx;
}

export function createColumnFlow(ctx, gap = 20) {
  const width = (ctx.width - gap) / 2;
  const flow = { column: 0, y: ctx.top };
  flow.region = () => ({ x: ctx.left + flow.column * (width + gap), y: flow.y, width, bottom: ctx.bottom });
  flow.next = () => {
    flow.column += 1;
    if (flow.column === 2) { ctx.newPage(ctx.title); flow.column = 0; }
    flow.y = ctx.top;
    return flow.region();
  };
  flow.ensure = height => {
    if (flow.y + height > ctx.bottom) flow.next();
    return flow.region();
  };
  return flow;
}