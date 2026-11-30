import { orderHotelsByRevenue } from '@/lib/helpers';
import { COLORS, PROPERTY_HOTELS, HOTEL_NAMES, HOTEL_COLORS, DEPT_COLORS, activeEmployees, payroll, allocated, currency, compactCurrency } from '@/lib/pdf/reportConfig';
import { drawText, fillRect, drawWrapped } from '@/lib/pdf/reportText';
import { drawTable } from '@/lib/pdf/reportTable';

export function drawCover(ctx, employees, hotels, date) {
  const { pdf, cfg } = ctx;
  const active = activeEmployees(employees);
  ctx.newPage('Cover', true);
  fillRect(pdf, 0, 0, 792, 612, COLORS.navy);
  drawText(pdf, 'REBEL HOTEL CO.', 396, 110, { size: 9, bold: true, color: '#cbd5e1', align: 'center' });
  pdf.setDrawColor('#94a3b8');
  pdf.setLineWidth(1);
  pdf.line(373, 151, 419, 151);
  drawText(pdf, `${cfg.label} Talent`, 396, 190, { font: 'times', size: 40, color: COLORS.white, align: 'center' });
  drawText(pdf, 'Executive Dashboard', 396, 246, { size: 14, color: '#dbe5eb', align: 'center' });
  pdf.line(373, 293, 419, 293);
  drawText(pdf, `2027 | Prepared ${date}`, 396, 324, { size: 9, color: '#b6c6d0', align: 'center' });
  if (ctx.logos.white) pdf.addImage(ctx.logos.white, 'PNG', 660, 364, 84, 84, 'report-logo-white');
  fillRect(pdf, 0, 494, 792, 118, '#1a3347');
  const stats = [
    ['Total Employees', active.length], ['Total Payroll', compactCurrency(payroll(active))],
    ['Hotels', hotels.filter(h => PROPERTY_HOTELS.includes(h.short_code)).length], ['Departments', cfg.departments.length],
  ];
  stats.forEach(([label, value], index) => {
    const center = 114 + index * 188;
    drawText(pdf, String(value), center, 517, { font: 'times', size: 23, color: COLORS.white, align: 'center' });
    drawText(pdf, label.toUpperCase(), center, 552, { size: 7, color: '#b6c6d0', align: 'center' });
  });
  drawText(pdf, 'CONFIDENTIAL | FOR INTERNAL USE ONLY', 396, 590, { size: 6.5, color: '#b6c6d0', align: 'center' });
}

export function drawSummary(ctx, employees, hotels) {
  const { pdf, cfg } = ctx;
  const active = activeEmployees(employees);
  const total = payroll(active);
  const properties = orderHotelsByRevenue(hotels.filter(h => PROPERTY_HOTELS.includes(h.short_code)));
  let y = ctx.newPage('Executive Summary');
  const cards = [['Total Payroll', currency(total)], ['Average Salary', currency(active.length ? total / active.length : 0)], ['Total Headcount', active.length]];
  const cardWidth = (ctx.width - 28) / 3;
  cards.forEach(([label, value], index) => {
    const x = ctx.left + index * (cardWidth + 14);
    fillRect(pdf, x, y, cardWidth, 49, COLORS.light, 4);
    fillRect(pdf, x, y, 2.5, 49, COLORS.navy);
    drawText(pdf, String(value), x + 14, y + 8, { size: 20, font: 'times', bold: true, color: COLORS.navy });
    drawText(pdf, label.toUpperCase(), x + 14, y + 35, { size: 7, color: COLORS.muted });
  });
  y = ctx.section('Payroll by Hotel', y + 63);
  const max = Math.max(1, ...PROPERTY_HOTELS.map(code => allocated(active, code)));
  PROPERTY_HOTELS.forEach(code => {
    const amount = allocated(active, code);
    drawText(pdf, HOTEL_NAMES[code], ctx.left, y + 1, { size: 7, bold: true });
    fillRect(pdf, ctx.left + 64, y, ctx.width - 148, 10, COLORS.light, 2);
    const barWidth = (ctx.width - 148) * Math.max(0, amount / max);
    if (barWidth) fillRect(pdf, ctx.left + 64, y, barWidth, 10, HOTEL_COLORS[code]);
    drawText(pdf, currency(amount), ctx.left + ctx.width, y + 1, { size: 7, bold: true, color: COLORS.navy, align: 'right' });
    y += 15;
  });
  y = ctx.section('Payroll by Department', y + 8);
  const deptWidth = (ctx.width - (cfg.departments.length - 1) * 12) / cfg.departments.length;
  cfg.departments.forEach((department, index) => {
    const staff = active.filter(e => e.department === department);
    const amount = payroll(staff);
    const x = ctx.left + index * (deptWidth + 12);
    fillRect(pdf, x, y, deptWidth, 61, COLORS.light, 4);
    drawText(pdf, DEPT_COLORS[department].label.toUpperCase(), x + 10, y + 8, { size: 6.5, bold: true, color: DEPT_COLORS[department].color });
    drawText(pdf, currency(amount), x + 10, y + 23, { font: 'times', size: 18 });
    drawWrapped(pdf, `${staff.length} employees | ${total ? (amount / total * 100).toFixed(1) : '0'}% of payroll`, x + 10, y + 47, deptWidth - 20, { size: 6.5, color: COLORS.muted });
  });
  y = ctx.section('Budget vs. Actual', y + 75);
  drawTable(ctx, {
    y, size: 7,
    columns: [
      { label: 'Hotel', weight: 12 }, { label: 'Total Rev Budget', weight: 18, align: 'right' },
      { label: cfg.budgetLabel, weight: 21, align: 'right' }, { label: 'Salary Allocated', weight: 18, align: 'right' },
      { label: 'Variance', weight: 17, align: 'right' }, { label: '% Used', weight: 14, align: 'right' },
    ],
    rows: properties.map((hotel, index) => {
      const amount = allocated(active, hotel.short_code);
      const budget = hotel[cfg.budgetField] || 0;
      const variance = amount - budget;
      return { fill: index % 2 ? COLORS.light : COLORS.white, cells: [
        { text: HOTEL_NAMES[hotel.short_code], bold: true }, hotel.total_revenue_budget ? currency(hotel.total_revenue_budget) : '-',
        budget ? currency(budget) : '-', { text: currency(amount), bold: true },
        { text: budget ? `${variance > 0 ? '+' : ''}${currency(variance)}` : '-', color: budget ? variance > 0 ? COLORS.red : COLORS.green : COLORS.muted },
        { text: budget ? `${(amount / budget * 100).toFixed(1)}%` : '-', bold: true, color: budget ? amount > budget ? COLORS.red : amount > budget * 0.95 ? COLORS.amber : COLORS.green : COLORS.muted },
      ] };
    }),
  });
}