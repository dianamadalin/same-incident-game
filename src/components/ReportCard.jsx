import { Highlighted } from './Highlighted.jsx';

export function ReportCard({ kicker, published, text, highlight, active, tone = 'tide', large = false }) {
  const border = tone === 'rust' ? 'border-rust' : 'border-tide';
  return (
    <article className={`rounded-2xl border-t-4 bg-card text-ink shadow-sheet ${border} ${large ? 'p-5' : 'p-4'}`}>
      <div className="flex items-start justify-between gap-3">
        <h2 className={`font-semibold uppercase tracking-[0.16em] text-tide ${large ? 'text-sm' : 'text-[11px]'}`}>
          {kicker}
        </h2>
        <p className="text-right leading-none">
          <span className={`block font-bold uppercase tracking-[0.16em] text-rust ${large ? 'text-xs' : 'text-[10px]'}`}>
            Published
          </span>
          <span className={`mt-1 block font-semibold ${large ? 'text-xl' : 'text-base'}`}>{published}</span>
        </p>
      </div>
      <p className={`mt-3 ${large ? 'text-2xl leading-snug' : 'text-[15px] leading-snug'}`}>
        <Highlighted text={text} phrase={highlight} active={active} />
      </p>
    </article>
  );
}
