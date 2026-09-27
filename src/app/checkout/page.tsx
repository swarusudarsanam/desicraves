"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

type CartItem = {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default function CheckoutPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    landmark: "",
    note: "",
  });

  const loadCart = async () => {
    const token = localStorage.getItem("desicraves_token");
    if (!token) {
      setCart([]);
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/cart`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        setCart([]);
        return;
      }

      const data = await response.json();
      setCart(data.cart || []);
    } catch {
      setCart([]);
    }
  };

  useEffect(() => {
    loadCart();
  }, []);

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const token = localStorage.getItem("desicraves_token");
    if (!token) {
      window.location.href = "/signin";
      return;
    }

    try {
      const cartResponse = await fetch(`${API_BASE_URL}/api/cart`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const cartData = await cartResponse.json();
      const currentCart = cartData.cart || [];

      if (!Array.isArray(currentCart) || currentCart.length === 0) {
        throw new Error("Cart items are required");
      }

      const storedUser = localStorage.getItem("desicraves_user");
      const parsedUser = storedUser ? JSON.parse(storedUser) : {};

      const response = await fetch(`${API_BASE_URL}/api/orders/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          items: currentCart,
          total: currentCart.reduce((sum: number, item: CartItem) => sum + item.price * item.quantity, 0),
          fullName: form.fullName,
          phone: form.phone,
          email: form.email || parsedUser.email || "",
          note: form.note,
          address: `${form.address}, ${form.city}, ${form.state}, ${form.pincode}${form.landmark ? `, ${form.landmark}` : ""}`,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Checkout failed");
      }

      localStorage.removeItem("desicraves_cart");
      setCart([]);
      toast.success("Order placed successfully! We will contact you shortly.");
      window.location.href = "/";
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to place order");
    }
  };

  return (
    <main className="min-h-screen bg-[#fffaf6] px-4 py-10 md:px-8 lg:px-12">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#d4a373]">Checkout</p>
            <h1 className="mt-2 text-4xl font-bold text-[#4a2c2a]">Delivery Address</h1>
          </div>
          <Link href="/cart" className="rounded-full border border-[#e9d8c9] bg-white px-5 py-2.5 text-sm font-bold text-[#4a2c2a] transition hover:bg-[#fff5ee]">
            Back to cart
          </Link>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <form onSubmit={handleSubmit} className="space-y-6 rounded-[28px] border border-[#f0e4db] bg-white p-6 shadow-sm">
            <div className="grid gap-5 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-semibold text-[#4a2c2a]">Full name</label>
                <input
                  name="fullName"
                  value={form.fullName}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  required
                  className="w-full rounded-2xl border border-[#e9d8c9] bg-[#fffaf7] px-4 py-3 text-[#2d2d2d] outline-none transition focus:border-[#d4a373] focus:ring-4 focus:ring-[#d4a373]/20"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#4a2c2a]">Phone</label>
                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="+91 98765 43210"
                  required
                  className="w-full rounded-2xl border border-[#e9d8c9] bg-[#fffaf7] px-4 py-3 text-[#2d2d2d] outline-none transition focus:border-[#d4a373] focus:ring-4 focus:ring-[#d4a373]/20"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#4a2c2a]">Email</label>
                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="w-full rounded-2xl border border-[#e9d8c9] bg-[#fffaf7] px-4 py-3 text-[#2d2d2d] outline-none transition focus:border-[#d4a373] focus:ring-4 focus:ring-[#d4a373]/20"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-semibold text-[#4a2c2a]">Street address</label>
                <input
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="House no., street, area"
                  required
                  className="w-full rounded-2xl border border-[#e9d8c9] bg-[#fffaf7] px-4 py-3 text-[#2d2d2d] outline-none transition focus:border-[#d4a373] focus:ring-4 focus:ring-[#d4a373]/20"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#4a2c2a]">City</label>
                <input
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                  placeholder="City"
                  required
                  className="w-full rounded-2xl border border-[#e9d8c9] bg-[#fffaf7] px-4 py-3 text-[#2d2d2d] outline-none transition focus:border-[#d4a373] focus:ring-4 focus:ring-[#d4a373]/20"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#4a2c2a]">State</label>
                <input
                  name="state"
                  value={form.state}
                  onChange={handleChange}
                  placeholder="State"
                  required
                  className="w-full rounded-2xl border border-[#e9d8c9] bg-[#fffaf7] px-4 py-3 text-[#2d2d2d] outline-none transition focus:border-[#d4a373] focus:ring-4 focus:ring-[#d4a373]/20"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#4a2c2a]">Pincode</label>
                <input
                  name="pincode"
                  value={form.pincode}
                  onChange={handleChange}
                  placeholder="Postal code"
                  required
                  className="w-full rounded-2xl border border-[#e9d8c9] bg-[#fffaf7] px-4 py-3 text-[#2d2d2d] outline-none transition focus:border-[#d4a373] focus:ring-4 focus:ring-[#d4a373]/20"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#4a2c2a]">Landmark</label>
                <input
                  name="landmark"
                  value={form.landmark}
                  onChange={handleChange}
                  placeholder="Nearby landmark"
                  className="w-full rounded-2xl border border-[#e9d8c9] bg-[#fffaf7] px-4 py-3 text-[#2d2d2d] outline-none transition focus:border-[#d4a373] focus:ring-4 focus:ring-[#d4a373]/20"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-semibold text-[#4a2c2a]">Delivery note</label>
                <textarea
                  name="note"
                  value={form.note}
                  onChange={handleChange}
                  placeholder="Any additional delivery instructions"
                  rows={4}
                  className="w-full rounded-2xl border border-[#e9d8c9] bg-[#fffaf7] px-4 py-3 text-[#2d2d2d] outline-none transition focus:border-[#d4a373] focus:ring-4 focus:ring-[#d4a373]/20"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-[#4a2c2a] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#2d1b1a]"
            >
              Place Order
            </button>
          </form>

          <aside className="rounded-[28px] border border-[#f0e4db] bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-[#4a2c2a]">Order Summary</h2>

            <div className="mt-6 space-y-4">
              {cart.map((item) => (
                <div key={item.id} className="flex items-center gap-3 rounded-2xl bg-[#fffaf7] p-3">
                  <div className="relative h-14 w-14 overflow-hidden rounded-xl">
                    <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-[#4a2c2a]">{item.name}</p>
                    <p className="text-xs text-[#6b705c]">Qty: {item.quantity}</p>
                  </div>
                  <p className="text-sm font-bold text-[#4a2c2a]">₹{(item.price * item.quantity).toLocaleString("en-IN")}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 space-y-4 border-t border-[#f0e4db] pt-4">
              <div className="flex items-center justify-between text-[#6b705c]">
                <span>Subtotal</span>
                <span>₹{subtotal.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex items-center justify-between text-[#6b705c]">
                <span>Delivery</span>
                <span>Free</span>
              </div>
              <div className="flex items-center justify-between text-lg font-bold text-[#4a2c2a]">
                <span>Total</span>
                <span>₹{subtotal.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
