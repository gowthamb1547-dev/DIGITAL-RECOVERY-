import { Link } from "react-router-dom";
import StatusBadge from "./StatusBadge";

const ItemCard = ({ item }) => {
  return (
    <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-lg border border-slate-200/50 p-6 card-hover group">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-bold text-slate-900 mb-1 group-hover:text-brand-600 transition-colors truncate">
            {item.name}
          </h3>
          {item.description && (
            <p className="text-sm text-slate-600 line-clamp-2 mb-3">
              {item.description}
            </p>
          )}
        </div>
        <StatusBadge status={item.status} />
      </div>
      
      <div className="flex items-center justify-between pt-4 border-t border-slate-100">
        <div className="text-xs text-slate-500">
          <svg className="w-4 h-4 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          {new Date(item.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
        </div>
        <Link
          to={`/items/${item.id}`}
          className="px-4 py-2 text-sm font-semibold text-white bg-gradient-primary rounded-lg hover:opacity-90 transition-all shadow-md hover:shadow-lg flex items-center gap-2 group/link"
        >
          View Details
          <svg className="w-4 h-4 group-hover/link:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </Link>
      </div>
    </div>
  );
};

export default ItemCard;
