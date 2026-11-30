import { orderHotelsByRevenue } from '@/lib/helpers';
import { COLORS, PROPERTY_HOTELS, HOTEL_NAMES, DEPT_COLORS, activeEmployees, allocated, currency, percent } from '@/lib/pdf/reportConfig';
import { drawText, fillRect, textLines } from '@/lib/pdf/reportText';
import { createColumnFlow } from '@/lib/pdf/reportLayout';
import { drawTable } from '@/lib/pdf/reportTable';

function hotelHeading(ctx, hotel, staff, region, continued = false) {
  const { pdf, cfg } = ctx;
  const { x, y, width } = region;
  const amount = allocated(staff, hotel.short_code);
  const budget = hotel[cfg.budgetField] || 0;
  const remaining = budget - amount;
  const used = budget ? amount / budget * 100 : null;
  const statusColor = used === null ? COLORS.muted : used > 100 ? COLORS.red : used > 80 ? COLORS.amber : COLORS.green;
  const stats = [
    ['Total Rev Budget', hotel.total_revenue_budget ? currency(hotel.total_revenue_budget) : '-', COLORS.ink],
    [cfg.budgetLabel, budget ? currency(budget) : '-', COLORS.ink],
    ['Salary Allocated', currency(amount), COLORS.ink],
    ['Remaining Budget', budget ? currency(remaining) : '-', budget ? remaining < 0 ? COLORS.red : COLORS.green : COLORS.muted],
  ];
  const statWidth = (width - 30) / 4;
  const labels = stats.map(([label]) => textLines(pdf, label.toUpperCase(), statWidth - 6, { size: 5.5 }));
  const labelHeight = Math.max(...labels.map(lines => lines.length)) * 6.875;
  const valueY = y + 26 + labelHeight + 3;
  const barLabelY = valueY + 16;
  const barY = barLabelY + 10;
  const end = barY + 13;
  fillRect(pdf, x, y, width, end - y, COLORS.light, 4);
  drawText(pdf, `${HOTEL_NAMES[hotel.short_code] || hotel.name}${continued ? ' (continued)' : ''}`, x + 9, y + 6, { font: 'times', size: 14, bold: true, color: COLORS.navy });
  stats.forEach(([, value, color], index) => {
    const left = x + 9 + index * (statWidth + 4);
    drawText(pdf, labels[index], left, y + 26, { size: 5.5, color: COLORS.muted });
    drawText(pdf, value, left, valueY, { size: 7, bold: true, color });
  });
  drawText(pdf, 'Budget Used', x + 9, barLabelY, { size: 6, color: COLORS.muted });
  drawText(pdf, used === null ? '-' : `${used.toFixed(1)}%`, x + width - 9, barLabelY, { size: 6, color: statusColor, bold: true, align: 'right' });
  fillRect(pdf, x + 9, barY, width - 18, 5, COLORS.line, 2);
  const progressWidth = (width - 18) * Math.max(0, Math.min(used || 0, 100)) / 100;
  if (progressWidth) fillRect(pdf, x + 9, barY, progressWidth, 5, statusColor);
  return end;
}

export default function drawHotels(ctx, employees, hotels) {
  ctx.newPage('Hotel Budget Breakdown');
  const active = activeEmployees(employees);
  const flow = createColumnFlow(ctx);
  const properties = orderHotelsByRevenue(hotels.filter(hotel => PROPERTY_HOTELS.includes(hotel.short_code)));
  if (!properties.length) drawText(ctx.pdf, 'No property budgets to report.', ctx.left, ctx.top, { color: COLORS.muted });
  properties.forEach(hotel => {
    const rows = [];
    ctx.cfg.departments.forEach(department => {
      const staff = active.filter(employee => employee.department === department && (employee.allocations?.[hotel.short_code] || 0) > 0);
      if (!staff.length) return;
      const dc = DEPT_COLORS[department];
      rows.push({ group: true, fill: COLORS.tint, color: dc.color, bold: true, cells: [{ text: dc.label.toUpperCase(), span: 4 }] });
      staff.forEach(employee => rows.push({ cells: [
        employee.name, { text: employee.title, color: COLORS.muted }, percent(employee.allocations[hotel.short_code]),
        { text: employee._redacted ? 'Redacted' : currency(employee.allocations[hotel.short_code] * employee.annual_salary), bold: true, color: COLORS.navy },
      ] }));
      rows.push({ fill: COLORS.tint, bold: true, color: COLORS.navy, cells: [{ text: `Subtotal ${dc.label}`, span: 3, color: dc.color }, currency(allocated(staff, hotel.short_code))] });
    });
    rows.push({ fill: COLORS.navy, color: COLORS.white, bold: true, cells: [{ text: 'HOTEL TOTAL', span: 3 }, currency(allocated(active, hotel.short_code))] });
    const region = flow.ensure(Math.min(112 + rows.length * 17, ctx.bottom - ctx.top));
    const y = hotelHeading(ctx, hotel, active, region);
    const result = drawTable(ctx, {
      x: region.x, y, width: region.width, size: 6.2, minHeight: 17,
      columns: [{ label: 'Name', weight: 29 }, { label: 'Title', weight: 37 }, { label: '%', weight: 10, align: 'right' }, { label: 'Allocated', weight: 24, align: 'right' }],
      rows,
      nextRegion: () => {
        const next = flow.next();
        return { ...next, y: hotelHeading(ctx, hotel, active, next, true) };
      },
    });
    flow.y = result.y + 14;
  });
}