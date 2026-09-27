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

export default function CartPage() {
  const [cart, setCart] = useState<CartItem[]>([]);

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

  const updateQuantity = async (id: string, nextQuantity: number) => {
    const token = localStorage.getItem("desicraves_token");
    if (!token) return;

    const safeQuantity = Math.max(0, nextQuantity);
    const response = await fetch(`${API_BASE_URL}/api/cart/update`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ id, quantity: safeQuantity }),
    });

    if (!response.ok) {
      toast.error("Unable to update cart.");
      return;
    }

    const data = await response.json();
    setCart(data.cart || []);

    if (safeQuantity === 0) {
      toast.success("Item removed from cart.");
    } else {
      toast.success("Cart updated.");
    }
  };

  const removeItem = async (id: string) => {
    const token = localStorage.getItem("desicraves_token");
    if (!token) return;

    const response = await fetch(`${API_BASE_URL}/api/cart/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      toast.error("Unable to remove item.");
      return;
    }

    const data = await response.json();
    setCart(data.cart || []);
    toast.success("Item removed from cart.");
  };

  return (
    <main className="min-h-screen bg-[#fffaf6] px-4 py-10 md:px-8 lg:px-12">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#d4a373]">Your cart</p>
            <h1 className="mt-2 text-4xl font-bold text-[#4a2c2a]">Shopping Cart</h1>
          </div>
          <Link href="/" className="rounded-full border border-[#e9d8c9] bg-white px-5 py-2.5 text-sm font-bold text-[#4a2c2a] transition hover:bg-[#fff5ee]">
            Continue shopping
          </Link>
        </div>

        {cart.length === 0 ? (
          <div className="rounded-[28px] border border-dashed border-[#d8c2a6] bg-white p-12 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#f5e8dc] text-3xl">🛒</div>
            <h2 className="text-2xl font-bold text-[#4a2c2a]">Your cart is empty</h2>
            <p className="mt-2 text-[#6b705c]">Add your favorite sweets to see them here.</p>
            <Link href="/" className="mt-6 inline-block rounded-full bg-[#4a2c2a] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#2d1b1a]">
              Shop now
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1.5fr_0.8fr]">
            <div className="space-y-4">
              {cart.map((item) => (
                <div key={item.id} className="flex flex-col gap-4 rounded-[24px] border border-[#f0e4db] bg-white p-4 shadow-sm md:flex-row md:items-center">
                  <div className="relative h-24 w-24 overflow-hidden rounded-2xl bg-[#f8f3ee]">
                    <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                  </div>

                  <div className="flex-1">
                    <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                      <div>
                        <h3 className="text-lg font-bold text-[#4a2c2a]">{item.name}</h3>
                        <p className="text-sm text-[#6b705c]">₹{item.price.toLocaleString("en-IN")} each</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="text-sm font-semibold text-[#c95b45] transition hover:text-[#8e3d30]"
                      >
                        Remove
                      </button>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-4">
                      <div className="flex items-center overflow-hidden rounded-full border border-[#e9d8c9] bg-[#fffaf7]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="flex h-10 w-10 items-center justify-center text-xl font-bold text-[#4a2c2a] transition hover:bg-[#f5e8dc]"
                        >
                          −
                        </button>
                        <span className="min-w-12 text-center text-sm font-bold text-[#4a2c2a]">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="flex h-10 w-10 items-center justify-center text-xl font-bold text-[#4a2c2a] transition hover:bg-[#f5e8dc]"
                        >
                          +
                        </button>
                      </div>

                      <p className="text-lg font-bold text-[#4a2c2a]">
                        ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <aside className="rounded-[28px] border border-[#f0e4db] bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold text-[#4a2c2a]">Order Summary</h2>

              <div className="mt-6 space-y-4">
                <div className="flex items-center justify-between text-[#6b705c]">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex items-center justify-between text-[#6b705c]">
                  <span>Delivery</span>
                  <span>Free</span>
                </div>
                <div className="border-t border-[#f0e4db] pt-4">
                  <div className="flex items-center justify-between text-lg font-bold text-[#4a2c2a]">
                    <span>Total</span>
                    <span>₹{subtotal.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>

              <Link
                href="/checkout"
                className="mt-8 block w-full rounded-full bg-[#4a2c2a] px-5 py-3 text-center text-sm font-bold text-white transition hover:bg-[#2d1b1a]"
              >
                Proceed to checkout
              </Link>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
