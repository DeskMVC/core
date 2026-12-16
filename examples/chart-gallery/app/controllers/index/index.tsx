import { navigate } from "@deskmvc/mvc";
import { useState } from "react";
import { BarChart, DoughnutChart, LineChart, PieChart } from "@deskmvc/ui-charts";
import type { ChartType, GalleryData } from "../../models/gallery.ts";

const colors = ["#8bb8ff", "#81c7a3", "#efc27b", "#d3a6ed"];

const links = [
  { label: "Dashboard", path: "/" },
  { label: "Line", path: "/?chart=line", chart: "line" },
  { label: "Bar", path: "/?chart=bar", chart: "bar" },
  { label: "Doughnut", path: "/?chart=doughnut", chart: "doughnut" },
  { label: "Pie", path: "/?chart=pie", chart: "pie" },
] as const;

export default function Index({ gallery, chart }: { gallery: GalleryData; chart?: ChartType }) {
  const [period, setPeriod] = useState(4);
  const weeks = gallery.weeks.slice(-period);
  const labels = weeks.map(week => week.date);
  const opened = weeks.map(week => week.opened);
  const resolved = weeks.map(week => week.resolved);

  const current = links.find(link => "chart" in link && link.chart === chart) ?? links[0];

  return <div className="gallery-shell">
    <aside className="gallery-sidebar">
      <p className="gallery-title">Chart Gallery</p>
      <nav aria-label="Gallery pages">
        {links.map(link => (
          <a key={link.path} href={link.path} aria-current={link === current ? "page" : undefined}
            onClick={event => {
              event.preventDefault();
              if (link !== current) navigate(link.path);
            }}>
            {link.label}
          </a>
        ))}
      </nav>
    </aside>

    <main className="gallery">
      <header className="gallery-header">
        <div>
          <h1>{chart ? `${current.label} chart` : "Dashboard"}</h1>
          <p>{chart === "pie" || chart === "doughnut" ? "May support tickets" : "Sample support tickets"}</p>
        </div>
        {(!chart || chart === "line" || chart === "bar") && <label className="period">
          Weekly range
          <select value={period} onChange={event => setPeriod(Number(event.currentTarget.value))}>
            <option value={4}>Last 4 weeks</option>
            <option value={8}>Last 8 weeks</option>
          </select>
        </label>}
      </header>

      <div className={chart ? "chart-grid chart-grid-single" : "chart-grid"}>
        {(!chart || chart === "line") && <section className="chart-card" aria-labelledby="volume-title">
          <h2 id="volume-title">Incoming tickets <span>Line</span></h2>
          <LineChart
            label="Tickets opened by week"
            description={weeks.map(week => `${week.date}: ${week.opened}`).join(" · ")}
            height={chart ? 310 : 192}
            data={{ labels, datasets: [{
              label: "Opened", data: opened, borderColor: colors[0], backgroundColor: colors[0], tension: 0.25,
            }] }}
            options={{ animation: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }}
          />
        </section>}

        {(!chart || chart === "bar") && <section className="chart-card" aria-labelledby="resolved-title">
          <h2 id="resolved-title">Tickets resolved <span>Bar</span></h2>
          <BarChart
            label="Tickets resolved by week"
            description={weeks.map(week => `${week.date}: ${week.resolved}`).join(" · ")}
            height={chart ? 310 : 192}
            data={{ labels, datasets: [{
              label: "Resolved", data: resolved, backgroundColor: colors[1], borderRadius: 4,
            }] }}
            options={{ animation: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }}
          />
        </section>}

        {(!chart || chart === "doughnut") && <section className="chart-card" aria-labelledby="channel-title">
          <h2 id="channel-title">Tickets by channel <span>Doughnut</span></h2>
          <DoughnutChart
            label="May tickets by channel"
            description={gallery.channels.map(channel => `${channel.name}: ${channel.tickets}`).join(" · ")}
            height={chart ? 310 : 192}
            data={{ labels: gallery.channels.map(channel => channel.name), datasets: [{
              data: gallery.channels.map(channel => channel.tickets), backgroundColor: colors, borderWidth: 0,
            }] }}
            options={{ animation: false, plugins: { legend: { position: "right" } } }}
          />
        </section>}

        {(!chart || chart === "pie") && <section className="chart-card" aria-labelledby="priority-title">
          <h2 id="priority-title">Tickets by priority <span>Pie</span></h2>
          <PieChart
            label="May tickets by priority"
            description={gallery.priorities.map(priority => `${priority.name}: ${priority.tickets}`).join(" · ")}
            height={chart ? 310 : 192}
            data={{ labels: gallery.priorities.map(priority => priority.name), datasets: [{
              data: gallery.priorities.map(priority => priority.tickets), backgroundColor: colors, borderWidth: 0,
            }] }}
            options={{ animation: false, plugins: { legend: { position: "right" } } }}
          />
        </section>}
      </div>
    </main>
  </div>;
}
