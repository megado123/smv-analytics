import { DashboardData } from '../../types/finance';

const TEMPLATE_URL = `${import.meta.env.BASE_URL}dashboard_template.html`;
const D3_URL = `${import.meta.env.BASE_URL}d3.v7.min.js`;

export async function exportDashboardHtml(data: DashboardData) {
  const [templateResponse, d3Response] = await Promise.all([fetch(TEMPLATE_URL), fetch(D3_URL)]);

  if (!templateResponse.ok) {
    throw new Error('Unable to load dashboard template for export.');
  }
  if (!d3Response.ok) {
    throw new Error('Unable to load bundled D3 for export.');
  }

  const template = await templateResponse.text();
  const d3Source = await d3Response.text();
  const inlinedD3 = `<script>${d3Source}</script>`;
  const inlinedData = `<script>window.__INLINE_DATA__ = ${JSON.stringify(data)};</script>`;
  const html = template.replace(
    '<script src="https://d3js.org/d3.v7.min.js"></script>',
    `${inlinedD3}\n${inlinedData}`,
  );

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const href = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = href;
  link.download = 'dashboard.html';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(href);
}
