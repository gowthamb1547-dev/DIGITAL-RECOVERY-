const colors = {
  REGISTERED: "bg-slate-100 text-slate-700 border-slate-200",
  ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REPORTED_LOST: "bg-amber-50 text-amber-700 border-amber-200",
  FOUND: "bg-blue-50 text-blue-700 border-blue-200",
  VERIFIED: "bg-indigo-50 text-indigo-700 border-indigo-200",
  CLOSED: "bg-rose-50 text-rose-700 border-rose-200",
};

const StatusBadge = ({ status }) => {
  return (
    <span
      className={`px-3 py-1.5 text-xs font-semibold rounded-full border ${colors[status] || "bg-slate-100 text-slate-700 border-slate-200"}`}
    >
      {status.replace('_', ' ')}
    </span>
  );
};

export default StatusBadge;
