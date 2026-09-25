"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import toast from "react-hot-toast";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default function SignUpPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Sign up failed");
      }

      localStorage.setItem("desicraves_token", data.token);
      localStorage.setItem("desicraves_user", JSON.stringify(data.user));
      setForm({ name: "", email: "", password: "" });
      toast.success(`Welcome, ${data.user.name}! Your account is ready.`);
      router.push("/");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(212,163,115,0.14),_transparent_40%),linear-gradient(135deg,#fffaf5_0%,#fff_100%)] px-4 py-12">
      <div className="w-full max-w-md overflow-hidden rounded-[32px] border border-black/5 bg-white shadow-[0_24px_60px_rgba(74,44,42,0.12)]">
        <div className="border-b border-black/5 bg-[#fdf7f3] p-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-[#d4a373] bg-white shadow-lg">
            <Image src="/logo.jpg" alt="DesiCraves logo" width={64} height={64} className="object-cover" />
          </div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#d4a373]">Join us</p>
          <h1 className="mt-3 text-3xl font-bold text-[#4a2c2a]">Create Account</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 p-8">
          <div className="space-y-2">
            <label htmlFor="name" className="block text-sm font-medium text-[#4a2c2a]">
              Full name
            </label>
            <input
              id="name"
              name="name"
              type="text"
              required
              placeholder="Your full name"
              value={form.name}
              onChange={handleChange}
              className="w-full rounded-2xl border border-[#e9d8c9] bg-[#fffaf7] px-4 py-3 text-base text-[#2d2d2d] outline-none transition focus:border-[#d4a373] focus:ring-4 focus:ring-[#d4a373]/20"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="email" className="block text-sm font-medium text-[#4a2c2a]">
              Email address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              className="w-full rounded-2xl border border-[#e9d8c9] bg-[#fffaf7] px-4 py-3 text-base text-[#2d2d2d] outline-none transition focus:border-[#d4a373] focus:ring-4 focus:ring-[#d4a373]/20"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="password" className="block text-sm font-medium text-[#4a2c2a]">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              placeholder="Create a password"
              value={form.password}
              onChange={handleChange}
              className="w-full rounded-2xl border border-[#e9d8c9] bg-[#fffaf7] px-4 py-3 text-base text-[#2d2d2d] outline-none transition focus:border-[#d4a373] focus:ring-4 focus:ring-[#d4a373]/20"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-full bg-[#4a2c2a] px-5 py-3 text-base font-bold text-white transition hover:bg-[#2d1b1a] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? "Creating account..." : "Sign Up"}
          </button>

          <p className="text-center text-sm text-[#6b705c]">
            Already have an account? {" "}
            <Link href="/signin" className="font-semibold text-[#4a2c2a] hover:text-[#2d1b1a]">
              Sign in
            </Link>
          </p>

          <Link
            href="/"
            className="block text-center text-sm font-medium text-[#d4a373] transition hover:text-[#a96a3b]"
          >
            ← Back to home
          </Link>
        </form>
      </div>
    </main>
  );
}
