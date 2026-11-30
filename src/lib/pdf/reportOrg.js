import { COLORS, DEPT_COLORS } from '@/lib/pdf/reportConfig';
import { drawText, fillRect } from '@/lib/pdf/reportText';
import { layoutOrgChart } from '@/lib/pdf/reportOrgLayout';

export default function drawOrg(ctx, employees) {
  const { pdf } = ctx;
  ctx.newPage('Organization Chart');
  const layout = layoutOrgChart(pdf, employees);
  if (!layout.roots.length) {
    drawText(pdf, 'No employees to report.', ctx.left, ctx.top, { color: COLORS.muted });
    return;
  }
  // Fit the complete measured tree, including every label, inside the body only.
  // Header and footer never participate in scaling and cannot be pushed off-page.
  const scale = Math.min(ctx.width / (layout.width + 8), (ctx.bottom - ctx.top) / (layout.height + 8));
  const originX = ctx.left + (ctx.width - layout.width * scale) / 2;
  const originY = ctx.top + (ctx.bottom - ctx.top - layout.height * scale) / 2;
  const point = (x, y) => [originX + x * scale, originY + y * scale];
  const line = (x1, y1, x2, y2) => {
    pdf.setDrawColor('#c8d8e4');
    pdf.setLineWidth(Math.max(0.2, 0.7 * scale));
    pdf.line(...point(x1, y1), ...point(x2, y2));
  };
  const render = node => {
    const center = node.x + node.cardWidth / 2;
    if (node.children.length) {
      const jointY = node.y + node.height + (node.children[0].y - node.y - node.height) / 2;
      line(center, node.y + node.height, center, jointY);
      const centers = node.children.map(child => child.x + child.cardWidth / 2);
      line(Math.min(center, ...centers), jointY, Math.max(center, ...centers), jointY);
      node.children.forEach(child => line(child.x + child.cardWidth / 2, jointY, child.x + child.cardWidth / 2, child.y));
    }
    const [x, y] = point(node.x, node.y);
    fillRect(pdf, x, y, node.cardWidth * scale, node.height * scale, COLORS.white, 3 * scale);
    pdf.setDrawColor(COLORS.line);
    pdf.setLineWidth(Math.max(0.2, 0.7 * scale));
    pdf.roundedRect(x, y, node.cardWidth * scale, node.height * scale, 3 * scale, 3 * scale, 'S');
    pdf.setFillColor(DEPT_COLORS[node.employee.department]?.color || COLORS.muted);
    pdf.circle(x + (node.cardWidth - 9) * scale, y + 10 * scale, 2.2 * scale, 'F');
    drawText(pdf, node.name, x + 8 * scale, y + 8 * scale, { size: 8 * scale, bold: true });
    const titleY = 11 + node.name.length * 10;
    drawText(pdf, node.title, x + 8 * scale, y + titleY * scale, { size: 6.5 * scale, color: COLORS.muted });
    if (node.allocations.length) drawText(pdf, node.allocations, x + 8 * scale, y + (titleY + node.title.length * 8.125 + 4) * scale, { size: 6 * scale, color: COLORS.muted });
    node.children.forEach(render);
  };
  layout.roots.forEach(render);
}