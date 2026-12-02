export default function StatCard({ icon: Icon, label, value, accent = 'text-brand-400' }) {
  return (
    <div className="card p-5 flex items-center gap-4">
      {Icon && (
        <div className={`h-12 w-12 rounded-lg bg-surface-700/60 flex items-center justify-center ${accent}`}>
          <Icon size={22} />
        </div>
      )}
      <div>
        <p className="text-2xl font-semibold text-slate-100">{value}</p>
        <p className="text-sm text-slate-400">{label}</p>
      </div>
    </div>
  );
}
