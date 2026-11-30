import { COLORS, PROPERTY_HOTELS, HOTEL_NAMES, DEPT_COLORS, activeEmployees, payroll, allocated, currency, percent } from '@/lib/pdf/reportConfig';
import { drawText, drawWrapped } from '@/lib/pdf/reportText';
import { createColumnFlow } from '@/lib/pdf/reportLayout';
import { drawTable } from '@/lib/pdf/reportTable';

export default function drawAnalytics(ctx, employees, hotels) {
  ctx.newPage('Allocation Alerts & Analytics');
  const active = activeEmployees(employees);
  const total = payroll(active);
  const flow = createColumnFlow(ctx);
  if (!active.length) {
    drawText(ctx.pdf, 'No active employees to report.', ctx.left, ctx.top, { color: COLORS.muted });
    flow.y += 20;
  }
  const section = title => {
    const region = flow.ensure(56);
    const height = drawWrapped(ctx.pdf, title.toUpperCase(), region.x, region.y, region.width, { size: 7.5, bold: true, color: COLORS.navy });
    ctx.pdf.setDrawColor(COLORS.line);
    ctx.pdf.setLineWidth(1);
    ctx.pdf.line(region.x, region.y + height + 4, region.x + region.width, region.y + height + 4);
    flow.y += height + 11;
    return flow.region();
  };
  const table = (title, columns, rows, size = 7) => {
    const region = section(title);
    const result = drawTable(ctx, { ...region, columns, rows, size, nextRegion: () => flow.next() });
    flow.y = result.y + 15;
  };
  table('Allocation Status', [{ label: 'Name', weight: 43 }, { label: 'Dept', weight: 24 }, { label: 'Status', weight: 33, align: 'center' }], active.map((employee, index) => {
    const totalAllocation = Object.values(employee.allocations || {}).reduce((sum, value) => sum + (value || 0), 0);
    const exact = Math.round(totalAllocation * 1000) === 1000;
    const over = totalAllocation > 1;
    const dc = DEPT_COLORS[employee.department];
    return { fill: index % 2 ? COLORS.light : COLORS.white, cells: [
      { text: employee.name, bold: true }, { text: dc?.label || employee.department, color: dc?.color || COLORS.muted },
      { text: exact ? '100%' : `${over ? 'Over' : 'Under'} (${percent(totalAllocation)})`, bold: true, color: exact ? COLORS.green : over ? COLORS.amber : COLORS.red },
    ] };
  }));
  const alerts = hotels.filter(hotel => PROPERTY_HOTELS.includes(hotel.short_code) && hotel[ctx.cfg.budgetField] > 0 && allocated(active, hotel.short_code) > hotel[ctx.cfg.budgetField]);
  if (alerts.length) {
    table('Budget Alerts', [{ label: 'Hotel', weight: 22 }, { label: 'Budget', weight: 26, align: 'right' }, { label: 'Allocated', weight: 26, align: 'right' }, { label: 'Over By', weight: 26, align: 'right' }], alerts.map(hotel => ({
      fill: '#fff5f5', cells: [
        { text: HOTEL_NAMES[hotel.short_code], bold: true }, currency(hotel[ctx.cfg.budgetField]),
        currency(allocated(active, hotel.short_code)), { text: `+${currency(allocated(active, hotel.short_code) - hotel[ctx.cfg.budgetField])}`, color: COLORS.red, bold: true },
      ],
    })));
  } else {
    const region = section('Budget Alerts');
    flow.y += drawWrapped(ctx.pdf, `All hotels are within ${ctx.cfg.budgetLabel} limits.`, region.x, region.y, region.width, { size: 7, color: COLORS.green }) + 16;
  }
  flow.next();
  table('Salary Analytics by Department', [
    { label: 'Department', weight: 26 }, { label: 'Count', weight: 11, align: 'right' }, { label: 'Total', weight: 24, align: 'right' },
    { label: 'Avg Salary', weight: 23, align: 'right' }, { label: '% of Payroll', weight: 16, align: 'right' },
  ], ctx.cfg.departments.map(department => {
    const staff = active.filter(employee => employee.department === department);
    const amount = payroll(staff);
    return { cells: [
      { text: DEPT_COLORS[department].label, color: DEPT_COLORS[department].color, bold: true }, staff.length,
      { text: currency(amount), bold: true }, currency(staff.length ? amount / staff.length : 0),
      { text: `${total ? (amount / total * 100).toFixed(1) : '0'}%`, color: COLORS.navy, bold: true },
    ] };
  }), 6.6);
  table('Top 5 Earners', [
    { label: '#', weight: 6 }, { label: 'Name', weight: 27 }, { label: 'Title', weight: 28 },
    { label: 'Dept', weight: 18 }, { label: 'Salary', weight: 21, align: 'right' },
  ], [...active].sort((a, b) => (b.annual_salary || 0) - (a.annual_salary || 0)).slice(0, 5).map((employee, index) => ({
    fill: index % 2 ? COLORS.light : COLORS.white, cells: [index + 1, { text: employee.name, bold: true }, { text: employee.title, color: COLORS.muted },
      { text: DEPT_COLORS[employee.department]?.label || employee.department, color: DEPT_COLORS[employee.department]?.color || COLORS.muted },
      { text: employee._redacted ? 'Redacted' : currency(employee.annual_salary), bold: true, color: COLORS.navy },
    ],
  })), 6.6);
}