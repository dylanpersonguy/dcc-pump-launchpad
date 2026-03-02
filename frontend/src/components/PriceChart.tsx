"use client";
import { useEffect, useRef } from "react";
import { createChart, IChartApi, ISeriesApi, CandlestickData, Time } from "lightweight-charts";
import type { OHLCVBar } from "@/types";

interface Props {
  data: OHLCVBar[];
  height?: number;
}

export default function PriceChart({ data, height = 350 }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      height,
      layout: {
        background: { color: "#12122A" },
        textColor: "#636E72",
      },
      grid: {
        vertLines: { color: "#1E1E3F" },
        horzLines: { color: "#1E1E3F" },
      },
      crosshair: { mode: 0 },
      rightPriceScale: { borderColor: "#1E1E3F" },
      timeScale: { borderColor: "#1E1E3F", timeVisible: true },
    });

    const series = chart.addCandlestickSeries({
      upColor: "#00B894",
      downColor: "#E17055",
      borderUpColor: "#00B894",
      borderDownColor: "#E17055",
      wickUpColor: "#00B894",
      wickDownColor: "#E17055",
    });

    chartRef.current = chart;
    seriesRef.current = series;

    const handleResize = () => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth });
      }
    };
    window.addEventListener("resize", handleResize);
    handleResize();

    return () => {
      window.removeEventListener("resize", handleResize);
      chart.remove();
    };
  }, [height]);

  useEffect(() => {
    if (!seriesRef.current || !data.length) return;

    const mapped: CandlestickData[] = data.map((bar) => ({
      time: (new Date(bar.time).getTime() / 1000) as Time,
      open: bar.open,
      high: bar.high,
      low: bar.low,
      close: bar.close,
    }));

    seriesRef.current.setData(mapped);
    chartRef.current?.timeScale().fitContent();
  }, [data]);

  return (
    <div
      ref={containerRef}
      className="w-full overflow-hidden rounded-xl border border-dcc-border"
    />
  );
}
