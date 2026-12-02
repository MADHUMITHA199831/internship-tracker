export default function SkeletonLoader({ rows = 5, className = '' }) {
  return (
    <div className={`space-y-3 ${className}`}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-10 rounded-lg bg-surface-700/50 animate-pulse" />
      ))}
    </div>
  );
}
