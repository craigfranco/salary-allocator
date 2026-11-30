import { percent } from '@/lib/pdf/reportConfig';
import { textLines } from '@/lib/pdf/reportText';

export function layoutOrgChart(pdf, employees) {
  const active = employees.filter(employee => !employee.suppressed);
  const ids = new Set(active.map(employee => employee.id));
  const children = new Map();
  active.forEach(employee => {
    const parent = employee.manager_id?.trim();
    if (parent && parent !== employee.id && ids.has(parent)) {
      if (!children.has(parent)) children.set(parent, []);
      children.get(parent).push(employee);
    }
  });
  const visited = new Set();
  const levels = [];
  const cardWidth = 128;
  const gap = 18;
  const build = (employee, depth) => {
    visited.add(employee.id);
    const name = textLines(pdf, employee.name, cardWidth - 25, { size: 8, bold: true });
    const title = textLines(pdf, employee.title, cardWidth - 16, { size: 6.5 });
    const allocationText = Object.entries(employee.allocations || {}).filter(([, value]) => value > 0).sort((a, b) => b[1] - a[1]).map(([code, value]) => `${code} ${percent(value)}`).join(' | ');
    const allocations = allocationText ? textLines(pdf, allocationText, cardWidth - 16, { size: 6 }) : [];
    const height = 18 + name.length * 10 + title.length * 8.125 + (allocations.length ? 4 + allocations.length * 7.5 : 0);
    levels[depth] = Math.max(levels[depth] || 0, height);
    const descendants = (children.get(employee.id) || []).filter(child => !visited.has(child.id)).map(child => build(child, depth + 1));
    const childWidth = descendants.reduce((sum, child) => sum + child.width, 0) + Math.max(0, descendants.length - 1) * gap;
    return { employee, name, title, allocations, height, cardWidth, depth, children: descendants, width: Math.max(cardWidth, childWidth) };
  };
  const roots = active.filter(employee => !employee.manager_id?.trim() || !ids.has(employee.manager_id.trim()) || employee.manager_id.trim() === employee.id);
  const forest = [];
  roots.forEach(employee => { if (!visited.has(employee.id)) forest.push(build(employee, 0)); });
  // A malformed manager cycle must not silently remove people from the PDF.
  active.forEach(employee => { if (!visited.has(employee.id)) forest.push(build(employee, 0)); });
  const positions = levels.map((height, depth) => levels.slice(0, depth).reduce((sum, value) => sum + value + 26, 0));
  const place = (node, left) => {
    node.x = left + (node.width - cardWidth) / 2;
    node.y = positions[node.depth];
    const total = node.children.reduce((sum, child) => sum + child.width, 0) + Math.max(0, node.children.length - 1) * gap;
    let childLeft = left + (node.width - total) / 2;
    node.children.forEach(child => { place(child, childLeft); childLeft += child.width + gap; });
  };
  let left = 0;
  forest.forEach(root => { place(root, left); left += root.width + gap; });
  return { roots: forest, width: Math.max(0, left - gap), height: levels.reduce((sum, height) => sum + height, 0) + Math.max(0, levels.length - 1) * 26 };
}