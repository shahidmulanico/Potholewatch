export default function StatusBadge({ status }) {
  const styles = {
    Reported: 'bg-red-50 text-red-700 border-red-200',
    'In progress': 'bg-orange-50 text-orange-700 border-orange-200',
    Fixed: 'bg-green-50 text-green-700 border-green-200',
  };
  const dotColors = {
    Reported: '#E53935',
    'In progress': '#F57C00',
    Fixed: '#16A34A',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
        styles[status] || 'bg-gray-50 text-gray-700 border-gray-200'
      }`}
    >
      <span
        className="w-1.5 h-1.5 rounded-full"
        style={{ backgroundColor: dotColors[status] || '#6B7280' }}
      />
      {status}
    </span>
  );
}
