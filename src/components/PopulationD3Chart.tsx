import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { PopulationForecastResults, PopulationMethodId } from '../types/engineering';

interface PopulationD3ChartProps {
  results: PopulationForecastResults;
  selectedMethod: PopulationMethodId;
  visibleMethods: Record<PopulationMethodId, boolean>;
  methodColors: Record<PopulationMethodId, string>;
  methodOrder: PopulationMethodId[];
  isDarkMode: boolean;
}

interface HoverPoint {
  year: number;
  xPx: number;
  yPx: number;
  isHistorical: boolean;
  values: {
    methodId: PopulationMethodId;
    label: string;
    color: string;
    population: number;
    isSelected: boolean;
  }[];
}

function formatAxisPop(val: number): string {
  if (val >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(1)}B`;
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(val >= 100_000_000 ? 0 : 1)}M`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(0)}k`;
  return Math.round(val).toString();
}

function formatExactPop(val: number): string {
  if (val >= 1_000_000) {
    return `${(val / 1_000_000).toFixed(2)}M (${Math.round(val).toLocaleString()})`;
  }
  return Math.round(val).toLocaleString();
}

export const PopulationD3Chart: React.FC<PopulationD3ChartProps> = ({
  results,
  selectedMethod,
  visibleMethods,
  methodColors,
  methodOrder,
  isDarkMode
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number }>({
    width: 640,
    height: 310
  });
  const [hoverPoint, setHoverPoint] = useState<HoverPoint | null>(null);

  // Responsive container observer
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        setDimensions({
          width: Math.max(280, Math.floor(rect.width)),
          height: 310
        });
      }
    };

    updateSize();
    const observer = new ResizeObserver(() => updateSize());
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const { width, height } = dimensions;
    const margin = { top: 24, right: 24, bottom: 36, left: 56 };
    const innerWidth = Math.max(100, width - margin.left - margin.right);
    const innerHeight = Math.max(100, height - margin.top - margin.bottom);

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const activeMethods = methodOrder.filter(m => visibleMethods[m]);
    const fallbackMethods: PopulationMethodId[] =
      activeMethods.length > 0 ? activeMethods : [selectedMethod];

    const allPoints = fallbackMethods.flatMap(m => results.methods[m].timeline);
    const minYear = results.firstYear;
    const maxYear = results.targetYear;
    const minPop = d3.min(allPoints, d => d.population) ?? 0;
    const maxPop = d3.max(allPoints, d => d.population) ?? 100;

    const yBottom = minPop > 0 ? Math.max(0, minPop * 0.85) : 0;
    const yTop = maxPop * 1.08;

    const xScale = d3
      .scaleLinear()
      .domain([minYear, maxYear])
      .range([0, innerWidth]);

    const yScale = d3
      .scaleLinear()
      .domain([yBottom, yTop])
      .nice(5)
      .range([innerHeight, 0]);

    const defs = svg.append('defs');

    // Subtle area gradient for the active selected method
    const selectedColor = methodColors[selectedMethod] || '#0ea5e9';
    const areaGrad = defs
      .append('linearGradient')
      .attr('id', 'selected-forecast-area-grad')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');
    areaGrad
      .append('stop')
      .attr('offset', '0%')
      .attr('stop-color', selectedColor)
      .attr('stop-opacity', isDarkMode ? 0.24 : 0.16);
    areaGrad
      .append('stop')
      .attr('offset', '100%')
      .attr('stop-color', selectedColor)
      .attr('stop-opacity', 0.01);

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const gridColor = isDarkMode ? 'rgba(51, 65, 85, 0.45)' : 'rgba(226, 232, 240, 0.9)';
    const axisTextColor = isDarkMode ? '#94a3b8' : '#64748b';
    const borderColor = isDarkMode ? '#334155' : '#cbd5e1';

    // Forecast horizon shaded region
    const baseX = xScale(results.baseYear);
    if (baseX >= 0 && baseX <= innerWidth) {
      g.append('rect')
        .attr('x', baseX)
        .attr('y', 0)
        .attr('width', Math.max(0, innerWidth - baseX))
        .attr('height', innerHeight)
        .attr('fill', isDarkMode ? 'rgba(14, 165, 233, 0.05)' : 'rgba(14, 165, 233, 0.04)');
    }

    // Horizontal Y gridlines
    const yAxisGrid = d3
      .axisLeft(yScale)
      .ticks(5)
      .tickSize(-innerWidth)
      .tickFormat(() => '');

    g.append('g')
      .attr('class', 'grid-y')
      .call(yAxisGrid)
      .call(sel => sel.select('.domain').remove())
      .call(sel =>
        sel
          .selectAll('line')
          .attr('stroke', gridColor)
          .attr('stroke-dasharray', '3,3')
      );

    // X Axis
    const xTicksCount = width < 440 ? 5 : 8;
    const xAxis = d3
      .axisBottom(xScale)
      .ticks(xTicksCount)
      .tickFormat(d => String(Math.round(Number(d))));

    g.append('g')
      .attr('transform', `translate(0,${innerHeight})`)
      .call(xAxis)
      .call(sel => sel.select('.domain').attr('stroke', borderColor))
      .call(sel => sel.selectAll('line').attr('stroke', borderColor))
      .call(sel =>
        sel
          .selectAll('text')
          .attr('fill', axisTextColor)
          .style('font-size', '11px')
          .style('font-family', 'JetBrains Mono, monospace')
      );

    // Y Axis
    const yAxis = d3
      .axisLeft(yScale)
      .ticks(5)
      .tickFormat(d => formatAxisPop(Number(d)));

    g.append('g')
      .call(yAxis)
      .call(sel => sel.select('.domain').remove())
      .call(sel => sel.selectAll('line').remove())
      .call(sel =>
        sel
          .selectAll('text')
          .attr('fill', axisTextColor)
          .style('font-size', '11px')
          .style('font-family', 'JetBrains Mono, monospace')
      );

    // Vertical divider at baseYear (end of historical consensus, start of forecast)
    if (baseX > 0 && baseX < innerWidth) {
      g.append('line')
        .attr('x1', baseX)
        .attr('x2', baseX)
        .attr('y1', 0)
        .attr('y2', innerHeight)
        .attr('stroke', isDarkMode ? '#38bdf8' : '#0284c7')
        .attr('stroke-width', 1.25)
        .attr('stroke-dasharray', '4,4')
        .attr('opacity', 0.75);

      g.append('text')
        .attr('x', Math.max(4, baseX - 6))
        .attr('y', -8)
        .attr('text-anchor', 'end')
        .attr('fill', axisTextColor)
        .style('font-size', '10px')
        .style('font-weight', '600')
        .text(`Observed (≤${results.baseYear})`);

      g.append('text')
        .attr('x', Math.min(innerWidth - 4, baseX + 6))
        .attr('y', -8)
        .attr('text-anchor', 'start')
        .attr('fill', isDarkMode ? '#38bdf8' : '#0284c7')
        .style('font-size', '10px')
        .style('font-weight', '700')
        .text(`Forecast (${results.baseYear}–${results.targetYear})`);
    }

    const lineGenerator = d3
      .line<{ year: number; population: number }>()
      .x(d => xScale(d.year))
      .y(d => yScale(d.population))
      .curve(d3.curveMonotoneX);

    // Area fill for active selected forecast horizon (from baseYear to targetYear)
    const selectedTimeline = results.methods[selectedMethod].timeline;
    const selectedFutureSegment = selectedTimeline.filter(pt => pt.year >= results.baseYear);
    if (selectedFutureSegment.length >= 2) {
      const areaGen = d3
        .area<{ year: number; population: number }>()
        .x(d => xScale(d.year))
        .y0(innerHeight)
        .y1(d => yScale(d.population))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(selectedFutureSegment)
        .attr('fill', 'url(#selected-forecast-area-grad)')
        .attr('d', areaGen);
    }

    // Draw forecast curves (projected segment from baseYear -> targetYear)
    // Draw non-selected methods first, selected method on top
    const orderedRender = [
      ...fallbackMethods.filter(m => m !== selectedMethod),
      ...(fallbackMethods.includes(selectedMethod) ? [selectedMethod] : [])
    ];

    for (const mId of orderedRender) {
      const methodRes = results.methods[mId];
      const isSelected = mId === selectedMethod;
      const color = methodColors[mId] || '#0ea5e9';
      const futureSegment = methodRes.timeline.filter(pt => pt.year >= results.baseYear);

      g.append('path')
        .datum(futureSegment)
        .attr('fill', 'none')
        .attr('stroke', color)
        .attr('stroke-width', isSelected ? 3 : 2)
        .attr('stroke-dasharray', isSelected ? 'none' : '5,4')
        .attr('stroke-linecap', 'round')
        .attr('opacity', isSelected ? 1 : 0.85)
        .attr('d', lineGenerator);

      // End point dot at targetYear
      const endPt = futureSegment[futureSegment.length - 1];
      if (endPt) {
        g.append('circle')
          .attr('cx', xScale(endPt.year))
          .attr('cy', yScale(endPt.population))
          .attr('r', isSelected ? 5 : 3.5)
          .attr('fill', color)
          .attr('stroke', isDarkMode ? '#0f172a' : '#ffffff')
          .attr('stroke-width', 1.5);
      }
    }

    // Draw historical observed consensus line & markers cleanly on top of historical span
    const historicalPoints = results.methods[selectedMethod].timeline.filter(
      pt => pt.year <= results.baseYear
    );
    const historicalColor = isDarkMode ? '#e2e8f0' : '#0f172a';

    if (historicalPoints.length >= 2) {
      g.append('path')
        .datum(historicalPoints)
        .attr('fill', 'none')
        .attr('stroke', historicalColor)
        .attr('stroke-width', 2.75)
        .attr('stroke-linecap', 'round')
        .attr('d', lineGenerator);
    }

    g.selectAll('.hist-dot')
      .data(historicalPoints)
      .enter()
      .append('circle')
      .attr('class', 'hist-dot')
      .attr('cx', d => xScale(d.year))
      .attr('cy', d => yScale(d.population))
      .attr('r', d => (d.year === results.baseYear ? 5 : 3.5))
      .attr('fill', d =>
        d.year === results.baseYear ? selectedColor : isDarkMode ? '#0f172a' : '#ffffff'
      )
      .attr('stroke', d => (d.year === results.baseYear ? (isDarkMode ? '#0f172a' : '#ffffff') : historicalColor))
      .attr('stroke-width', 2);

    // Crosshair group (updated dynamically on hover)
    const crosshairGroup = g.append('g').style('display', 'none');

    const crosshairLine = crosshairGroup
      .append('line')
      .attr('y1', 0)
      .attr('y2', innerHeight)
      .attr('stroke', isDarkMode ? '#94a3b8' : '#475569')
      .attr('stroke-width', 1)
      .attr('stroke-dasharray', '3,3');

    const timelineYears = results.methods[selectedMethod].timeline.map(t => t.year);

    // Interactive transparent overlay for hover tracking
    g.append('rect')
      .attr('width', innerWidth)
      .attr('height', innerHeight)
      .attr('fill', 'transparent')
      .style('cursor', 'crosshair')
      .on('mousemove', event => {
        const [mouseX] = d3.pointer(event);
        const hoveredYearFloat = xScale.invert(mouseX);

        // Snap to closest point in timelineYears
        let nearestYear = timelineYears[0];
        let minDist = Math.abs(hoveredYearFloat - nearestYear);
        for (const yr of timelineYears) {
          const dist = Math.abs(hoveredYearFloat - yr);
          if (dist < minDist) {
            minDist = dist;
            nearestYear = yr;
          }
        }

        const xPos = xScale(nearestYear);
        crosshairGroup.style('display', null);
        crosshairLine.attr('x1', xPos).attr('x2', xPos);

        // Remove old hover dots and draw fresh ones
        crosshairGroup.selectAll('.hover-dot').remove();

        const isHist = nearestYear <= results.baseYear;
        const values = fallbackMethods
          .map(mId => {
            const pt = results.methods[mId].timeline.find(t => t.year === nearestYear);
            const pop = pt ? pt.population : 0;
            return {
              methodId: mId,
              label: results.methods[mId].shortLabel,
              color: methodColors[mId],
              population: pop,
              isSelected: mId === selectedMethod
            };
          })
          .sort((a, b) => b.population - a.population);

        if (isHist) {
          const histPt = historicalPoints.find(p => p.year === nearestYear);
          if (histPt) {
            crosshairGroup
              .append('circle')
              .attr('class', 'hover-dot')
              .attr('cx', xPos)
              .attr('cy', yScale(histPt.population))
              .attr('r', 5.5)
              .attr('fill', historicalColor)
              .attr('stroke', isDarkMode ? '#0f172a' : '#ffffff')
              .attr('stroke-width', 2);
          }
        } else {
          for (const v of values) {
            crosshairGroup
              .append('circle')
              .attr('class', 'hover-dot')
              .attr('cx', xPos)
              .attr('cy', yScale(v.population))
              .attr('r', v.isSelected ? 5.5 : 4)
              .attr('fill', v.color)
              .attr('stroke', isDarkMode ? '#0f172a' : '#ffffff')
              .attr('stroke-width', 1.5);
          }
        }

        const primaryPop =
          results.methods[selectedMethod].timeline.find(t => t.year === nearestYear)
            ?.population ?? 0;

        setHoverPoint({
          year: nearestYear,
          xPx: margin.left + xPos,
          yPx: margin.top + yScale(primaryPop),
          isHistorical: isHist,
          values
        });
      })
      .on('mouseleave', () => {
        crosshairGroup.style('display', 'none');
        setHoverPoint(null);
      });
  }, [dimensions, results, selectedMethod, visibleMethods, methodColors, methodOrder, isDarkMode]);

  return (
    <div ref={containerRef} className="relative w-full h-[310px] select-none">
      <svg
        ref={svgRef}
        width={dimensions.width}
        height={dimensions.height}
        className="overflow-visible block"
        role="img"
        aria-label={`D3 population trajectory chart from ${results.firstYear} to ${results.targetYear}`}
      />

      {/* Interactive D3 Hover Tooltip */}
      {hoverPoint && (
        <div
          className="pointer-events-none absolute top-7 z-20 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm shadow-lg px-3 py-2 text-xs min-w-[215px]"
          style={{
            left:
              hoverPoint.xPx > dimensions.width * 0.56
                ? Math.max(8, hoverPoint.xPx - 230)
                : Math.min(dimensions.width - 225, hoverPoint.xPx + 14)
          }}
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-1 mb-1.5">
            <span className="font-mono font-extrabold tabular-nums text-slate-900 dark:text-white">
              Year {hoverPoint.year}
            </span>
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
              {hoverPoint.isHistorical ? 'Observed Record' : 'Forecast'}
            </span>
          </div>

          {hoverPoint.isHistorical ? (
            <div className="flex items-center justify-between gap-2 text-slate-800 dark:text-slate-200">
              <span className="font-medium">Consensus Record</span>
              <span className="font-mono font-bold tabular-nums">
                {formatExactPop(hoverPoint.values[0]?.population ?? 0)}
              </span>
            </div>
          ) : (
            <div className="space-y-1">
              {hoverPoint.values.map(v => (
                <div
                  key={v.methodId}
                  className={`flex items-center justify-between gap-3 ${
                    v.isSelected
                      ? 'font-bold text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: v.color }}
                    />
                    <span className="truncate">{v.label}</span>
                  </div>
                  <span className="font-mono tabular-nums whitespace-nowrap">
                    {formatExactPop(v.population)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
