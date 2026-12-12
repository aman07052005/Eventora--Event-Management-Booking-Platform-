import React from 'react';

const chartColors = ['var(--chart-violet)', 'var(--chart-emerald)', 'var(--chart-amber)', 'var(--chart-sky)', 'var(--chart-rose)', 'var(--chart-slate)', 'var(--chart-green)', 'var(--chart-purple)'];

export function TrendChart({ data = [], dataKey, title, format = (value) => value.toLocaleString() }) {
    const width = 760; const height = 230; const pad = { left: 42, right: 16, top: 18, bottom: 36 };
    const values = data.map((item) => Number(item[dataKey] || 0));
    const max = Math.max(1, ...values);
    const points = values.map((value, index) => ({ x: pad.left + index * (width - pad.left - pad.right) / Math.max(1, values.length - 1), y: height - pad.bottom - (value / max) * (height - pad.top - pad.bottom), value }));
    const line = points.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' ');
    const area = points.length ? `${line} L ${points.at(-1).x} ${height - pad.bottom} L ${points[0].x} ${height - pad.bottom} Z` : '';
    const label = (value) => value.length > 10 ? `${value.slice(5, 10)}` : value;
    if (!data.length) return <div className="flex h-56 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-500">No records in this date range.</div>;
    return <div><p className="sr-only">{title}</p><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={title} className="h-56 w-full overflow-visible">
        <defs><linearGradient id={`fill-${dataKey}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--chart-violet)" stopOpacity=".22"/><stop offset="1" stopColor="var(--chart-violet)" stopOpacity="0"/></linearGradient></defs>
        {[0, 0.5, 1].map((fraction) => { const y = pad.top + fraction * (height - pad.top - pad.bottom); return <g key={fraction}><line x1={pad.left} x2={width - pad.right} y1={y} y2={y} stroke="var(--chart-grid)" strokeDasharray="4 5"/><text x={pad.left - 8} y={y + 4} textAnchor="end" fill="var(--chart-label)" fontSize="10">{format(max * (1 - fraction))}</text></g>; })}
        <path d={area} fill={`url(#fill-${dataKey})`} /><path d={line} fill="none" stroke="var(--chart-violet)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((point, index) => <circle key={`${data[index].date}-${index}`} cx={point.x} cy={point.y} r="4" fill="rgb(var(--surface-rgb))" stroke="var(--chart-violet)" strokeWidth="2"><title>{`${data[index].date}: ${format(point.value)}`}</title></circle>)}
        {[0, Math.floor((data.length - 1) / 2), data.length - 1].filter((value, index, values) => values.indexOf(value) === index).map((index) => <text key={index} x={points[index].x} y={height - 8} textAnchor={index === 0 ? 'start' : index === data.length - 1 ? 'end' : 'middle'} fill="var(--chart-label)" fontSize="10">{label(data[index].date)}</text>)}
    </svg></div>;
}

export function DonutChart({ data = [], title }) {
    const total = data.reduce((sum, item) => sum + Number(item.value || 0), 0);
    let cursor = 0;
    const stops = data.map((item, index) => {
        const start = cursor; cursor += total ? Number(item.value || 0) / total * 100 : 0;
        return `${chartColors[index % chartColors.length]} ${start}% ${cursor}%`;
    });
    return <div className="grid gap-5 sm:grid-cols-[150px_minmax(0,1fr)] sm:items-center"><div className="relative mx-auto h-36 w-36 rounded-full" role="img" aria-label={`${title}, ${total} total`} style={{ background: total ? `conic-gradient(${stops.join(', ')})` : 'rgb(var(--border-rgb))' }}><div className="absolute inset-4 flex flex-col items-center justify-center rounded-full bg-white"><strong className="text-2xl font-black text-slate-950">{total}</strong><span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{title}</span></div></div><ul className="space-y-2">{data.map((item, index) => <li key={item.name} className="flex items-center justify-between gap-3 text-sm"><span className="flex min-w-0 items-center gap-2 text-slate-600"><i className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: chartColors[index % chartColors.length] }} />{item.name}</span><strong className="text-slate-900">{item.value}</strong></li>)}</ul></div>;
}

export function BarList({ data = [], title = 'Records', valueKey = 'bookings', nameKey = 'name', format = (value) => value.toLocaleString() }) {
    const max = Math.max(1, ...data.map((item) => Number(item[valueKey] || 0)));
    if (!data.length) return <p className="py-8 text-center text-sm text-slate-500">No records in this date range.</p>;
    return <ul className="space-y-4" aria-label={title}>{data.slice(0, 8).map((item, index) => <li key={String(item._id || item[nameKey] || index)}><div className="mb-1.5 flex justify-between gap-3 text-sm"><span className="truncate font-semibold text-slate-700">{item[nameKey] || 'Uncategorized'}</span><span className="shrink-0 font-bold text-slate-900">{format(Number(item[valueKey] || 0))}</span></div><div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${Math.max(2, Number(item[valueKey] || 0) / max * 100)}%`, background: chartColors[index % chartColors.length] }} /></div></li>)}</ul>;
}
