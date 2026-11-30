const PAGE_WIDTH = 1056;
const PAGE_HEIGHT = 816;
const POINTS_PER_PIXEL = 72 / 96;

async function addElement(pdf, html2canvas, element, area, contain = false) {
  const bounds = element.getBoundingClientRect();
  const width = Math.ceil(Math.max(bounds.width, element.scrollWidth));
  const height = Math.ceil(Math.max(bounds.height, element.scrollHeight));
  if (!width || !height) return;

  // Capture the complete element, including content wider than the report viewport.
  // Scaling happens only when placing the finished image in the PDF, never in CSS.
  const canvas = await html2canvas(element, {
    width,
    height,
    windowWidth: Math.max(PAGE_WIDTH, width),
    windowHeight: Math.max(PAGE_HEIGHT, height),
    scrollX: 0,
    scrollY: 0,
    scale: Math.min(2, Math.sqrt(12000000 / (width * height)), 16000 / width, 16000 / height),
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false,
  });
  const ratio = contain ? Math.min(area.width / width, area.height / height) : null;
  const drawWidth = contain ? width * ratio : area.width;
  const drawHeight = contain ? height * ratio : area.height;
  pdf.addImage(canvas, 'PNG', area.x + (area.width - drawWidth) / 2,
    area.y + (area.height - drawHeight) / 2, drawWidth, drawHeight, undefined, 'FAST');
  canvas.width = canvas.height = 1;
}

export default async function exportReportPDF(html, filename) {
  const frame = document.createElement('iframe');
  frame.title = 'Preparing PDF report';
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = `position:fixed;left:-12000px;top:0;width:${PAGE_WIDTH}px;height:${PAGE_HEIGHT}px;border:0;pointer-events:none;`;
  const loaded = new Promise(resolve => { frame.onload = resolve; });
  frame.srcdoc = html;
  document.body.appendChild(frame);

  try {
    const [, { jsPDF }, { default: html2canvas }] = await Promise.all([
      loaded, import('jspdf'), import('html2canvas'),
    ]);
    const doc = frame.contentDocument;
    await doc.fonts.ready;
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'letter', compress: true });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const pages = Array.from(doc.querySelectorAll('.page'));

    for (const [index, page] of pages.entries()) {
      if (index) pdf.addPage('letter', 'landscape');
      const content = page.querySelector('.page-content');
      if (!content) {
        await addElement(pdf, html2canvas, page, { x: 0, y: 0, width: pageWidth, height: pageHeight });
        continue;
      }

      const header = page.firstElementChild;
      const footer = page.querySelector('.page-footer');
      const headerHeight = header.offsetHeight * POINTS_PER_PIXEL;
      const footerHeight = footer.offsetHeight * POINTS_PER_PIXEL;
      const padding = frame.contentWindow.getComputedStyle(content);
      const left = parseFloat(padding.paddingLeft);
      const right = parseFloat(padding.paddingRight);
      const top = parseFloat(padding.paddingTop);
      const bottom = parseFloat(padding.paddingBottom);
      const availableWidth = PAGE_WIDTH - left - right;
      const availableHeight = (pageHeight - headerHeight - footerHeight) / POINTS_PER_PIXEL - top - bottom;
      const inner = content.querySelector('.autofit-inner');
      const table = inner.querySelector('.salary-allocation');
      if (table) {
        // Allocate the actual page width to columns and its height to rows.
        // Unlike transform scaling, this reflows names and titles before capture.
        table.style.height = `${availableHeight}px`;
      }

      await addElement(pdf, html2canvas, header, { x: 0, y: 0, width: pageWidth, height: headerHeight });
      await addElement(pdf, html2canvas, inner, {
        x: left * POINTS_PER_PIXEL,
        y: headerHeight + top * POINTS_PER_PIXEL,
        width: availableWidth * POINTS_PER_PIXEL,
        height: availableHeight * POINTS_PER_PIXEL,
      }, true);
      await addElement(pdf, html2canvas, footer, {
        x: 0, y: pageHeight - footerHeight, width: pageWidth, height: footerHeight,
      });
    }

    await pdf.save(filename, { returnPromise: true });
  } finally {
    frame.remove();
  }
}