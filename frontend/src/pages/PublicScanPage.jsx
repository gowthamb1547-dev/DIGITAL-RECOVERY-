import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { fetchPublicItem, sendPublicMessage } from "../api/public";

const PublicScanPage = () => {
  const { token } = useParams();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
      const res = await fetchPublicItem(token);
      setItem(res.data);
    } catch (err) {
      const errorMsg = err.message || "Failed to load item. Please check if backend is running.";
      setError(errorMsg);
      console.error("Error loading item:", err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [token]);

  const submit = async (e) => {
    e.preventDefault();
    setFeedback("");
    setError("");
    try {
      await sendPublicMessage(token, { message, contact });
      setFeedback("Message sent successfully! The owner will be notified.");
      setMessage("");
      setContact("");
    } catch (err) {
      const errorMsg = err.message || "Failed to send message. Please check if backend is running.";
      setError(errorMsg);
      console.error("Message send error:", err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4">
        <div className="text-center">
          <div className="inline-block w-16 h-16 border-4 border-brand-100 border-t-brand-600 rounded-full animate-spin mb-4"></div>
          <p className="text-slate-600">Loading item information...</p>
        </div>
      </div>
    );
  }

  if (error && !item) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl border border-red-200/50 p-8 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">Item Not Found</h2>
          <p className="text-slate-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] py-8 sm:py-12 px-4">
      <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
        <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl border border-slate-200/50 p-6 sm:p-8">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 bg-gradient-primary rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-1">{item.name}</h1>
              {item.description && (
                <p className="text-slate-600 text-sm sm:text-base">{item.description}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-slate-500">Status:</span>
            <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full font-semibold text-xs">
              {item.status.replace('_', ' ')}
            </span>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl border border-slate-200/50 p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-900 mb-2">Contact the Owner</h2>
            <p className="text-slate-600 text-sm sm:text-base">
              Found this item? Send a secure message to the owner. Your message is private and only the owner will see it.
            </p>
          </div>

          {feedback && (
            <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl animate-slide-up">
              <p className="text-sm text-emerald-700 flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {feedback}
              </p>
            </div>
          )}

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
              <p className="text-sm text-red-700 flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {error}
              </p>
            </div>
          )}

          <form className="space-y-5" onSubmit={submit}>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Your message *
              </label>
              <textarea
                className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all bg-white min-h-[120px] resize-none"
                placeholder="I found your item and would like to return it..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Contact information (optional)
              </label>
              <input
                type="text"
                className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all bg-white"
                placeholder="Email or phone number"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
              />
              <p className="text-xs text-slate-500 mt-1">So the owner can reach you</p>
            </div>
            <button
              type="submit"
              className="w-full py-3.5 bg-gradient-primary text-white font-semibold rounded-xl hover:opacity-90 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              Send Message
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PublicScanPage;
