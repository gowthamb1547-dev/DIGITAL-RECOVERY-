import { useEffect, useState } from "react";
import { createItem, fetchItems } from "../api/items";
import ItemCard from "../components/ItemCard";
import Loader from "../components/Loader";
import { useAuth } from "../auth/AuthContext";

const DashboardPage = () => {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", description: "" });
  const [showForm, setShowForm] = useState(false);

  const loadItems = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchItems();
      setItems(res.data);
    } catch (err) {
      const errorMsg = err.message || "Failed to load items. Please check if backend is running.";
      setError(errorMsg);
      console.error("Error loading items:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setError("");
    try {
      await createItem(form);
      setForm({ name: "", description: "" });
      setShowForm(false);
      loadItems();
    } catch (err) {
      const errorMsg = err.message || "Failed to create item. Please check if backend is running.";
      setError(errorMsg);
      console.error("Create item error:", err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="mb-8 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-2">
              Welcome back, {user?.name?.split(' ')[0]}! 👋
            </h1>
            <p className="text-slate-600 text-sm sm:text-base">
              Manage your registered items and track their recovery status
            </p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-6 py-3 bg-gradient-primary text-white font-semibold rounded-xl hover:opacity-90 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 flex items-center gap-2 justify-center sm:justify-start"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            {showForm ? "Cancel" : "Add New Item"}
          </button>
        </div>

        {showForm && (
          <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl border border-slate-200/50 p-6 sm:p-8 mb-6 animate-slide-up">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Register New Item</h2>
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Item name *
                  </label>
                  <input
                    className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all bg-white"
                    placeholder="e.g., iPhone 14 Pro"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Description
                  </label>
                  <input
                    className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all bg-white"
                    placeholder="Optional description"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full sm:w-auto px-6 py-3 bg-gradient-primary text-white font-semibold rounded-xl hover:opacity-90 transition-all shadow-lg hover:shadow-xl"
              >
                Create Item
              </button>
            </form>
          </div>
        )}
      </div>

      {loading ? (
        <Loader />
      ) : (
        <>
          {items.length === 0 ? (
            <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl border border-slate-200/50 p-12 text-center animate-fade-in">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-slate-100 rounded-full mb-4">
                <svg className="w-10 h-10 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-slate-900 mb-2">No items yet</h3>
              <p className="text-slate-600 mb-6">Get started by registering your first item</p>
              <button
                onClick={() => setShowForm(true)}
                className="px-6 py-3 bg-gradient-primary text-white font-semibold rounded-xl hover:opacity-90 transition-all shadow-lg"
              >
                Add Your First Item
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
              {items.map((item, index) => (
                <div key={item.id} style={{ animationDelay: `${index * 0.1}s` }} className="animate-slide-up">
                  <ItemCard item={item} />
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default DashboardPage;
