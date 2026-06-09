import { useEffect, useRef, useState } from 'react';
import { DashboardData } from '../../types/finance';
import { exportDashboardHtml } from './exportDashboard';
import { renderDashboard } from './renderDashboard';

export interface DashboardProps {
  data: DashboardData;
  onReset: () => void;
}

export function Dashboard({ data, onReset }: DashboardProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    if (rootRef.current) {
      renderDashboard(rootRef.current, data);
    }
  }, [data]);

  const handleExport = async () => {
    try {
      setExportError(null);
      await exportDashboardHtml(data);
    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'Export failed.');
    }
  };

  return (
    <div className="dashboard-page" ref={rootRef}>
      <header>
        <h1>South Metro Vineyard Church — Monthly Dashboard</h1>
        <p id="period-line">Loading…</p>
        <div className="meta">
          <span>Interactive D3 view</span>
          <span>·</span>
          <button type="button" onClick={handleExport}>Export dashboard.html</button>
          <span>·</span>
          <button type="button" onClick={onReset}>Upload new files</button>
        </div>
        {exportError && <div className="meta" style={{ color: 'var(--red)' }}>{exportError}</div>}
      </header>

      <main>
        <div className="section-title">1 · This Month &amp; Year-to-Date</div>
        <div className="row cols-2">
          <div className="card" id="card-month"></div>
          <div className="card" id="card-ytd"></div>
        </div>

        <div className="section-title">2 &amp; 3 · Where the Money Came From and Went</div>
        <div className="row cols-2">
          <div className="card">
            <div className="head"><h2 id="giving-title">Where Giving Came From</h2><span className="pill this">This month</span></div>
            <div className="sub" id="giving-sub"></div>
            <div className="donut-wrap">
              <svg id="giving-donut" viewBox="0 0 280 240"></svg>
              <div id="giving-legend"></div>
            </div>
          </div>
          <div className="card">
            <div className="head"><h2 id="spending-title">Where the Money Went</h2><span className="pill this">This month</span></div>
            <div className="sub" id="spending-sub"></div>
            <div className="donut-wrap">
              <svg id="spending-donut" viewBox="0 0 280 240"></svg>
              <div id="spending-legend"></div>
            </div>
          </div>
        </div>

        <div className="section-title">4 · Money In &amp; Out Each Month</div>
        <div className="row">
          <div className="card">
            <div className="head"><h2>Monthly Trend</h2><span className="pill ytd">Year-to-date · by month</span></div>
            <div className="sub">Giving (green) vs. spending (teal) for each month so far in FY26.</div>
            <svg id="trend-bars" viewBox="0 0 760 320" preserveAspectRatio="xMidYMid meet"></svg>
          </div>
        </div>

        <div className="section-title">5 · Plan vs. Actual</div>
        <div className="row">
          <div className="card">
            <div className="head"><h2>How are we tracking against the budget?</h2><span className="pill ytd">Year-to-date</span></div>
            <div className="sub">Bar = actual so far. Vertical line = year-to-date budget target.</div>
            <svg id="pva-bars" viewBox="0 0 760 380" preserveAspectRatio="xMidYMid meet"></svg>
          </div>
        </div>

        <div className="section-title">6 · Designated Giving Highlights</div>
        <div className="row">
          <div className="card">
            <div className="head"><h2>Gifts for specific causes</h2><span className="pill ytd">Year-to-date</span></div>
            <div className="sub">Money the church family designated for specific ministries.</div>
            <div className="row cols-3" id="designated-cards" style={{ marginTop: '14px', marginBottom: 0 }}></div>
          </div>
        </div>

        <div className="section-title">7 · FY26 Surplus / Shortfall — Added Up Month by Month</div>
        <div className="row">
          <div className="card">
            <div className="head"><h2>Adding each month together</h2><span className="pill ytd">Year-to-date · FY26 only</span></div>
            <div className="sub">FY26 giving minus FY26 spending, added up month by month.</div>
            <svg id="cumulative-net" viewBox="0 0 760 320" preserveAspectRatio="xMidYMid meet"></svg>
            <div className="footnote">This shows the FY26 operating result only — not the church&apos;s bank balance or savings from prior years.</div>
          </div>
        </div>

        <div className="section-title">9 · YTD Revenue &amp; Net Income</div>
        <div className="row">
          <div className="card">
            <div className="head"><h2>Year-to-Date Key Figures</h2><span className="pill ytd">Year-to-date</span></div>
            <div className="sub">How the major revenue streams and bottom line compare so far this year.</div>
            <svg id="ytd-bar" viewBox="0 0 760 380" preserveAspectRatio="xMidYMid meet"></svg>
          </div>
        </div>

        <div className="section-title">10 · For Every $1 Given</div>
        <div className="row">
          <div className="card">
            <div className="head"><h2>Where every dollar of giving went</h2><span className="pill ytd">Year-to-date</span></div>
            <div className="sub">Of every $1 the church received this year, this is how it was used.</div>
            <svg id="dollar-bar" viewBox="0 0 760 110" preserveAspectRatio="xMidYMid meet"></svg>
            <div id="dollar-legend" style={{ marginTop: '8px', display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '6px 14px' }}></div>
            <div className="footnote">Includes ALL giving — tithes &amp; offerings, partner ministry support, and designated gifts. Cents that don&apos;t add up to $1.00 are kept as surplus for future ministry.</div>
          </div>
        </div>
      </main>

      <div className="tooltip" id="tooltip"></div>
    </div>
  );
}
