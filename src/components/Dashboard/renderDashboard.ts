import * as d3 from 'd3';
import { DashboardData, PlanVsActualRow } from '../../types/finance';

const COLORS = {
  green: '#2bb673',
  greenDark: '#1e8a57',
  teal: '#22a6a6',
  ink: '#1f2937',
  muted: '#6b7280',
  red: '#dc2626',
  warn: '#e0a200',
};

const PALETTE = ['#2bb673', '#22a6a6', '#7c5cff', '#ff8a3d', '#dc6cb0', '#5b8def', '#f0c419', '#06b6d4'];

const fmtMoney = (value: number) => `$${d3.format(',.0f')(value)}`;
const fmtMoneyShort = (value: number) => `$${d3.format(',.0f')(value / 1000)}K`;

function requireElement<T extends Element>(scope: ParentNode, selector: string): T {
  const element = scope.querySelector(selector);
  if (!element) {
    throw new Error(`Missing dashboard element: ${selector}`);
  }
  return element as T;
}

function pointValue(scale: d3.ScalePoint<string>, key: string) {
  return scale(key) ?? 0;
}

function bandValue(scale: d3.ScaleBand<string>, key: string) {
  return scale(key) ?? 0;
}

function showTooltip(tooltip: d3.Selection<HTMLDivElement, unknown, null, undefined>, html: string, evt: MouseEvent) {
  tooltip
    .html(html)
    .style('left', `${evt.pageX + 12}px`)
    .style('top', `${evt.pageY + 12}px`)
    .style('opacity', '1');
}

function hideTooltip(tooltip: d3.Selection<HTMLDivElement, unknown, null, undefined>) {
  tooltip.style('opacity', '0');
}

function moveTooltip(tooltip: d3.Selection<HTMLDivElement, unknown, null, undefined>, evt: MouseEvent) {
  tooltip.style('left', `${evt.pageX + 12}px`).style('top', `${evt.pageY + 12}px`);
}

export function renderDashboard(scope: ParentNode, data: DashboardData) {
  const tooltip = d3.select(requireElement<HTMLDivElement>(scope, '#tooltip'));
  requireElement<HTMLParagraphElement>(scope, '#period-line').textContent = `Period: ${data.period_label}  ·  Generated ${data.generated}`;
  setSubtitles(scope, data);
  renderSummaryCards(scope, data);
  renderDonut(scope, '#giving-donut', '#giving-legend', data.giving_breakdown, tooltip);
  renderDonut(scope, '#spending-donut', '#spending-legend', data.spending_by_category, tooltip);
  renderTrend(scope, data, tooltip);
  renderPlanVsActual(scope, data.plan_vs_actual, tooltip);
  renderDesignated(scope, data);
  renderCumulativeNet(scope, data, tooltip);
  renderYtdBar(scope, data, tooltip);
  renderDollarBreakdown(scope, data, tooltip);
}

function setSubtitles(scope: ParentNode, data: DashboardData) {
  const givingTotal = d3.sum(Object.values(data.giving_breakdown));
  const spendingTotal = d3.sum(Object.values(data.spending_by_category));

  requireElement<HTMLHeadingElement>(scope, '#giving-title').textContent = `Where Giving Came From — ${data.latest_month}`;
  requireElement<HTMLDivElement>(scope, '#giving-sub').innerHTML = `Total received: <strong>${fmtMoney(givingTotal)}</strong>`;
  requireElement<HTMLHeadingElement>(scope, '#spending-title').textContent = `Where the Money Went — ${data.latest_month}`;
  requireElement<HTMLDivElement>(scope, '#spending-sub').innerHTML = `Total spending: <strong>${fmtMoney(spendingTotal)}</strong>`;
}

function renderSummaryCards(scope: ParentNode, data: DashboardData) {
  const latestRevenue = data.revenue_by_month[data.latest_idx] ?? 0;
  const latestSpending = data.spending_by_month[data.latest_idx] ?? 0;
  const latestNet = data.net_by_month[data.latest_idx] ?? 0;

  let deltaHtml = '';
  if (data.latest_idx > 0) {
    const previous = data.net_by_month[data.latest_idx - 1] ?? 0;
    const diff = latestNet - previous;
    const direction = diff >= 0 ? 'up' : 'down';
    const arrow = diff >= 0 ? '▲' : '▼';
    deltaHtml = `<div class="delta ${direction}">${arrow} ${diff >= 0 ? 'Up' : 'Down'} ${fmtMoney(Math.abs(diff))} from prior month</div>`;
  }

  const monthMax = Math.max(latestRevenue, latestSpending, 1);
  requireElement<HTMLDivElement>(scope, '#card-month').innerHTML = `
    <div class="head"><h2>Where We Stand — ${data.latest_month}</h2><span class="pill this">This month</span></div>
    <div class="sub">Net for the month (giving minus spending)</div>
    <div class="big" style="color:${latestNet >= 0 ? COLORS.greenDark : COLORS.red}">${latestNet >= 0 ? '+' : ''}${fmtMoney(latestNet)}</div>
    ${deltaHtml}
    <div class="barwrap" style="margin-top:18px">
      <div class="barlabel"><span>Giving Received</span><strong>${fmtMoney(latestRevenue)}</strong></div>
      <div class="bar green"><span style="width:${(100 * latestRevenue) / monthMax}%"></span></div>
    </div>
    <div class="barwrap">
      <div class="barlabel"><span>Spending</span><strong>${fmtMoney(latestSpending)}</strong></div>
      <div class="bar teal"><span style="width:${(100 * latestSpending) / monthMax}%"></span></div>
    </div>
    <div class="legend">${latestNet >= 0 ? 'Giving covered spending with a surplus this month.' : 'Spending exceeded giving this month.'}</div>`;

  const ytdGiving = data.plan_vs_actual.find((row) => row.name === 'Total Giving');
  const ytdDelta = ytdGiving?.pct ? `<div class="delta up">Giving is at ${(ytdGiving.pct * 100).toFixed(0)}% of the year-to-date plan</div>` : '';
  const ytdMax = Math.max(data.ytd_revenue, data.ytd_spending, 1);

  requireElement<HTMLDivElement>(scope, '#card-ytd').innerHTML = `
    <div class="head"><h2>Year-to-Date — ${data.period_label}</h2><span class="pill ytd">Year-to-date</span></div>
    <div class="sub">How the fiscal year is tracking overall</div>
    <div class="big" style="color:${data.ytd_net >= 0 ? COLORS.greenDark : COLORS.red}">${data.ytd_net >= 0 ? '+' : ''}${fmtMoney(data.ytd_net)}</div>
    ${ytdDelta}
    <div class="barwrap" style="margin-top:18px">
      <div class="barlabel"><span>Total Giving</span><strong>${fmtMoney(data.ytd_revenue)}</strong></div>
      <div class="bar green"><span style="width:${(100 * data.ytd_revenue) / ytdMax}%"></span></div>
    </div>
    <div class="barwrap">
      <div class="barlabel"><span>Total Spending</span><strong>${fmtMoney(data.ytd_spending)}</strong></div>
      <div class="bar teal"><span style="width:${(100 * data.ytd_spending) / ytdMax}%"></span></div>
    </div>`;
}

function renderDonut(
  scope: ParentNode,
  svgSelector: string,
  legendSelector: string,
  dataObject: Record<string, number>,
  tooltip: d3.Selection<HTMLDivElement, unknown, null, undefined>,
) {
  const entries = Object.entries(dataObject)
    .filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1]);
  const total = d3.sum(entries, (entry) => entry[1]) || 1;

  const svg = d3.select(requireElement<SVGSVGElement>(scope, svgSelector));
  svg.selectAll('*').remove();
  const width = 280;
  const height = 240;
  const radius = Math.min(width, height) / 2 - 8;
  const group = svg.append('g').attr('transform', `translate(${width / 2},${height / 2})`);
  const arc = d3.arc<any>().innerRadius(radius * 0.62).outerRadius(radius);
  const hoverArc = d3.arc<any>().innerRadius(radius * 0.62).outerRadius(radius + 6);
  const pie = d3.pie<[string, number]>().sort(null).value((entry) => entry[1]);

  const slices = group
    .selectAll<SVGPathElement, d3.PieArcDatum<[string, number]>>('path')
    .data(pie(entries))
    .enter()
    .append('path')
    .attr('fill', (_datum, index) => PALETTE[index % PALETTE.length])
    .attr('stroke', 'white')
    .attr('stroke-width', 2)
    .each(function (datum) {
      (this as SVGPathElement & { __current?: unknown }).__current = { startAngle: datum.startAngle, endAngle: datum.startAngle };
    });

  slices
    .transition()
    .duration(750)
    .attrTween('d', function (datum) {
      const node = this as SVGPathElement & { __current?: d3.PieArcDatum<[string, number]> };
      const interpolate = d3.interpolate(node.__current ?? datum, datum);
      node.__current = interpolate(1);
      return (t: number) => arc(interpolate(t)) ?? '';
    });

  slices
    .on('mouseover', function (event, datum) {
      d3.select(this).transition().duration(120).attr('d', hoverArc(datum) ?? '');
      showTooltip(tooltip, `<strong>${datum.data[0]}</strong>${fmtMoney(datum.data[1])} · ${((datum.data[1] / total) * 100).toFixed(0)}%`, event as MouseEvent);
    })
    .on('mousemove', (event) => moveTooltip(tooltip, event as MouseEvent))
    .on('mouseout', function (_event, datum) {
      d3.select(this).transition().duration(120).attr('d', arc(datum) ?? '');
      hideTooltip(tooltip);
    });

  group.append('text').attr('class', 'donut-center').attr('y', -2).attr('font-size', 18).attr('fill', COLORS.ink).text(fmtMoney(total));
  group.append('text').attr('class', 'donut-center').attr('y', 16).attr('font-size', 10).attr('fill', COLORS.muted).text('Total');

  const legend = d3.select(requireElement<HTMLDivElement>(scope, legendSelector)).html('');
  entries.forEach(([name, value], index) => {
    legend
      .append('div')
      .attr('class', 'legend-row')
      .html(`<span class="legend-sw" style="background:${PALETTE[index % PALETTE.length]}"></span><span>${name}</span><span class="legend-amt">${fmtMoney(value)} · ${((value / total) * 100).toFixed(0)}%</span>`);
  });
}

function renderTrend(scope: ParentNode, data: DashboardData, tooltip: d3.Selection<HTMLDivElement, unknown, null, undefined>) {
  const svg = d3.select(requireElement<SVGSVGElement>(scope, '#trend-bars'));
  svg.selectAll('*').remove();
  const width = 760;
  const height = 320;
  const margin = { top: 18, right: 24, bottom: 42, left: 64 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;
  const group = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

  const x0 = d3.scaleBand().domain(data.months).range([0, innerWidth]).paddingInner(0.25).paddingOuter(0.1);
  const x1 = d3.scaleBand().domain(['giving', 'spending']).range([0, x0.bandwidth()]).padding(0.1);
  const y = d3
    .scaleLinear()
    .domain([0, (d3.max([...data.revenue_by_month, ...data.spending_by_month]) ?? 0) * 1.1 || 1])
    .range([innerHeight, 0])
    .nice();

  group.append('g').attr('class', 'grid').call(d3.axisLeft(y).ticks(5).tickSize(-innerWidth).tickFormat(() => '')).select('.domain')?.remove();
  group.append('g').attr('class', 'axis').attr('transform', `translate(0,${innerHeight})`).call(d3.axisBottom(x0));
  group.append('g').attr('class', 'axis').call(d3.axisLeft(y).ticks(5).tickFormat((value) => fmtMoneyShort(Number(value))));

  const series = data.months.map((month, index) => ({ month, giving: data.revenue_by_month[index], spending: data.spending_by_month[index] }));
  const groups = group.selectAll<SVGGElement, { month: string; giving: number; spending: number }>('.grp').data(series).enter().append('g').attr('transform', (datum) => `translate(${bandValue(x0, datum.month)},0)`);

  const addBars = (key: 'giving' | 'spending', color: string) => {
    const bars = groups
      .append('rect')
      .attr('x', bandValue(x1, key))
      .attr('width', x1.bandwidth())
      .attr('y', innerHeight)
      .attr('height', 0)
      .attr('rx', 3)
      .attr('fill', color);

    bars
      .transition()
      .duration(750)
      .attr('y', (datum) => y(datum[key]))
      .attr('height', (datum) => innerHeight - y(datum[key]));

    bars
      .on('mouseover', function (event, datum) {
        d3.select(this).attr('opacity', 0.85);
        showTooltip(tooltip, `<strong>${datum.month}</strong>${key === 'giving' ? 'Giving' : 'Spending'}: ${fmtMoney(datum[key])}`, event as MouseEvent);
      })
      .on('mousemove', (event) => moveTooltip(tooltip, event as MouseEvent))
      .on('mouseout', function () {
        d3.select(this).attr('opacity', 1);
        hideTooltip(tooltip);
      });
  };

  addBars('giving', COLORS.green);
  addBars('spending', COLORS.teal);

  const legend = svg.append('g').attr('transform', `translate(${width - 180},${margin.top - 4})`);
  [
    ['Giving', COLORS.green],
    ['Spending', COLORS.teal],
  ].forEach(([name, color], index) => {
    const x = index * 90;
    legend.append('rect').attr('x', x).attr('y', 0).attr('width', 12).attr('height', 12).attr('rx', 2).attr('fill', color as string);
    legend.append('text').attr('x', x + 18).attr('y', 10).attr('font-size', 11).attr('fill', COLORS.ink).text(name as string);
  });
}

function renderPlanVsActual(scope: ParentNode, rows: PlanVsActualRow[], tooltip: d3.Selection<HTMLDivElement, unknown, null, undefined>) {
  const filtered = rows.filter((row) => row.budget > 0);
  const svg = d3.select(requireElement<SVGSVGElement>(scope, '#pva-bars'));
  svg.selectAll('*').remove();
  const rowHeight = 30;
  const margin = { top: 14, right: 280, bottom: 14, left: 200 };
  const innerHeight = filtered.length * rowHeight;
  const height = innerHeight + margin.top + margin.bottom;
  const width = 760;
  svg.attr('viewBox', `0 0 ${width} ${height}`);

  const group = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);
  const innerWidth = width - margin.left - margin.right;
  const maxPct = Math.max(1.1, d3.max(filtered, (row) => row.actual / row.budget) ?? 0) * 100;
  const x = d3.scaleLinear().domain([0, maxPct * 1.05]).range([0, innerWidth]);
  const givingNames = new Set(['Total Giving', 'Tithes & Offerings', 'Rental Income']);

  filtered.forEach((row, index) => {
    const y = index * rowHeight + 4;
    const pct = (row.actual / row.budget) * 100;
    const isGiving = givingNames.has(row.name);
    const color = isGiving ? (pct >= 95 ? COLORS.green : COLORS.warn) : pct <= 105 ? COLORS.teal : COLORS.warn;

    svg.append('text').attr('class', 'pva-name').attr('x', margin.left - 12).attr('y', margin.top + y + 14).attr('text-anchor', 'end').attr('fill', COLORS.ink).text(row.name);
    group.append('rect').attr('x', 0).attr('y', y).attr('height', 18).attr('rx', 4).attr('width', x(maxPct)).attr('fill', '#eef0f3');

    const bar = group.append('rect').attr('x', 0).attr('y', y).attr('height', 18).attr('rx', 4).attr('width', 0).attr('fill', color);
    bar.transition().duration(750).attr('width', x(pct));
    bar
      .on('mouseover', function (event) {
        d3.select(this).attr('opacity', 0.85);
        showTooltip(tooltip, `<strong>${row.name}</strong>Actual: ${fmtMoney(row.actual)}<br/>Budget: ${fmtMoney(row.budget)}<br/>${pct.toFixed(0)}% of plan`, event as MouseEvent);
      })
      .on('mousemove', (event) => moveTooltip(tooltip, event as MouseEvent))
      .on('mouseout', function () {
        d3.select(this).attr('opacity', 1);
        hideTooltip(tooltip);
      });

    group.append('line').attr('x1', x(100)).attr('x2', x(100)).attr('y1', y - 2).attr('y2', y + 20).attr('stroke', COLORS.ink).attr('stroke-width', 2);
    group.append('text').attr('x', x(maxPct) + 8).attr('y', y + 14).attr('font-size', 11).attr('fill', COLORS.ink).text(`${pct.toFixed(0)}%  (${fmtMoney(row.actual)} of ${fmtMoney(row.budget)})`);
  });
}

function renderDesignated(scope: ParentNode, data: DashboardData) {
  const items = Object.entries(data.designated_ytd).filter(([, value]) => value > 0).sort((a, b) => b[1] - a[1]);
  const wrap = d3.select(requireElement<HTMLDivElement>(scope, '#designated-cards')).html('');

  items.forEach(([name, amount]) => {
    wrap.append('div').attr('class', 'story-card').html(`<div class="lbl">${name}</div><div class="amt">${fmtMoney(amount)}</div><div class="note">${data.designated_notes[name] ?? ''}</div>`);
  });
}

function renderCumulativeNet(scope: ParentNode, data: DashboardData, tooltip: d3.Selection<HTMLDivElement, unknown, null, undefined>) {
  const cumulative: number[] = [];
  let running = 0;
  data.net_by_month.forEach((value) => {
    running += value;
    cumulative.push(running);
  });

  const svg = d3.select(requireElement<SVGSVGElement>(scope, '#cumulative-net'));
  svg.selectAll('*').remove();
  const width = 760;
  const height = 320;
  const margin = { top: 18, right: 24, bottom: 42, left: 64 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;
  const group = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

  const x = d3.scalePoint().domain(data.months).range([0, innerWidth]).padding(0.5);
  const min = Math.min(0, d3.min(cumulative) ?? 0);
  const max = Math.max(0, d3.max(cumulative) ?? 0);
  const padding = (max - min) * 0.25 || 1000;
  const y = d3.scaleLinear().domain([min - padding, max + padding]).range([innerHeight, 0]).nice();

  group.append('g').attr('class', 'grid').call(d3.axisLeft(y).ticks(5).tickSize(-innerWidth).tickFormat(() => '')).select('.domain')?.remove();
  group.append('line').attr('x1', 0).attr('x2', innerWidth).attr('y1', y(0)).attr('y2', y(0)).attr('stroke', COLORS.muted).attr('stroke-dasharray', '4 4').attr('opacity', 0.7);

  const points = data.months.map((month, index) => ({ month, value: cumulative[index] }));
  const areaUp = d3.area<{ month: string; value: number }>().x((datum) => pointValue(x, datum.month)).y0(y(0)).y1((datum) => y(Math.max(datum.value, 0))).curve(d3.curveMonotoneX);
  const areaDown = d3.area<{ month: string; value: number }>().x((datum) => pointValue(x, datum.month)).y0(y(0)).y1((datum) => y(Math.min(datum.value, 0))).curve(d3.curveMonotoneX);

  group.append('path').datum(points).attr('fill', COLORS.green).attr('opacity', 0.18).attr('d', areaUp);
  group.append('path').datum(points).attr('fill', COLORS.red).attr('opacity', 0.15).attr('d', areaDown);

  const line = d3.line<{ month: string; value: number }>().x((datum) => pointValue(x, datum.month)).y((datum) => y(datum.value)).curve(d3.curveMonotoneX);
  const path = group.append('path').datum(points).attr('fill', 'none').attr('stroke', COLORS.greenDark).attr('stroke-width', 2.4).attr('d', line);
  const node = path.node();
  if (node) {
    const length = node.getTotalLength();
    path.attr('stroke-dasharray', `${length} ${length}`).attr('stroke-dashoffset', length).transition().duration(800).attr('stroke-dashoffset', 0);
  }

  group
    .selectAll<SVGCircleElement, { month: string; value: number }>('.pt')
    .data(points)
    .enter()
    .append('circle')
    .attr('cx', (datum) => pointValue(x, datum.month))
    .attr('cy', (datum) => y(datum.value))
    .attr('r', 6)
    .attr('fill', 'white')
    .attr('stroke', COLORS.greenDark)
    .attr('stroke-width', 2)
    .on('mouseover', (event, datum) => showTooltip(tooltip, `<strong>Through ${datum.month}</strong>${datum.value >= 0 ? '+' : ''}${fmtMoney(datum.value)}`, event as MouseEvent))
    .on('mousemove', (event) => moveTooltip(tooltip, event as MouseEvent))
    .on('mouseout', () => hideTooltip(tooltip));

  group
    .selectAll<SVGTextElement, { month: string; value: number }>('.lbl')
    .data(points)
    .enter()
    .append('text')
    .attr('x', (datum) => pointValue(x, datum.month))
    .attr('y', (datum) => y(datum.value) + (datum.value >= 0 ? -12 : 18))
    .attr('text-anchor', 'middle')
    .attr('font-size', 11)
    .attr('font-weight', '700')
    .attr('fill', (datum) => (datum.value >= 0 ? COLORS.greenDark : COLORS.red))
    .text((datum) => `${datum.value >= 0 ? '+' : ''}${fmtMoney(datum.value)}`);

  group.append('g').attr('class', 'axis').attr('transform', `translate(0,${innerHeight})`).call(d3.axisBottom(x));
  group.append('g').attr('class', 'axis').call(d3.axisLeft(y).ticks(5).tickFormat((value) => fmtMoneyShort(Number(value))));
}

function renderYtdBar(scope: ParentNode, data: DashboardData, tooltip: d3.Selection<HTMLDivElement, unknown, null, undefined>) {
  const lookup = Object.fromEntries(data.plan_vs_actual.map((row) => [row.name, row.actual]));
  const bars = [
    { label: 'Tithes/\nOfferings', value: lookup['Tithes & Offerings'] ?? data.giving_breakdown['Tithes & Offerings'] ?? 0 },
    { label: 'Rental\nIncome', value: lookup['Rental Income'] ?? data.giving_breakdown['Rental Income'] ?? 0 },
    { label: 'Designated\nGifts', value: d3.sum(Object.values(data.designated_ytd)) },
    { label: 'Total\nSpending', value: -data.ytd_spending },
    { label: 'Net\nIncome', value: data.ytd_net },
  ];

  const svg = d3.select(requireElement<SVGSVGElement>(scope, '#ytd-bar'));
  svg.selectAll('*').remove();
  const width = 760;
  const height = 380;
  const margin = { top: 30, right: 24, bottom: 80, left: 72 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;
  const group = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

  const x = d3.scaleBand().domain(bars.map((bar) => bar.label)).range([0, innerWidth]).padding(0.35);
  const yMax = (d3.max(bars, (bar) => bar.value) ?? 0) * 1.25 || 1;
  const yMin = d3.min(bars, (bar) => bar.value) ?? 0;
  const yLower = yMin < 0 ? yMin * 1.15 : 0;
  const y = d3.scaleLinear().domain([yLower, yMax]).range([innerHeight, 0]).nice();

  group.append('g').attr('class', 'grid').call(d3.axisLeft(y).ticks(5).tickSize(-innerWidth).tickFormat(() => '')).select('.domain')?.remove();
  group.append('line').attr('x1', 0).attr('x2', innerWidth).attr('y1', y(0)).attr('y2', y(0)).attr('stroke', COLORS.muted).attr('stroke-dasharray', '4 4').attr('opacity', 0.6);

  const selection = group
    .selectAll<SVGRectElement, { label: string; value: number }>('.bar')
    .data(bars)
    .enter()
    .append('rect')
    .attr('x', (bar) => bandValue(x, bar.label))
    .attr('width', x.bandwidth())
    .attr('y', y(0))
    .attr('height', 0)
    .attr('rx', 5)
    .attr('fill', (bar, index) => {
      if (index === 3) return COLORS.teal;
      if (index === 4) return bar.value >= 0 ? COLORS.greenDark : COLORS.red;
      return COLORS.green;
    });

  selection
    .transition()
    .duration(750)
    .attr('y', (bar) => (bar.value >= 0 ? y(bar.value) : y(0)))
    .attr('height', (bar) => Math.abs(y(bar.value) - y(0)));

  selection
    .on('mouseover', function (event, bar) {
      d3.select(this).attr('opacity', 0.85);
      showTooltip(tooltip, `<strong>${bar.label.replace(/\n/g, ' ')}</strong>${fmtMoney(bar.value)}`, event as MouseEvent);
    })
    .on('mousemove', (event) => moveTooltip(tooltip, event as MouseEvent))
    .on('mouseout', function () {
      d3.select(this).attr('opacity', 1);
      hideTooltip(tooltip);
    });

  const maxAbs = d3.max(bars, (bar) => Math.abs(bar.value)) || 1;
  const minLabelY = maxAbs * 0.18;
  group
    .selectAll<SVGTextElement, { label: string; value: number }>('.val')
    .data(bars)
    .enter()
    .append('text')
    .attr('x', (bar) => bandValue(x, bar.label) + x.bandwidth() / 2)
    .attr('y', (bar) => y(Math.max(bar.value, minLabelY)) - 8)
    .attr('text-anchor', 'middle')
    .attr('font-size', 12)
    .attr('font-weight', '700')
    .attr('fill', (bar, index) => {
      if (bar.value < 0) return COLORS.red;
      if (index === 3) return COLORS.teal;
      if (index === 4) return COLORS.greenDark;
      return COLORS.greenDark;
    })
    .text((bar) => fmtMoney(bar.value));

  bars.forEach((bar) => {
    const lines = bar.label.split('\n');
    const centerX = bandValue(x, bar.label) + x.bandwidth() / 2;
    lines.forEach((lineText, lineIndex) => {
      group.append('text').attr('x', centerX).attr('y', innerHeight + 22 + lineIndex * 14).attr('text-anchor', 'middle').attr('font-size', 11).attr('fill', COLORS.ink).text(lineText);
    });
  });

  group.append('g').attr('class', 'axis').call(d3.axisLeft(y).ticks(5).tickFormat((value) => fmtMoneyShort(Number(value))));
}

function renderDollarBreakdown(scope: ParentNode, data: DashboardData, tooltip: d3.Selection<HTMLDivElement, unknown, null, undefined>) {
  const items = Object.entries(data.spending_by_category_ytd).filter(([, value]) => value > 0).sort((a, b) => b[1] - a[1]);
  const totalSpend = d3.sum(items, (entry) => entry[1]) || 1;
  const base = data.ytd_revenue > 0 ? data.ytd_revenue : totalSpend;
  const surplus = Math.max(0, base - totalSpend);

  const svg = d3.select(requireElement<SVGSVGElement>(scope, '#dollar-bar'));
  svg.selectAll('*').remove();
  const width = 760;
  const margin = { top: 30, right: 14, bottom: 14, left: 14 };
  const innerWidth = width - margin.left - margin.right;
  const barHeight = 38;
  const barY = margin.top + 14;

  svg.append('text').attr('x', margin.left).attr('y', margin.top + 4).attr('font-size', 22).attr('font-weight', 700).attr('fill', COLORS.ink).text('$1.00');
  svg.append('text').attr('x', margin.left + 70).attr('y', margin.top + 4).attr('font-size', 11).attr('fill', COLORS.muted).text('of giving received this year');

  const segments = items.map(([name, amount], index) => ({ name, amt: amount, cents: (amount / base) * 100, color: PALETTE[index % PALETTE.length] }));
  if (surplus > 0.005 * base) {
    segments.push({ name: 'Saved for future ministry', amt: surplus, cents: (surplus / base) * 100, color: '#cfd8e3' });
  }

  let cursor = 0;
  segments.forEach((segment) => {
    const widthValue = (segment.cents / 100) * innerWidth;
    const rect = svg.append('rect').attr('x', margin.left + cursor).attr('y', barY).attr('width', 0).attr('height', barHeight).attr('fill', segment.color).attr('stroke', 'white').attr('stroke-width', 1.5);
    rect.transition().duration(700).attr('width', widthValue);
    rect
      .on('mouseover', (event) => showTooltip(tooltip, `<strong>${segment.name}</strong>${segment.cents.toFixed(0)}¢ of every $1<br/>${fmtMoney(segment.amt)} year-to-date`, event as MouseEvent))
      .on('mousemove', (event) => moveTooltip(tooltip, event as MouseEvent))
      .on('mouseout', () => hideTooltip(tooltip));

    if (segment.cents >= 7) {
      svg
        .append('text')
        .attr('x', margin.left + cursor + widthValue / 2)
        .attr('y', barY + barHeight / 2 + 4)
        .attr('text-anchor', 'middle')
        .attr('font-size', 12)
        .attr('font-weight', 700)
        .attr('fill', segment.color === '#cfd8e3' ? COLORS.ink : 'white')
        .text(`${segment.cents.toFixed(0)}¢`);
    }

    cursor += widthValue;
  });

  const legend = d3.select(requireElement<HTMLDivElement>(scope, '#dollar-legend')).html('');
  segments.forEach((segment) => {
    legend
      .append('div')
      .style('display', 'flex')
      .style('align-items', 'center')
      .style('gap', '8px')
      .style('font-size', '12.5px')
      .style('color', COLORS.ink)
      .html(`<span style="width:12px;height:12px;border-radius:3px;background:${segment.color};display:inline-block;flex:none"></span><span>${segment.name}</span><span style="margin-left:auto;color:${COLORS.muted};font-variant-numeric:tabular-nums">${segment.cents.toFixed(0)}¢ · ${fmtMoney(segment.amt)}</span>`);
  });
}
