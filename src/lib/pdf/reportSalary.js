import { orderHotelsByRevenue } from '@/lib/helpers';
import { COLORS, HOTEL_NAMES, DEPT_COLORS, activeEmployees, payroll, allocated, currency, compactCurrency, percent } from '@/lib/pdf/reportConfig';
import { drawText } from '@/lib/pdf/reportText';
import { drawTable } from '@/lib/pdf/reportTable';

export default function drawSalary(ctx, employees, hotels) {
  const y = ctx.newPage('Salary Allocation Table');
  const active = activeEmployees(employees);
  const ordered = orderHotelsByRevenue(hotels);
  if (!active.length) {
    drawText(ctx.pdf, 'No active employees to report.', ctx.left, y, { color: COLORS.muted });
    return;
  }
  const columns = [
    { label: 'Dept', weight: 5 }, { label: 'Name', weight: 12 }, { label: 'Title', weight: 15 },
    { label: 'Salary', weight: 8, align: 'right' },
    ...ordered.flatMap(hotel => [
      { label: `${HOTEL_NAMES[hotel.short_code] || hotel.short_code}\n%`, weight: 23 / ordered.length, align: 'center' },
      { label: `${HOTEL_NAMES[hotel.short_code] || hotel.short_code}\nAllocated`, weight: 32 / ordered.length, align: 'right' },
    ]),
    { label: 'Total\n%', weight: 5, align: 'center' },
  ];
  const rows = [];
  ctx.cfg.departments.forEach(department => {
    const staff = active.filter(e => e.department === department).sort((a, b) => (b.annual_salary || 0) - (a.annual_salary || 0));
    if (!staff.length) return;
    const dc = DEPT_COLORS[department];
    rows.push({ group: true, fill: COLORS.tint, color: dc.color, bold: true, cells: [{ text: `${dc.label} - ${staff.length} employees | ${currency(payroll(staff))}`, span: columns.length }] });
    staff.forEach((employee, index) => {
      const total = Object.values(employee.allocations || {}).reduce((sum, value) => sum + (value || 0), 0);
      rows.push({ fill: index % 2 ? COLORS.light : COLORS.white, cells: [
        { text: dc.label.substring(0, 3).toUpperCase(), color: dc.color, bold: true },
        { text: employee.name, bold: true }, { text: employee.title, color: COLORS.muted },
        { text: employee._redacted ? 'Redacted' : currency(employee.annual_salary), bold: true },
        ...ordered.flatMap(hotel => {
          const pct = employee.allocations?.[hotel.short_code] || 0;
          const dollars = pct * (employee.annual_salary || 0);
          return [{ text: pct ? percent(pct) : '', color: COLORS.muted }, employee._redacted && pct > 0 ? 'Redacted' : dollars > 0 ? compactCurrency(dollars) : ''];
        }),
        { text: percent(total), color: Math.round(total * 1000) === 1000 ? COLORS.green : COLORS.red, bold: true },
      ] });
    });
    rows.push({ fill: COLORS.tint, bold: true, color: COLORS.navy, cells: [
      { text: `Subtotal ${dc.label}`, span: 4, color: dc.color },
      ...ordered.flatMap(hotel => { const amount = allocated(staff, hotel.short_code); return ['', amount > 0 ? compactCurrency(amount) : '']; }), '',
    ] });
  });
  rows.push({ fill: COLORS.navy, color: COLORS.white, bold: true, cells: [
    { text: 'TOTAL ALLOCATED', span: 4 },
    ...ordered.flatMap(hotel => { const amount = hotel.short_code === 'CORP' ? 0 : allocated(active, hotel.short_code); return ['', amount > 0 ? currency(amount) : '-']; }), '',
  ] });
  drawTable(ctx, { columns, rows, y, size: 6.2, minHeight: 18 });
}