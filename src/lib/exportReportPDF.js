import { createReportContext, loadReportLogos } from '@/lib/pdf/reportLayout';
import { drawCover, drawSummary } from '@/lib/pdf/reportSummary';
import drawSalary from '@/lib/pdf/reportSalary';
import drawHotels from '@/lib/pdf/reportHotels';
import drawOrg from '@/lib/pdf/reportOrg';
import drawAnalytics from '@/lib/pdf/reportAnalytics';

// Draw the report directly in PDF coordinates. No DOM screenshots, iframe viewport,
// CSS sizing, or browser canvas bounds can crop content or displace the footer.
export default async function exportReportPDF({ employees, hotels, cfg, date }, filename) {
  const [{ jsPDF }, logos] = await Promise.all([import('jspdf'), loadReportLogos()]);
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'letter', compress: true });
  pdf.setProperties({ title: `Rebel Hotel Co. - ${cfg.label} Talent Executive Report 2027`, author: 'Rebel Hotel Co.', subject: 'Confidential talent and salary allocation report' });
  const ctx = createReportContext(pdf, cfg, logos);
  drawCover(ctx, employees, hotels, date);
  drawSummary(ctx, employees, hotels);
  drawSalary(ctx, employees, hotels);
  drawHotels(ctx, employees, hotels);
  drawOrg(ctx, employees);
  drawAnalytics(ctx, employees, hotels);
  ctx.finish();
  await pdf.save(filename, { returnPromise: true });
}