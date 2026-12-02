export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-slate-400">
      <div className="h-10 w-10 rounded-full border-4 border-surface-700 border-t-brand-500 animate-spin mb-3" />
      <p className="text-sm">{label}</p>
    </div>
  );
}
