"use client";

import { useEffect, useRef } from "react";
import type { ChartData, ChartOptions } from "chart.js";
import { Chart } from "./registry";

interface LineChartProps {
  data: ChartData<"line">;
  options?: ChartOptions<"line">;
}

const DARK_TOOLTIP = {
  backgroundColor: "#181824",
  borderColor: "#22223a",
  borderWidth: 1,
  titleColor: "#e4e6f0",
  bodyColor: "#7a839a",
  padding: 10,
  cornerRadius: 8,
};

export function LineChart({ data, options }: LineChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart<"line"> | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    chartRef.current = new Chart(ctx, {
      type: "line",
      data,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "top",
            labels: { usePointStyle: true, pointStyleWidth: 8, padding: 16, font: { size: 11 } },
          },
          tooltip: { ...DARK_TOOLTIP },
        },
        scales: {
          x: {
            grid: { color: "#191929" },
            ticks: { font: { size: 10 }, maxTicksLimit: 12 },
          },
          y: {
            grid: { color: "#191929" },
            ticks: { font: { size: 10 } },
          },
        },
        ...options,
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    chart.data = data;
    if (options) chart.options = { ...chart.options, ...options } as ChartOptions<"line">;
    chart.update("none");
  }, [data, options]);

  return <canvas ref={canvasRef} style={{ width: "100%", height: "100%" }} />;
}
