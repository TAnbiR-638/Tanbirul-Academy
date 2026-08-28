import type { Progress } from '@/lib/types';

/**
 * The progress bar every learner-facing view shares. It renders the percentage
 * the backend computed - the component never does its own arithmetic, so the bar
 * and the stored data cannot disagree.
 */
export function ProgressBar({
  progress,
  showLabel = true,
  size = 'md',
}: {
  progress: Progress;
  showLabel?: boolean;
  size?: 'sm' | 'md';
}) {
  const height = size === 'sm' ? 'h-1.5' : 'h-2.5';

  return (
    <div>
      {showLabel ? (
        <div className="mb-1.5 flex items-baseline justify-between text-xs text-slate-600">
          <span>
            {progress.completed} of {progress.total} lessons complete
          </span>
          <span className="font-semibold text-slate-900">{progress.percentage}%</span>
        </div>
      ) : null}

      <div
        className={`w-full overflow-hidden rounded-full bg-slate-200 ${height}`}
        role="progressbar"
        aria-valuenow={progress.percentage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Course progress"
      >
        <div
          className={`${height} rounded-full bg-brand-600 transition-[width] duration-300`}
          style={{ width: `${progress.percentage}%` }}
        />
      </div>
    </div>
  );
}
