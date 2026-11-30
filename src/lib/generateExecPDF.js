import exportReportPDF from '@/lib/exportReportPDF';
import { DEPT_CONFIG } from '@/lib/pdf/reportConfig';

export async function generateExecPDF(employees, hotels, redactedIds = new Set(), dept = 'COMMERCIAL') {
  const cfg = DEPT_CONFIG[dept] || DEPT_CONFIG.COMMERCIAL;
  const employeesForPDF = employees.map(employee => redactedIds.has(employee.id)
    ? { ...employee, annual_salary: null, _redacted: true }
    : employee);
  const now = new Date();
  const date = now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  return exportReportPDF(
    { employees: employeesForPDF, hotels, cfg, date },
    `rebel-${dept.toLowerCase()}-talent-report-${now.toISOString().slice(0, 10)}.pdf`,
  );
}