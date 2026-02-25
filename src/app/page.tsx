import Image from "next/image";

export default function Home() {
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
          </div>
          <a
            href="https://wa.me/c/918500054741"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-white transition-all hover:bg-primary-hover hover:shadow-lg active:scale-95"
          >
            Order Now
          </a>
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
              ].map((item) => (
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
                      <a
                        href="https://wa.me/c/918500054741"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full bg-primary px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-primary-hover active:scale-95"
                      >
                        Order Now
                      </a>
                    </div>
                  </div>
                </div>
              ))}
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

