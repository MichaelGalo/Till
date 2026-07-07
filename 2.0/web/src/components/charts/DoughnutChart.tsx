"use client";

import { useEffect, useRef } from "react";
import type { ChartData, ChartOptions } from "chart.js";
import { Chart } from "./registry";

interface DoughnutChartProps {
  data: ChartData<"doughnut">;
  options?: ChartOptions<"doughnut">;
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

export function DoughnutChart({ data, options }: DoughnutChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart<"doughnut"> | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    chartRef.current = new Chart(ctx, {
      type: "doughnut",
      data,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "60%",
        plugins: {
          legend: {
            position: "right",
            labels: { usePointStyle: true, pointStyleWidth: 8, padding: 14, font: { size: 11 } },
          },
          tooltip: { ...DARK_TOOLTIP },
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
    if (options) chart.options = { ...chart.options, ...options } as ChartOptions<"doughnut">;
    chart.update("none");
  }, [data, options]);

  return <canvas ref={canvasRef} style={{ width: "100%", height: "100%" }} />;
}
