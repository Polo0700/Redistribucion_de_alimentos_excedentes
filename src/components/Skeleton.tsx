type SkeletonProps = {
  className?: string
}

export function Skeleton({ className = '' }: SkeletonProps) {
  return <div className={`animate-pulse rounded-md bg-stone-200 ${className}`} aria-hidden="true" />
}

type StateBlockProps = {
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
}

export function StateBlock({ title, description, actionLabel, onAction }: StateBlockProps) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-10 text-center">
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
      <p className="mt-2 text-sm text-gray-500">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}
