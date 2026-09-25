"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

type User = {
  id?: string;
  name?: string;
  email?: string;
};

type CartItem = {
  id: string;
  name: string;
  price: number;
  image: string;
  quantity: number;
};

type Order = {
  id: string;
  date: string;
  status: string;
  total: string;
  items: string[];
};

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  type?: string;
  orderId?: string | null;
  read?: boolean;
  createdAt?: string;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const loadCart = async () => {
    const token = localStorage.getItem("desicraves_token");
    if (!token) {
      setCart([]);
      return;
    }

    try {
      const response = await fetch("http://localhost:4000/api/cart", {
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

  const loadNotifications = async () => {
    const token = localStorage.getItem("desicraves_token");
    if (!token) {
      setNotifications([]);
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/notifications`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        setNotifications([]);
        return;
      }

      const data = await response.json();
      setNotifications(data.notifications || []);
    } catch {
      setNotifications([]);
    }
  };

  useEffect(() => {
    const storedUser = localStorage.getItem("desicraves_user");

    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser) as User;
        setUser(parsedUser);
      } catch {
        setUser(null);
      }
    }

    const loadOrders = async () => {
      const token = localStorage.getItem("desicraves_token");
      if (!token) {
        setOrders([]);
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/api/orders`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          setOrders([]);
          return;
        }

        const data = await response.json();
        setOrders(data.orders || []);
      } catch {
        setOrders([]);
      }
    };

    loadOrders();
    loadCart();
  }, []);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setNotificationsOpen(false);
      return;
    }

    loadNotifications();
  }, [user]);

  const cartItemCount = cart.reduce((total, item) => total + item.quantity, 0);
  const unreadNotificationCount = notifications.filter((notification) => !notification.read).length;

  const handleAddToCart = async (product: { id: string; name: string; price: number; image: string }) => {
    if (!user) {
      router.push("/signin");
      return;
    }

    const token = localStorage.getItem("desicraves_token");
    if (!token) {
      router.push("/signin");
      return;
    }

    try {
      const response = await fetch("http://localhost:4000/api/cart/add", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: product.id,
          name: product.name,
          price: product.price,
          image: product.image,
          quantity: 1,
        }),
      });

      if (!response.ok) {
        toast.error("Unable to add item to cart.");
        return;
      }

      const data = await response.json();
      setCart(data.cart || []);
      toast.success(`${product.name} added to cart.`);
    } catch {
      setCart([]);
      toast.error("Could not add item to cart.");
    }
  };

  const handleLogout = async () => {
    const token = localStorage.getItem("desicraves_token");

    if (token) {
      try {
        await fetch("http://localhost:4000/api/auth/logout", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });
      } catch {
        // Ignore backend logout errors and continue with local sign-out.
      }
    }

    localStorage.removeItem("desicraves_token");
    localStorage.removeItem("desicraves_user");
    localStorage.removeItem("desicraves_orders");
    localStorage.removeItem("desicraves_cart");
    setUser(null);
    setOrders([]);
    setCart([]);
    setNotifications([]);
    setProfileOpen(false);
    setNotificationsOpen(false);
    toast.success("You have been logged out.");
  };

  const markNotificationsAsRead = async () => {
    const token = localStorage.getItem("desicraves_token");
    if (!token) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/notifications/read-all`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) return;

      const data = await response.json();
      setNotifications(data.notifications || []);
    } catch {
      // Ignore notification errors silently.
    }
  };

  useEffect(() => {
    const handleStorage = () => {
      loadCart();
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-primary/30">
      {/* Navbar */}
      <nav className="fixed top-0 z-50 w-full border-b border-black/5 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="relative h-12 w-12 overflow-hidden rounded-full border-2 border-secondary bg-white p-0.5 shadow-[0_8px_16px_rgba(27,67,50,0.2),inset_0_2px_4px_rgba(0,0,0,0.1)] transition-transform hover:scale-110">
              <Image
                src="/logo.jpg"
                alt="DesiCraves Logo"
                fill
                className="rounded-full object-cover"
              />
            </div>
            <span className="text-2xl font-bold tracking-tight text-primary">
              Desi<span className="text-foreground">Craves</span>
            </span>
          </div>
          <div className="hidden items-center gap-8 md:flex">
            <a href="#menu" className="text-sm font-medium hover:text-primary transition-colors">Menu</a>
            <a href="#" className="text-sm font-medium hover:text-primary transition-colors">About</a>
            {!user ? (
              <>
                <a href="/signin" className="text-sm font-medium hover:text-primary transition-colors">Sign In</a>
                <a href="/signup" className="text-sm font-medium hover:text-primary transition-colors">Sign Up</a>
              </>
            ) : null}
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotificationsOpen((prev) => !prev);
                    setProfileOpen(false);
                  }}
                  aria-label="Notifications"
                  className="relative flex h-11 w-11 items-center justify-center rounded-full bg-[#f5e8dc] text-lg text-primary shadow-sm ring-1 ring-primary/10 transition hover:bg-[#f0ddcb]"
                >
                  🔔
                  {unreadNotificationCount > 0 ? (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#c95b45] px-1 text-[10px] font-bold text-white">
                      {unreadNotificationCount > 9 ? "9+" : unreadNotificationCount}
                    </span>
                  ) : null}
                </button>

                {notificationsOpen ? (
                  <div className="absolute right-0 top-14 z-50 w-[340px] rounded-[24px] border border-black/5 bg-white p-3 shadow-[0_24px_60px_rgba(74,44,42,0.15)]">
                    <div className="mb-3 flex items-center justify-between gap-3 border-b border-black/5 pb-2">
                      <p className="text-sm font-bold text-[#4a2c2a]">Notifications</p>
                      {unreadNotificationCount > 0 ? (
                        <button
                          type="button"
                          onClick={markNotificationsAsRead}
                          className="text-[11px] font-semibold text-[#d4a373] hover:text-[#a96a3b]"
                        >
                          Mark all read
                        </button>
                      ) : null}
                    </div>

                    <div className="max-h-72 space-y-2 overflow-y-auto">
                      {notifications.length > 0 ? (
                        notifications.map((notification) => (
                          <div
                            key={notification.id}
                            className={`rounded-2xl border p-3 ${notification.read ? "border-[#f0e4db] bg-[#fffaf7]" : "border-[#d8c2a6] bg-[#fff8ef]"}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-bold text-[#4a2c2a]">{notification.title}</p>
                              {!notification.read ? <span className="h-2.5 w-2.5 rounded-full bg-[#d4a373]" /> : null}
                            </div>
                            <p className="mt-1 text-xs leading-5 text-[#6b705c]">{notification.message}</p>
                            {notification.createdAt ? (
                              <p className="mt-2 text-[10px] uppercase tracking-[0.12em] text-[#9a8d7d]">
                                {new Date(notification.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
                              </p>
                            ) : null}
                          </div>
                        ))
                      ) : (
                        <p className="px-1 py-4 text-center text-sm text-[#6b705c]">No notifications yet.</p>
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            <Link
              href="/cart"
              aria-label="Cart"
              className="relative flex h-11 w-11 items-center justify-center rounded-full bg-[#f5e8dc] text-lg text-primary shadow-sm ring-1 ring-primary/10 transition hover:bg-[#f0ddcb]"
            >
              🛒
              {cartItemCount > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#c95b45] px-1 text-[10px] font-bold text-white">
                  {cartItemCount}
                </span>
              ) : null}
            </Link>

            <a
              href="https://wa.me/c/918500054741"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-white transition-all hover:bg-primary-hover hover:shadow-lg active:scale-95"
            >
              Order Now
            </a>

            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setProfileOpen((prev) => !prev)}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f5e8dc] text-sm font-bold text-primary shadow-sm ring-1 ring-primary/10 transition hover:bg-[#f0ddcb]"
                  aria-label="Open user profile"
                >
                  {user.name?.charAt(0)?.toUpperCase() || "U"}
                </button>

                {profileOpen ? (
                  <div className="absolute right-0 top-14 z-50 w-[320px] rounded-[24px] border border-black/5 bg-white p-4 shadow-[0_24px_60px_rgba(74,44,42,0.15)]">
                    <div className="mb-4 flex items-center gap-3 border-b border-black/5 pb-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f5e8dc] text-lg font-bold text-primary">
                        {user.name?.charAt(0)?.toUpperCase() || "U"}
                      </div>
                      <div>
                        <p className="font-bold text-[#4a2c2a]">{user.name}</p>
                        <p className="text-xs text-[#6b705c]">{user.email}</p>
                      </div>
                    </div>

                    <div className="mb-4">
                      <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-[#d4a373]">Previous Orders</p>
                      <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
                        {orders.length > 0 ? (
                          orders.map((order) => (
                            <div key={order.id} className="rounded-2xl border border-[#f0e4db] bg-[#fffaf7] p-3">
                              <div className="flex items-center justify-between gap-3">
                                <p className="text-sm font-bold text-[#4a2c2a]">{order.id}</p>
                                <span className="rounded-full bg-[#eef6ee] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#31532d]">
                                  {order.status}
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-[#6b705c]">{order.date}</p>
                              <p className="mt-2 text-sm font-semibold text-[#4a2c2a]">{order.total}</p>
                              <ul className="mt-2 space-y-1 text-xs text-[#2d2d2d]">
                                {order.items.map((item) => (
                                  <li key={item}>• {item}</li>
                                ))}
                              </ul>
                            </div>
                          ))
                        ) : (
                          <p className="text-sm text-[#6b705c]">No previous orders yet.</p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full rounded-full bg-[#4a2c2a] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#2d1b1a]"
                    >
                      Logout
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </nav>

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden pt-32 pb-20 lg:pt-48 lg:pb-32">
          <div className="container mx-auto px-6">
            <div className="flex flex-col items-center gap-12 lg:flex-row lg:items-center">
              <div className="flex-1 space-y-8 text-center lg:text-left">
                <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-semibold text-primary">
                  <span>🌿</span>
                  <span>100% Natural & Guilt-Free</span>
                </div>
                <h1 className="text-5xl font-bold leading-[1.1] tracking-tight md:text-7xl">
                  Purely <span className="text-primary italic">Healthy</span>, Truly Traditional.
                </h1>
                <p className="max-w-2xl text-lg text-muted md:text-xl">
                  Rediscover the goodness of ancient grains. Our sweets are handcrafted with Ragi, Millets, and premium Dry Fruits—sweetened only with heritage jaggery.
                </p>
                <div className="flex flex-col items-center gap-4 sm:flex-row lg:justify-start">
                  <a
                    href="https://wa.me/c/918500054741"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 rounded-full bg-primary px-8 py-4 text-center font-bold text-white transition-all hover:bg-primary-hover hover:shadow-2xl active:scale-[0.98]"
                  >
                    Order Now
                  </a>
                  {!user ? (
                    <Link href="/signin" className="rounded-full border border-primary/20 bg-white px-6 py-4 text-center font-bold text-primary transition-all hover:border-primary hover:bg-primary/5 active:scale-[0.98]">
                      Sign In
                    </Link>
                  ) : null}
                  {/* <div className="flex items-center gap-4"> */}
                  {/* <div className="flex -space-x-3">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="h-10 w-10 rounded-full border-2 border-background bg-zinc-200" />
                      ))}
                    </div> */}
                  {/* <p className="text-sm font-medium">
                      <span className="font-bold text-primary">10k+</span> Fitness Lovers
                    </p> */}
                  {/* </div> */}
                </div>
              </div>
              <div className="relative flex-1">
                <div className="relative z-10 mx-auto aspect-square max-w-md overflow-hidden rounded-full border-8 border-white bg-white shadow-[0_20px_50px_rgba(27,67,50,0.15),inset_0_-10px_20px_rgba(0,0,0,0.05)] ring-1 ring-black/5 transition-transform hover:scale-105">
                  <div className="relative h-full w-full">
                    <Image
                      src="/logo.jpg"
                      alt="DesiCraves Hero Laddu"
                      fill
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

                  </div>
                </div>


              </div>
            </div>
          </div>
        </section>

        {/* Categories */}
        <section className="bg-zinc-50 py-24">
          <div className="container mx-auto px-6">
            <div className="mb-16 flex flex-col items-center justify-between gap-6 md:flex-row">
              <div className="text-center md:text-left">
                <h2 className="text-3xl font-bold tracking-tight md:text-4xl text-foreground">Healthy Categories</h2>
                <p className="mt-2 text-muted">Wholesome ingredients, traditional recipes</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:gap-8">
              {[
                { name: "Millet Bites", emoji: "🌾", color: "bg-[#FDF8F3]" },
                { name: "Dry Fruit", emoji: "🥜", color: "bg-[#FCF2E9]" },
                { name: "Ragi Specials", emoji: "🍪", color: "bg-[#F7EFE8]" },
                { name: "Low Calorie", emoji: "🍃", color: "bg-[#F3E5D8]" },
              ].map((category) => (
                <div key={category.name} className={`${category.color} group flex cursor-pointer flex-col items-center justify-center rounded-3xl py-12 transition-all hover:-translate-y-2 hover:shadow-xl ring-1 ring-primary/5`}>
                  <span className="text-5xl transition-transform group-hover:scale-110">{category.emoji}</span>
                  <p className="mt-4 text-lg font-bold text-primary">{category.name}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Featured Items */}
        <section id="menu" className="py-24 bg-white">
          <div className="container mx-auto px-6">
            <h2 className="mb-16 text-center text-3xl font-bold tracking-tight md:text-4xl">Signature Sweets</h2>
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
              {[
                { name: "Foxtail Millet Laddu", price: "₹349", weight: "500g / 1kg", rating: "4.9", category: "Millet", ingredients: "Millet, Jaggery, Ghee", image: "/foxtail.png", altPrice: "₹699" },
                { name: "Dry Fruit Laddu", price: "₹599", weight: "500g / 1kg", rating: "4.8", category: "Dry Fruit", ingredients: "Dates, Almonds, Pistachios", image: "/dryfruit.png", altPrice: "₹1150" },
                { name: "Traditional Ragi Laddu", price: "₹349", weight: "500g / 1kg", rating: "4.7", category: "Ragi", ingredients: "Ragi Flour, Cardamom, Nuts", image: "/ragiladdu.png", altPrice: "₹699" },
              ].map((item) => {
                const isInCart = cart.some((cartItem) => cartItem.id === item.name);

                return (
                  <div key={item.name} className="group overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-black/5 transition-all hover:shadow-xl">
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-50 transition-transform group-hover:scale-105">
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{item.category}</span>
                        <span className="text-xs font-medium text-muted">{item.weight}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-sm font-bold text-secondary">★</span>
                        <span className="text-sm font-bold">{item.rating}</span>
                      </div>
                    </div>
                    <h3 className="mt-4 text-xl font-bold text-primary">{item.name}</h3>
                    <p className="mt-2 text-sm text-muted">Made with {item.ingredients}</p>
                    <div className="mt-6 flex items-center justify-between">
                      <div>
                        <p className="text-2xl font-bold text-primary">500g: {item.price}</p>
                        {item.altPrice && <p className="text-sm font-medium text-muted">1kg: {item.altPrice}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleAddToCart({
                            id: item.name,
                            name: item.name,
                            price: Number(item.price.replace(/[₹,]/g, "")),
                            image: item.image,
                          })
                        }
                        className={`rounded-full px-4 py-2 text-xs font-bold transition-colors active:scale-95 ${
                          isInCart
                            ? "bg-[#2f6b4f] text-white hover:bg-[#24553f]"
                            : "bg-primary text-white hover:bg-primary-hover"
                        }`}
                      >
                        {isInCart ? "Added to cart" : "Add to cart"}
                      </button>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>


      {/* Footer */}
      <footer className="relative bg-[#1A0F0E] py-24 text-white overflow-hidden">
        {/* Subtle Decorative Top Border */}
        <div className="absolute top-0 left-0 h-1 w-full bg-gradient-to-r from-transparent via-secondary/40 to-transparent" />

        <div className="container mx-auto px-6 relative z-10">
          <div className="grid grid-cols-1 gap-16 md:grid-cols-2 lg:grid-cols-4 lg:gap-24">
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center gap-3">
                <div className="relative h-12 w-12 overflow-hidden rounded-full border-2 border-secondary/30 bg-white p-0.5 shadow-lg">
                  <Image
                    src="/logo.jpg"
                    alt="DesiCraves Logo"
                    fill
                    className="rounded-full object-cover"
                  />
                </div>
                <span className="text-2xl font-bold tracking-tight text-white">
                  Desi<span className="text-secondary">Craves</span>
                </span>
              </div>
              <p className="mt-8 max-w-sm leading-relaxed text-zinc-400">
                Crafting health and tradition into every bite. We bring you authentic, guilt-free Desi sweets made with ancient grains and heritage recipes.
              </p>
              <div className="mt-8 flex gap-4">
                <div className="h-10 w-10 rounded-full border border-white/10 flex items-center justify-center text-secondary hover:bg-secondary/10 transition-colors">🌿</div>
                <div className="h-10 w-10 rounded-full border border-white/10 flex items-center justify-center text-secondary hover:bg-secondary/10 transition-colors">🍯</div>
                <div className="h-10 w-10 rounded-full border border-white/10 flex items-center justify-center text-secondary hover:bg-secondary/10 transition-colors">🥜</div>
              </div>
            </div>

            <div>
              <h4 className="font-display text-lg font-bold text-white border-b border-secondary/20 pb-2 inline-block">Order & Connect</h4>
              <ul className="mt-8 space-y-4 text-sm text-zinc-400">
                <li>
                  <a
                    href="https://wa.me/c/918500054741"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-xl bg-white/5 p-3 hover:bg-white/10 hover:text-white transition-all group"
                  >
                    <span className="text-secondary group-hover:scale-110 transition-transform text-lg">📱</span>
                    <div className="flex flex-col">
                      <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Order via</span>
                      <span className="font-bold">WhatsApp</span>
                    </div>
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.instagram.com/desi_craves?igsh=MTZic3lsaW10bWd0OA=="
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-xl bg-white/5 p-3 hover:bg-white/10 hover:text-white transition-all group"
                  >
                    <span className="text-secondary group-hover:scale-110 transition-transform text-lg">📸</span>
                    <div className="flex flex-col">
                      <span className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider">Follow our</span>
                      <span className="font-bold">Instagram</span>
                    </div>
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-24 border-t border-white/5 pt-12 flex flex-col items-center justify-between gap-6 md:flex-row">
            <p className="text-sm text-zinc-500">
              &copy; 2026 <span className="text-secondary font-bold">DesiCraves</span>. Pure Heritage, No Compromise.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

