export function BarList({ items, suggestedId, compact = false, light = false }) {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  const peak = Math.max(...items.map((item) => item.count), 0);
  return (
    <div>
      {total === 0 ? (
        <p className={light ? 'text-white/70' : 'text-navy/70'}>No votes yet.</p>
      ) : (
        <ul className={compact ? 'space-y-2.5' : 'space-y-3.5'}>
          {items.map((item) => {
            const leading = item.count === peak && peak > 0;
            return (
              <li key={item.id}>
                <div className="mb-1 flex items-baseline justify-between gap-3">
                  <span className={`${compact ? 'text-sm' : 'text-base'} font-semibold ${light ? 'text-paper' : 'text-ink'}`}>
                    {item.label}
                    {item.id === suggestedId ? (
                      <span className={`ml-2 text-[10px] font-bold uppercase tracking-[0.14em] ${light ? 'text-[#ffe08a]' : 'text-tide'}`}>
                        Suggested
                      </span>
                    ) : null}
                  </span>
                  <span className={`tabular-nums ${compact ? 'text-sm' : 'text-base'} font-semibold ${light ? 'text-paper' : 'text-ink'}`}>
                    {item.count}
                    <span className={light ? 'text-white/60' : 'text-navy/50'}> · {item.percent}%</span>
                  </span>
                </div>
                <div className={`${compact ? 'h-2.5' : 'h-4'} overflow-hidden rounded-full ${light ? 'bg-white/10' : 'bg-navy/10'}`}>
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${item.percent}%`,
                      background: item.color,
                      opacity: leading ? 1 : 0.72,
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
