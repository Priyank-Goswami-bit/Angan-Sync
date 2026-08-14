const StatusCard = ({ title, value, tone }) => {
  const colors = {
    red: 'bg-red-100 text-red-700',
    yellow: 'bg-amber-100 text-amber-700',
    green: 'bg-emerald-100 text-emerald-700',
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="text-sm text-slate-500">{title}</div>
      <div className={`mt-2 inline-flex rounded-full px-3 py-1 text-sm font-semibold ${colors[tone]}`}>{value}</div>
    </div>
  );
};

export default StatusCard;
