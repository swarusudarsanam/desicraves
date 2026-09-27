"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

type AdminUser = {
  id: string;
  name: string;
  email: string;
  createdAt?: string;
  role?: string;
};

type AdminOrder = {
  id: string;
  customerName: string;
  customerEmail: string;
  phone: string;
  total: number;
  status: string;
  address: string;
  note: string;
  createdAt?: string;
  items: Array<{ name: string; quantity: number; price: number }>;
};

export default function AdminPage() {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"users" | "orders" | "delivered">("users");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [pendingCancelOrderId, setPendingCancelOrderId] = useState<string | null>(null);
  const [isCancellingOrder, setIsCancellingOrder] = useState(false);
  const [loginForm, setLoginForm] = useState({ email: "admin@desicraves.com", password: "admin123" });

  const normalizeText = (value?: string) => String(value || "").trim().toLowerCase();
  const isActiveOrder = (status?: string) => status !== "Delivered" && status !== "Cancelled";

  const usersWithOrders = new Set(
    users
      .filter((user) =>
        orders.some(
          (order) =>
            isActiveOrder(order.status) &&
            (normalizeText(order.customerEmail) === normalizeText(user.email) ||
              normalizeText(order.customerName) === normalizeText(user.name))
        )
      )
      .map((user) => user.id)
  );

  const selectedUser = users.find((user) => user.id === selectedUserId) || null;

  const filteredUsers = users.filter((user) => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return true;

    return [user.name, user.email, user.id].some((field) => String(field || "").toLowerCase().includes(query));
  });

  const filteredOrders = [...orders]
    .filter((order) => {
      const matchesSelectedUser = !selectedUser
        ? true
        : normalizeText(selectedUser.email) === normalizeText(order.customerEmail) ||
          normalizeText(selectedUser.name) === normalizeText(order.customerName);

      const matchesTab =
        activeTab === "delivered"
          ? order.status === "Delivered" || order.status === "Cancelled"
          : activeTab === "orders"
            ? isActiveOrder(order.status)
            : true;

      const query = searchTerm.trim().toLowerCase();
      const matchesSearch = !query
        ? true
        : [
            order.id,
            order.customerName,
            order.customerEmail,
            order.phone,
            order.status,
            order.address,
            order.note,
            String(order.total || ""),
            order.items.map((item) => `${item.name} ${item.quantity}`).join(" "),
          ].some((field) => String(field || "").toLowerCase().includes(query));

      return matchesSelectedUser && matchesTab && matchesSearch;
    })
    .sort((a, b) => {
      const aTime = new Date(a.createdAt || 0).getTime();
      const bTime = new Date(b.createdAt || 0).getTime();

      if (Number.isNaN(aTime) || Number.isNaN(bTime)) {
        return 0;
      }

      return bTime - aTime;
    });

  useEffect(() => {
    const token = localStorage.getItem("desicraves_admin_token");
    if (!token) {
      setIsLoggedIn(false);
      setLoading(false);
      return;
    }

    const verifyAdmin = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/admin/users`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Unauthorized");
        }

        const data = await response.json();
        setUsers(data.users || []);
        const ordersRes = await fetch(`${API_BASE_URL}/api/admin/orders`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (ordersRes.ok) {
          const ordersData = await ordersRes.json();
          setOrders(ordersData.orders || []);
        }

        setIsLoggedIn(true);
      } catch {
        localStorage.removeItem("desicraves_admin_token");
        setIsLoggedIn(false);
      } finally {
        setLoading(false);
      }
    };

    verifyAdmin();
  }, []);

  const fetchAdminData = async (token: string) => {
    const [usersRes, ordersRes] = await Promise.all([
      fetch(`${API_BASE_URL}/api/admin/users`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
      fetch(`${API_BASE_URL}/api/admin/orders`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
    ]);

    if (usersRes.ok) {
      const usersData = await usersRes.json();
      setUsers(usersData.users || []);
    }

    if (ordersRes.ok) {
      const ordersData = await ordersRes.json();
      setOrders(ordersData.orders || []);
    }
  };

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();

    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginForm),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Invalid admin credentials");
      }

      localStorage.setItem("desicraves_admin_token", data.token);
      setIsLoggedIn(true);
      await fetchAdminData(data.token);
      toast.success("Admin login successful.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Admin login failed.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("desicraves_admin_token");
    setIsLoggedIn(false);
    setUsers([]);
    setOrders([]);
    router.push("/admin");
  };

  const updateOrderStatus = async (orderId: string, nextStatus: "In Progress" | "Delivered" | "Cancelled") => {
    const token = localStorage.getItem("desicraves_admin_token");
    if (!token) {
      toast.error("Admin session expired. Please log in again.");
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/orders/${orderId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Unable to update order status.");
      }

      setOrders((currentOrders) =>
        currentOrders.map((order) => (order.id === orderId ? { ...order, status: data.order.status } : order))
      );

      if (nextStatus === "Delivered") {
        toast.success("Order marked as delivered.");
      } else if (nextStatus === "Cancelled") {
        toast.success("Order cancelled successfully.");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update order status.");
    }
  };

  const confirmCancelOrder = async () => {
    if (!pendingCancelOrderId || isCancellingOrder) return;

    setIsCancellingOrder(true);
    try {
      await updateOrderStatus(pendingCancelOrderId, "Cancelled");
    } finally {
      setPendingCancelOrderId(null);
      setIsCancellingOrder(false);
    }
  };

  const dismissCancelDialog = () => {
    if (isCancellingOrder) return;

    setPendingCancelOrderId(null);
    toast("Order kept active.", {
      icon: "ℹ️",
    });
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#fffaf6]">
        <div className="rounded-[24px] border border-[#e9d8c9] bg-white px-8 py-6 text-lg font-bold text-[#4a2c2a] shadow-sm">
          Loading admin panel...
        </div>
      </main>
    );
  }

  if (!isLoggedIn) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(212,163,115,0.14),_transparent_40%),linear-gradient(135deg,#fffaf5_0%,#fff_100%)] px-4 py-12">
        <div className="w-full max-w-md rounded-[32px] border border-black/5 bg-white p-8 shadow-[0_24px_60px_rgba(74,44,42,0.12)]">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#d4a373]">Admin access</p>
          <h1 className="mt-3 text-3xl font-bold text-[#4a2c2a]">Sign in</h1>

          <form onSubmit={handleLogin} className="mt-8 space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-[#4a2c2a]">Email</label>
              <input
                type="email"
                value={loginForm.email}
                onChange={(event) => setLoginForm((prev) => ({ ...prev, email: event.target.value }))}
                className="w-full rounded-2xl border border-[#e9d8c9] bg-[#fffaf7] px-4 py-3 text-[#2d2d2d] outline-none transition focus:border-[#d4a373] focus:ring-4 focus:ring-[#d4a373]/20"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-[#4a2c2a]">Password</label>
              <input
                type="password"
                value={loginForm.password}
                onChange={(event) => setLoginForm((prev) => ({ ...prev, password: event.target.value }))}
                className="w-full rounded-2xl border border-[#e9d8c9] bg-[#fffaf7] px-4 py-3 text-[#2d2d2d] outline-none transition focus:border-[#d4a373] focus:ring-4 focus:ring-[#d4a373]/20"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-[#4a2c2a] px-5 py-3 text-base font-bold text-white transition hover:bg-[#2d1b1a]"
            >
              Login as Admin
            </button>

            <Link href="/" className="block text-center text-sm font-medium text-[#d4a373] hover:text-[#a96a3b]">
              ← Back to home
            </Link>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#fffaf6] px-4 py-10 md:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        {pendingCancelOrderId ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#4a2c2a]/30 p-4 backdrop-blur-[2px]">
            <div className="w-full max-w-md rounded-[30px] border border-[#e9d8c9] bg-[#fffaf6] p-6 shadow-[0_30px_80px_rgba(74,44,42,0.18)]">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#d4a373]">Confirm cancellation</p>
              <h3 className="mt-3 text-2xl font-bold text-[#4a2c2a]">Cancel this order?</h3>
              <p className="mt-3 text-sm leading-6 text-[#6b705c]">
                This action will mark the order as cancelled and remove it from the active list.
              </p>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={dismissCancelDialog}
                  disabled={isCancellingOrder}
                  className="rounded-full border border-[#d4a373] bg-white px-4 py-2 text-sm font-bold text-[#4a2c2a] transition hover:bg-[#fdf1e7] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Keep order
                </button>
                <button
                  type="button"
                  onClick={confirmCancelOrder}
                  disabled={isCancellingOrder}
                  className="rounded-full bg-[#4a2c2a] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#2d1b1a] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isCancellingOrder ? "Cancelling..." : "Cancel order"}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        <header className="mb-8 flex flex-col gap-4 rounded-[28px] border border-black/5 bg-white p-6 shadow-[0_20px_40px_rgba(74,44,42,0.08)] md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#d4a373]">Admin panel</p>
            <h1 className="mt-2 text-3xl font-bold text-[#4a2c2a]">DesiCraves management</h1>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/" className="rounded-full border border-[#d4a373] bg-[#fffaf7] px-4 py-2 text-sm font-semibold text-[#4a2c2a] transition hover:bg-[#fdf1e7]">
              Home
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-full bg-[#4a2c2a] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#2d1b1a]"
            >
              Logout
            </button>
          </div>
        </header>

        <div className="mb-6 flex gap-3 rounded-[20px] border border-[#f0e4db] bg-white p-2 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab("users")}
            className={`flex-1 rounded-full px-4 py-2.5 text-sm font-bold transition ${
              activeTab === "users" ? "bg-[#4a2c2a] text-white" : "text-[#4a2c2a] hover:bg-[#fff5ee]"
            }`}
          >
            Users
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={`flex-1 rounded-full px-4 py-2.5 text-sm font-bold transition ${
              activeTab === "orders" ? "bg-[#4a2c2a] text-white" : "text-[#4a2c2a] hover:bg-[#fff5ee]"
            }`}
          >
            Orders
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("delivered")}
            className={`flex-1 rounded-full px-4 py-2.5 text-sm font-bold transition ${
              activeTab === "delivered" ? "bg-[#2d6a4f] text-white" : "text-[#2d6a4f] hover:bg-[#edf8f2]"
            }`}
          >
            Delivered
          </button>
        </div>

        <div className="mb-6 rounded-[22px] border border-[#f0e4db] bg-white p-3 shadow-sm">
          <input
            type="text"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder={
              activeTab === "users"
                ? "Search users by name or email"
                : activeTab === "delivered"
                  ? "Search delivered orders by name, email, or item"
                  : "Search active orders by name, email, status, ID, or item"
            }
            className="w-full rounded-2xl border border-[#e9d8c9] bg-[#fffaf7] px-4 py-3 text-[#2d2d2d] outline-none transition focus:border-[#d4a373] focus:ring-4 focus:ring-[#d4a373]/20"
          />
        </div>

        {activeTab === "users" ? (
          <section className="overflow-hidden rounded-[28px] border border-black/5 bg-white shadow-[0_20px_40px_rgba(74,44,42,0.08)]">
            <div className="overflow-x-auto">
              <table className="min-w-full text-left">
                <thead className="bg-[#fffaf7] text-[#4a2c2a]">
                  <tr>
                    <th className="px-6 py-4 text-sm font-bold">Name</th>
                    <th className="px-6 py-4 text-sm font-bold">Email</th>
                    <th className="px-6 py-4 text-sm font-bold">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.length > 0 ? (
                    filteredUsers.map((user) => {
                      const hasOrder = usersWithOrders.has(user.id);

                      return (
                        <tr
                          key={user.id}
                          className={`cursor-pointer border-t border-[#f0e4db] transition hover:bg-[#fffaf7] ${
                            hasOrder ? "bg-[#fff7e8]" : "bg-white"
                          }`}
                          onClick={() => {
                            setSelectedUserId(user.id);
                            setActiveTab("orders");
                          }}
                        >
                          <td className="px-6 py-4 text-sm font-semibold text-[#4a2c2a]">
                            <div className="flex items-center gap-2">
                              <span>{user.name}</span>
                              {hasOrder ? (
                                <span className="rounded-full bg-[#f4d7a8] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#6f4e2d]">
                                  Ordered
                                </span>
                              ) : null}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm text-[#6b705c]">{user.email}</td>
                          <td className="px-6 py-4 text-sm text-[#6b705c]">{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}</td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={3} className="px-6 py-8 text-center text-sm text-[#6b705c]">
                        No users found matching your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        ) : (
          <section className="space-y-4">
            {selectedUser ? (
              <div className="mb-4 flex items-center justify-between rounded-[20px] border border-[#f0e4db] bg-[#fffaf7] p-4 text-sm text-[#4a2c2a]">
                <div>
                  <span className="font-semibold">Viewing orders for:</span> {selectedUser.name} ({selectedUser.email})
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedUserId(null)}
                  className="rounded-full border border-[#d4a373] bg-white px-3 py-1.5 font-semibold text-[#4a2c2a] transition hover:bg-[#fdf1e7]"
                >
                  Show all
                </button>
              </div>
            ) : null}

            {filteredOrders.length > 0 ? (
              filteredOrders.map((order) => (
                <div key={order.id} className="rounded-[28px] border border-[#f0e4db] bg-white p-6 shadow-sm">
                  <div className="flex flex-col gap-3 border-b border-[#f0e4db] pb-4 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#d4a373]">Order {order.id}</p>
                      <h2 className="mt-1 text-xl font-bold text-[#4a2c2a]">{order.customerName}</h2>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${
                          order.status === "Delivered"
                            ? "bg-[#eef6ee] text-[#31532d]"
                            : order.status === "Cancelled"
                              ? "bg-[#fbe9e9] text-[#8c403d]"
                              : "bg-[#fff3dd] text-[#8b5c20]"
                        }`}
                      >
                        {order.status}
                      </span>
                      <span className="text-lg font-bold text-[#4a2c2a]">₹{Number(order.total || 0).toLocaleString("en-IN")}</span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-center gap-2 rounded-full border border-[#f0e4db] bg-[#fffaf7] p-1">
                              <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, "In Progress")}
                        className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                          order.status === "In Progress"
                            ? "bg-[#4a2c2a] text-white"
                            : "bg-transparent text-[#4a2c2a] hover:bg-[#f4e7df]"
                        }`}
                      >
                        In Progress
                      </button>
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, "Delivered")}
                        className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                          order.status === "Delivered"
                            ? "bg-[#2d6a4f] text-white"
                            : "bg-transparent text-[#2d6a4f] hover:bg-[#edf8f2]"
                        }`}
                      >
                        Delivered
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPendingCancelOrderId(order.id)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                        order.status === "Cancelled"
                          ? "border-[#c46b67] bg-[#fbe9e9] text-[#8c403d]"
                          : "border-[#d9a5a2] bg-white text-[#8c403d] hover:bg-[#fff4f3]"
                      }`}
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <div>
                      <p className="text-sm font-semibold text-[#4a2c2a]">Customer</p>
                      <p className="mt-1 text-sm text-[#6b705c]">{order.customerEmail || "No email"}</p>
                      <p className="mt-1 text-sm text-[#6b705c]">{order.phone || "No phone"}</p>
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-[#4a2c2a]">Delivery</p>
                      <p className="mt-1 text-sm text-[#6b705c]">{order.address || "No address"}</p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <p className="text-sm font-semibold text-[#4a2c2a]">Items</p>
                    <ul className="mt-2 space-y-1 text-sm text-[#6b705c]">
                      {order.items.map((item, index) => (
                        <li key={`${order.id}-${index}`}>
                          • {item.name} x {item.quantity} — ₹{Number(item.price || 0).toLocaleString("en-IN")}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {order.note ? (
                    <div className="mt-4 rounded-2xl bg-[#fffaf7] p-3 text-sm text-[#4a2c2a]">
                      <span className="font-semibold">Note:</span> {order.note}
                    </div>
                  ) : null}
                </div>
              ))
            ) : (
              <div className="rounded-[28px] border border-dashed border-[#d8c2a6] bg-white p-12 text-center shadow-sm">
                <h2 className="text-2xl font-bold text-[#4a2c2a]">
                  {activeTab === "delivered" ? "No delivered orders yet" : "No orders match your search"}
                </h2>
                <p className="mt-2 text-[#6b705c]">
                  {activeTab === "delivered"
                    ? "Delivered orders will appear here once marked complete."
                    : "Try another customer name, order ID, or item name."}
                </p>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
