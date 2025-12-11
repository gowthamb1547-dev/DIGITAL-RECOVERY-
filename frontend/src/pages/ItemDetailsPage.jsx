import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import QRCode from "qrcode.react";
import {
  downloadItemQr,
  fetchItemDetails,
  updateItemStatus,
} from "../api/items";
import Loader from "../components/Loader";
import StatusBadge from "../components/StatusBadge";
import MessageList from "../components/MessageList";
import { statusTransitions as transitions } from "../utils/status";

const ItemDetailsPage = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusTarget, setStatusTarget] = useState("");

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetchItemDetails(id);
        setData(res.data);
        setStatusTarget(res.data.item.status);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleStatusChange = async () => {
    if (!statusTarget || !data || statusTarget === data.item.status) return;
    try {
      await updateItemStatus(id, statusTarget);
      const res = await fetchItemDetails(id);
      setData(res.data);
      setStatusTarget(res.data.item.status);
    } catch (err) {
      const errorMsg = err.message || "Failed to update status. Please check if backend is running.";
      setError(errorMsg);
      console.error("Status update error:", err);
    }
  };

  const downloadQr = async () => {
    try {
      const res = await downloadItemQr(id);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${data.item.name}_qr.png`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      const errorMsg = err.message || "Failed to download QR code. Please check if backend is running.";
      setError(errorMsg);
      console.error("QR download error:", err);
    }
  };

  const scanUrl = useMemo(() => {
    if (!data?.item?.qr_token) return "";
    const base = import.meta.env.VITE_FRONTEND_URL || window.location.origin;
    return `${base}/scan/${data.item.qr_token}`;
  }, [data?.item?.qr_token]);

  if (loading) return <Loader />;

  if (error)
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6">
          <p className="text-red-700 flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </p>
        </div>
      </div>
    );

  const { item, messages } = data;
  const nextStatuses = transitions[item.status] || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-2 text-slate-600 hover:text-brand-600 mb-6 transition-colors text-sm font-medium"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to Dashboard
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6 animate-fade-in">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl border border-slate-200/50 p-6 sm:p-8">
            <div className="flex items-start justify-between mb-6">
              <div className="flex-1">
                <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">{item.name}</h1>
                {item.description && (
                  <p className="text-slate-600 text-lg mb-4">{item.description}</p>
                )}
                <div className="flex items-center gap-4 flex-wrap">
                  <StatusBadge status={item.status} />
                  <div className="text-sm text-slate-500">
                    <span className="font-medium">Token:</span>{" "}
                    <span className="font-mono text-xs bg-slate-100 px-2 py-1 rounded">{item.qr_token}</span>
                  </div>
                </div>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            <div className="border-t border-slate-200 pt-6">
              <label className="block text-sm font-medium text-slate-700 mb-3">
                Update Status
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <select
                  className="flex-1 px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all bg-white"
                  value={statusTarget}
                  onChange={(e) => setStatusTarget(e.target.value)}
                >
                  <option value={item.status}>{item.status.replace('_', ' ')}</option>
                  {nextStatuses.map((s) => (
                    <option key={s} value={s}>
                      {s.replace('_', ' ')}
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleStatusChange}
                  disabled={statusTarget === item.status}
                  className="px-6 py-3 bg-gradient-primary text-white font-semibold rounded-xl hover:opacity-90 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                >
                  Update
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl border border-slate-200/50 p-6 sm:p-8">
            <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
              <svg className="w-6 h-6 text-brand-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              History
            </h3>
            <div className="space-y-4">
              {item.history
                .slice()
                .reverse()
                .map((h, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200"
                  >
                    <div className="w-2 h-2 bg-brand-500 rounded-full mt-2 flex-shrink-0"></div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900">{h.action}</p>
                      {h.note && <p className="text-xs text-slate-600 mt-1">{h.note}</p>}
                      <p className="text-xs text-slate-500 mt-2">
                        {new Date(h.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              {item.history.length === 0 && (
                <p className="text-sm text-slate-500 text-center py-8">No history yet</p>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl border border-slate-200/50 p-6 sticky top-24">
            <div className="flex flex-col items-center gap-4 mb-6">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <QRCode value={scanUrl} size={180} level="H" />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-slate-900 mb-1">Scan to Report</p>
                <p className="text-xs text-slate-500">Share this QR code for recovery</p>
              </div>
            </div>
            <div className="space-y-3">
              <button
                onClick={downloadQr}
                className="w-full px-4 py-3 bg-gradient-primary text-white font-semibold rounded-xl hover:opacity-90 transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Download QR Code
              </button>
              <a
                href={scanUrl}
                target="_blank"
                rel="noreferrer"
                className="block w-full px-4 py-3 text-center text-sm font-semibold text-brand-600 hover:text-brand-700 hover:bg-brand-50 rounded-xl transition-colors border border-brand-200"
              >
                Open Public Page
              </a>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl border border-slate-200/50 p-6 sm:p-8">
            <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
              <svg className="w-6 h-6 text-brand-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
              Messages ({messages.length})
            </h3>
            <MessageList messages={messages} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ItemDetailsPage;
