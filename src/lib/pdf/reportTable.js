import { COLORS } from '@/lib/pdf/reportConfig';
import { drawText, fillRect, textLines } from '@/lib/pdf/reportText';

// Paginate measured rows instead of shrinking an entire screenshot into a fixed box.
// Every region ends ABOVE the reserved footer; headings repeat on continuation pages.
export function drawTable(ctx, { columns, rows, y = ctx.top, x = ctx.left, width = ctx.width, size = 7, minHeight = 18, nextRegion }) {
  const pdf = ctx.pdf;
  let region = { x, y, width, bottom: ctx.bottom };
  let position = y;
  let group = null;
  let headBottom = y;
  const weight = columns.reduce((sum, col) => sum + (col.weight || 1), 0);
  const padding = 4;
  const prepare = row => {
    const font = { size: row.size || size, bold: !!row.bold, color: row.color || COLORS.ink };
    let index = 0;
    const cells = row.cells.map(value => {
      const cell = value !== null && typeof value === 'object' ? value : { text: value };
      const span = cell.span || 1;
      const cellWidth = columns.slice(index, index + span).reduce((sum, col) => sum + (col.weight || 1) / weight * region.width, 0);
      const options = { ...font, ...cell, align: cell.align || columns[index]?.align || 'left' };
      index += span;
      return { width: cellWidth, options, lines: textLines(pdf, cell.text, cellWidth - padding * 2, options) };
    });
    const lineHeight = font.size * 1.25;
    const lines = Math.max(1, ...cells.map(cell => cell.lines.length));
    return { row, cells, lines, lineHeight, height: Math.max(row.minHeight || minHeight, lines * lineHeight + padding * 2) };
  };
  const paint = (prepared, start = 0, count = prepared.lines, height = prepared.height) => {
    fillRect(pdf, region.x, position, region.width, height, prepared.row.fill || COLORS.white);
    let cellX = region.x;
    prepared.cells.forEach(cell => {
      const align = cell.options.align;
      const textX = align === 'right' ? cellX + cell.width - padding : align === 'center' ? cellX + cell.width / 2 : cellX + padding;
      const lines = cell.lines.slice(start, start + count);
      if (lines.length) drawText(pdf, lines, textX, position + padding, cell.options);
      cellX += cell.width;
    });
    pdf.setDrawColor(COLORS.line);
    pdf.setLineWidth(0.3);
    pdf.line(region.x, position + height, region.x + region.width, position + height);
    position += height;
  };
  const header = () => {
    paint(prepare({ cells: columns.map(col => ({ text: col.label, align: col.align })), fill: COLORS.navy, color: COLORS.white, bold: true, size: Math.max(size, 6) }));
    headBottom = position;
  };
  const advance = repeatGroup => {
    region = nextRegion ? nextRegion() : { x, y: ctx.newPage(ctx.title), width, bottom: ctx.bottom };
    position = region.y;
    header();
    if (repeatGroup && group) paint(prepare(group));
  };
  const headerHeight = prepare({ cells: columns.map(col => col.label), bold: true }).height;
  if (position + headerHeight + minHeight > region.bottom) advance(false);
  else header();

  rows.forEach(row => {
    let prepared = prepare(row);
    const groupHeight = row.group ? 0 : group ? prepare(group).height : 0;
    const freshCapacity = region.bottom - headBottom - groupHeight;
    const keepWithNext = row.group ? minHeight : 0;
    if (position + prepared.height + keepWithNext > region.bottom && prepared.height <= freshCapacity && position > headBottom) {
      advance(!row.group);
      prepared = prepare(row);
    }
    if (row.group) group = row;
    let start = 0;
    while (start < prepared.lines) {
      const capacity = Math.floor((region.bottom - position - padding * 2) / prepared.lineHeight);
      if (capacity < 1) { advance(!row.group); prepared = prepare(row); continue; }
      const count = Math.min(capacity, prepared.lines - start);
      const height = Math.max(row.minHeight || minHeight, count * prepared.lineHeight + padding * 2);
      if (position + height > region.bottom) { advance(!row.group); prepared = prepare(row); continue; }
      paint(prepared, start, count, height);
      start += count;
      if (start < prepared.lines) { advance(!row.group); prepared = prepare(row); }
    }
  });
  return { ...region, y: position };
}