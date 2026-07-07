"use client";

import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  TimeScale,
  DoughnutController,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";

Chart.register(
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  TimeScale,
  DoughnutController,
  ArcElement,
  Tooltip,
  Legend,
  Filler
);

/* Shared dark-theme defaults applied to all charts */
Chart.defaults.color = "#7a839a";
Chart.defaults.borderColor = "#191929";
Chart.defaults.font.family = "inherit";

export { Chart };
