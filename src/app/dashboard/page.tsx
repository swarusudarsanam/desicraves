"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

type User = {
  id: string;
  name: string;
  email: string;
};

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("desicraves_token");

    if (!token) {
      router.replace("/signin");
      return;
    }

    const fetchUser = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Unauthorized");
        }

        const data = await response.json();
        setUser(data.user);
      } catch (error) {
        localStorage.removeItem("desicraves_token");
        localStorage.removeItem("desicraves_user");
        router.replace("/signin");
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("desicraves_token");
    localStorage.removeItem("desicraves_user");
    router.push("/signin");
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f9f5f2] px-4">
        <div className="rounded-3xl border border-[#e9d8c9] bg-white px-8 py-6 text-lg font-semibold text-[#4a2c2a] shadow-sm">
          Loading dashboard...
        </div>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(212,163,115,0.14),_transparent_40%),linear-gradient(135deg,#fffaf5_0%,#fff_100%)] px-4 py-10">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-col gap-4 rounded-[28px] border border-black/5 bg-white p-6 shadow-[0_20px_40px_rgba(74,44,42,0.08)] md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#d4a373]">Dashboard</p>
            <h1 className="mt-2 text-3xl font-bold text-[#4a2c2a]">Welcome back, {user.name}</h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-full border border-[#d4a373] bg-[#fffaf7] px-4 py-2 text-sm font-semibold text-[#4a2c2a] transition hover:bg-[#fdf1e7]"
            >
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

        <section className="grid gap-6 md:grid-cols-3">
          <div className="rounded-[24px] border border-black/5 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-[#6b705c]">Name</p>
            <p className="mt-3 text-xl font-bold text-[#4a2c2a]">{user.name}</p>
          </div>

          <div className="rounded-[24px] border border-black/5 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-[#6b705c]">Email</p>
            <p className="mt-3 text-xl font-bold text-[#4a2c2a] break-all">{user.email}</p>
          </div>

          <div className="rounded-[24px] border border-black/5 bg-white p-6 shadow-sm">
            <p className="text-sm font-medium text-[#6b705c]">Status</p>
            <p className="mt-3 text-xl font-bold text-[#31532d]">Authenticated</p>
          </div>
        </section>

        <section className="mt-8 rounded-[28px] border border-black/5 bg-white p-6 shadow-[0_20px_40px_rgba(74,44,42,0.08)]">
          <h2 className="text-2xl font-bold text-[#4a2c2a]">Your account</h2>
          <p className="mt-4 max-w-2xl text-[#6b705c]">
            Your JWT is stored locally after login and validated on this dashboard. This page is protected so only signed-in users can access it.
          </p>
        </section>
      </div>
    </main>
  );
}
