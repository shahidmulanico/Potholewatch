export default function Spinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-3 text-brand-muted">
      <div className="w-8 h-8 rounded-full border-2 border-brand-tintPurple border-t-brand-purple animate-spin" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
