export const monthYear = (d: Date) => new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short' }).format(d);

/** Compact form for the résumé, e.g. "1 yr 6 mos". */
export function shortDuration(start: Date, end?: Date, current?: boolean) {
  const until = current || !end ? new Date() : end;
  const months = Math.max(1, Math.round((until.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 30.44)));
  const y = Math.floor(months / 12);
  const m = months % 12;
  return [y ? `${y} ${y === 1 ? 'yr' : 'yrs'}` : '', m ? `${m} ${m === 1 ? 'mo' : 'mos'}` : ''].filter(Boolean).join(' ');
}

export function duration(start: Date, end?: Date, current?: boolean) {
  const until = current || !end ? new Date() : end;
  const months = Math.max(1, Math.round((until.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 30.44)));
  const y = Math.floor(months / 12);
  const m = months % 12;
  const ys = y ? `${y} ${y === 1 ? 'year' : 'years'}` : '';
  const ms = m ? `${m} ${m === 1 ? 'month' : 'months'}` : '';
  return [ys, ms].filter(Boolean).join(', ');
}
