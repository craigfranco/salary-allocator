export const LOGO_URL = 'https://media.base44.com/images/public/69fe195adbdd18b7b19462a0/64c6f20fe_d1eb1b4f2_RBLMark-RH_Blue.png';
export const PROPERTY_HOTELS = ['AURA', 'HAFA', 'INK48', 'LIFE', 'RENWICK', 'SMYTH'];
export const HOTEL_NAMES = { AURA: 'Aura', HAFA: 'HAFA', INK48: 'Ink 48', LIFE: 'Life', RENWICK: 'Renwick', SMYTH: 'Smyth', CORP: 'Corp' };
export const HOTEL_COLORS = { AURA: '#2d4b5e', HAFA: '#3d6b84', INK48: '#4a7d96', LIFE: '#5a8fa8', RENWICK: '#6aa1ba', SMYTH: '#7ab3cc', CORP: '#94a3b8' };
export const DEPT_COLORS = {
  REVENUE: { color: '#0d9488', label: 'Revenue' },
  ECOMM: { color: '#f97316', label: 'E-Commerce' },
  SALES: { color: '#9333ea', label: 'Sales' },
  FINANCE: { color: '#2563eb', label: 'Finance' },
  HR: { color: '#e11d48', label: 'HR' },
  ENGINEERING: { color: '#d97706', label: 'Engineering' },
};
export const DEPT_CONFIG = {
  COMMERCIAL: { label: 'Commercial', departments: ['REVENUE', 'ECOMM', 'SALES'], budgetField: 'sm_payroll_budget', budgetLabel: 'S&M Payroll Budget' },
  FINANCE: { label: 'Finance', departments: ['FINANCE'], budgetField: 'finance_payroll_budget', budgetLabel: 'Finance Payroll Budget' },
  HR: { label: 'HR', departments: ['HR'], budgetField: 'hr_payroll_budget', budgetLabel: 'HR Payroll Budget' },
  ENGINEERING: { label: 'Engineering', departments: ['ENGINEERING'], budgetField: 'engineering_payroll_budget', budgetLabel: 'Engineering Payroll Budget' },
};
export const COLORS = { navy: '#2d4b5e', ink: '#1d1f1c', muted: '#6b7280', light: '#f8fafb', line: '#e2e7ed', tint: '#e8f0f5', white: '#ffffff', red: '#dc2626', green: '#16a34a', amber: '#d97706' };
export const activeEmployees = employees => employees.filter(e => !e.suppressed && !e.exclude_from_table);
export const payroll = employees => employees.reduce((sum, e) => sum + (e.annual_salary || 0), 0);
export const allocated = (employees, code) => employees.reduce((sum, e) => sum + (e.allocations?.[code] || 0) * (e.annual_salary || 0), 0);
export const percent = value => `${Math.round(value * 1000) / 10}%`;
export const currency = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value || 0);
export function compactCurrency(value) {
  if (Math.abs(value) >= 1000000) return '$' + (value / 1000000).toFixed(1) + 'M';
  if (Math.abs(value) >= 1000) return '$' + Math.round(value / 1000) + 'K';
  return currency(value);
}