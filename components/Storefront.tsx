"use client";

import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Heart,
  Leaf,
  Menu,
  MessageCircle,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  familyFilters,
  findOption,
  formatPrice,
  getDefaultOption,
  getLowestPrice,
  noteKeywords,
  normalizeText,
  type FamilyId,
  type Product,
  type ProductOption,
  type StoreSettings,
} from "@/lib/catalog";
import type { Category, Subcategory } from "@/lib/store";

type CartLine = {
  productId: string;
  optionId: string;
  quantity: number;
};

type Customer = {
  name: string;
  phone: string;
  identificationType: "cedula" | "nit";
  identificationNumber: string;
  city: string;
  address: string;
  notes: string;
};

type OrderSummary = {
  code: string;
  message: string;
  url: string;
  total: number;
  count: number;
};

type CartStep = "bag" | "details" | "success";
type SortMode = "featured" | "price-asc" | "price-desc";
type StorefrontProps = {
  initialProducts: Product[];
  settings: StoreSettings;
  categories: Category[];
  subcategories: Subcategory[];
};

const STORAGE_KEY = "perfumeria-azul-bag-v1";
const EMPTY_CUSTOMER: Customer = {
  name: "",
  phone: "",
  identificationType: "cedula",
  identificationNumber: "",
  city: "",
  address: "",
  notes: "",
};

function productFamilyLabel(product: Product): string {
  return product.olfactiveFamily;
}

function cartLineKey(line: CartLine): string {
  return `${line.productId}::${line.optionId}`;
}

export default function Storefront({ initialProducts, settings, categories, subcategories }: StorefrontProps) {
  const products = initialProducts;
  const productsById = useMemo(
    () => Object.fromEntries(products.map((product) => [product.id, product])) as Record<string, Product>,
    [products],
  );
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartReady, setCartReady] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartStep, setCartStep] = useState<CartStep>("bag");
  const [order, setOrder] = useState<OrderSummary | null>(null);
  const [detail, setDetail] = useState<Product | null>(null);
  const [detailOptionId, setDetailOptionId] = useState("");
  const [detailQty, setDetailQty] = useState(1);
  const [query, setQuery] = useState("");
  const [family, setFamily] = useState<"todos" | FamilyId>("todos");
  const [categoryId, setCategoryId] = useState("all");
  const [subcategoryId, setSubcategoryId] = useState("all");
  const [sort, setSort] = useState<SortMode>("featured");
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [customer, setCustomer] = useState<Customer>(EMPTY_CUSTOMER);
  const [formError, setFormError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const whatsappDigits = (settings.whatsappNumber || "").replace(/\D/g, "");
  const hasWhatsappNumber = /^\d{10,15}$/.test(whatsappDigits);
  const generalWhatsappUrl = `https://wa.me/${hasWhatsappNumber ? whatsappDigits : ""}?text=${encodeURIComponent(
    "Hola, Perfumería Azul. Quiero recibir asesoría para elegir mi fragancia.",
  )}`;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          const merged = new Map<string, CartLine>();
          for (const item of parsed) {
            if (!item || typeof item !== "object") continue;
            const candidate = item as Partial<CartLine>;
            const product = candidate.productId ? productsById[candidate.productId] : undefined;
            const option = product && candidate.optionId ? findOption(product, candidate.optionId) : undefined;
            if (!product || !option) continue;
            const qty = Math.max(1, Math.min(option.stock, Math.floor(Number(candidate.quantity) || 1)));
            const key = `${product.id}::${option.id}`;
            const existing = merged.get(key);
            merged.set(key, {
              productId: product.id,
              optionId: option.id,
              quantity: Math.min(option.stock, (existing?.quantity || 0) + qty),
            });
          }
          setCart(Array.from(merged.values()));
        }
      }
    } catch {
      // Si el almacenamiento local no está disponible, la bolsa sigue funcionando en memoria.
    } finally {
      setCartReady(true);
    }
  }, []);

  useEffect(() => {
    if (!cartReady) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // No es necesario interrumpir la compra si el navegador bloquea localStorage.
    }
  }, [cart, cartReady]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (!elements.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      elements.forEach((element) => element.classList.add("isVisible"));
      return;
    }
    const reveal = () => {
      const triggerLine = window.innerHeight * 0.9;
      elements.forEach((element) => {
        // También revela lo que quedó por encima si la persona saltó una sección
        // con la barra de desplazamiento, el teclado o un enlace directo.
        if (element.getBoundingClientRect().top < triggerLine) element.classList.add("isVisible");
      });
    };
    reveal();
    const fallbackTimer = window.setTimeout(reveal, 400);
    window.addEventListener("scroll", reveal, { passive: true });
    window.addEventListener("resize", reveal);
    return () => {
      window.clearTimeout(fallbackTimer);
      window.removeEventListener("scroll", reveal);
      window.removeEventListener("resize", reveal);
    };
  }, []);

  useEffect(() => {
    const locked = cartOpen || Boolean(detail) || menuOpen;
    if (!locked) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [cartOpen, detail, menuOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (detail) setDetail(null);
      else if (cartOpen) {
        setCartOpen(false);
        if (!order) setCartStep("bag");
      } else if (menuOpen) setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cartOpen, detail, menuOpen, order]);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4200);
  }, []);

  const cartLines = useMemo(() => {
    return cart.flatMap((line) => {
      const product = productsById[line.productId];
      const option = product ? findOption(product, line.optionId) : undefined;
      if (!product || !option) return [];
      return [{ ...line, product, option, lineTotal: option.price * line.quantity }];
    });
  }, [cart]);

  const cartCount = cartLines.reduce((sum, line) => sum + line.quantity, 0);
  const cartTotal = cartLines.reduce((sum, line) => sum + line.lineTotal, 0);

  const visibleCategories = useMemo(
    () =>
      [...categories]
        .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "es"))
        .filter((category) => products.some((product) => product.categoryId === category.id)),
    [categories, products],
  );
  const selectedCategory = visibleCategories.find((category) => category.id === categoryId) ?? null;
  const visibleSubcategories = useMemo(
    () =>
      selectedCategory
        ? subcategories
            .filter(
              (subcategory) =>
                subcategory.categoryId === selectedCategory.id &&
                products.some((product) => product.subcategoryId === subcategory.id),
            )
            .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "es"))
        : [],
    [products, selectedCategory, subcategories],
  );

  const filtered = useMemo(() => {
    const needle = normalizeText(query.trim());
    let list = products.filter((product) => {
      const matchesFamily = family === "todos" || product.family === family;
      const matchesCategory = categoryId === "all" || product.categoryId === categoryId;
      const matchesSubcategory = subcategoryId === "all" || product.subcategoryId === subcategoryId;
      const matchesQuery = !needle || noteKeywords(product).includes(needle);
      return matchesFamily && matchesCategory && matchesSubcategory && matchesQuery;
    });
    if (sort === "price-asc") list = [...list].sort((a, b) => getLowestPrice(a) - getLowestPrice(b));
    if (sort === "price-desc") list = [...list].sort((a, b) => getLowestPrice(b) - getLowestPrice(a));
    return list;
  }, [categoryId, family, query, sort, subcategoryId]);

  const openDetail = useCallback((product: Product) => {
    setToast(null);
    setDetail(product);
    setDetailOptionId(getDefaultOption(product).id);
    setDetailQty(1);
  }, []);

  const addToCart = useCallback(
    (product: Product, option: ProductOption, quantity = 1) => {
      if (option.stock <= 0) {
        showToast("Esta opción está agotada por el momento.");
        return;
      }
      setCart((current) => {
        const index = current.findIndex((line) => line.productId === product.id && line.optionId === option.id);
        if (index === -1) {
          return [...current, { productId: product.id, optionId: option.id, quantity: Math.min(option.stock, quantity) }];
        }
        return current.map((line, lineIndex) =>
          lineIndex === index
            ? { ...line, quantity: Math.min(option.stock, line.quantity + quantity) }
            : line,
        );
      });
      showToast(`${product.name} · ${option.label} se añadió a tu bolsa.`);
      setDetail(null);
    },
    [showToast],
  );

  const updateQuantity = (line: CartLine, nextQuantity: number) => {
    const product = productsById[line.productId];
    const option = product ? findOption(product, line.optionId) : undefined;
    if (!option) return;
    if (nextQuantity <= 0) {
      setCart((current) => current.filter((item) => cartLineKey(item) !== cartLineKey(line)));
      return;
    }
    setCart((current) =>
      current.map((item) =>
        cartLineKey(item) === cartLineKey(line)
          ? { ...item, quantity: Math.min(option.stock, Math.max(1, nextQuantity)) }
          : item,
      ),
    );
  };

  const closeCart = () => {
    setCartOpen(false);
    setFormError(null);
    if (!order) setCartStep("bag");
  };

  const goToDetails = () => {
    setFormError(null);
    setCartStep("details");
  };

  const focusSearch = () => {
    setMenuOpen(false);
    document.getElementById("coleccion")?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => searchRef.current?.focus({ preventScroll: true }), 650);
  };

  const submitOrder = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!cartLines.length || sending) return;
    const name = customer.name.trim();
    const phoneDigits = customer.phone.replace(/\D/g, "");
    const identificationDigits = customer.identificationNumber.replace(/\D/g, "");
    const city = customer.city.trim();
    const address = customer.address.trim();
    const notes = customer.notes.trim();

    if (name.length < 2) {
      setFormError("Escribe tu nombre completo para preparar el pedido.");
      return;
    }
    if (!/^\d{10,15}$/.test(phoneDigits)) {
      setFormError("Escribe un número de WhatsApp válido (entre 10 y 15 dígitos).");
      return;
    }
    if (!/^\d{5,15}$/.test(identificationDigits)) {
      setFormError("Escribe un número de cédula o NIT válido (entre 5 y 15 dígitos).");
      return;
    }
    if (city.length < 2) {
      setFormError("Indica la ciudad donde recibirás tu pedido.");
      return;
    }
    if (address.length < 5) {
      setFormError("Escribe la dirección de entrega completa.");
      return;
    }

    setFormError(null);
    setSending(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cartLines.map((line) => ({
            productId: line.productId,
            optionId: line.optionId,
            quantity: line.quantity,
          })),
          customer: {
            name,
            phone: phoneDigits,
            identificationType: customer.identificationType,
            identificationNumber: identificationDigits,
            city,
            address,
            notes,
          },
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | {
            order?: { code: string; total: number; items: Array<{ quantity: number }> };
            message?: string;
            whatsappUrl?: string;
            error?: string;
          }
        | null;
      if (!response.ok || !data?.order || !data.message || !data.whatsappUrl) {
        throw new Error(data?.error || "No pudimos registrar tu pedido. Intenta de nuevo.");
      }
      const count = data.order.items.reduce((sum, item) => sum + item.quantity, 0);
      setOrder({
        code: data.order.code,
        message: data.message,
        url: data.whatsappUrl,
        total: data.order.total,
        count,
      });
      setCart([]);
      setCustomer(EMPTY_CUSTOMER);
      setCopied(false);
      setCartStep("success");
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "No pudimos registrar tu pedido. Revisa tu conexión e intenta de nuevo.",
      );
    } finally {
      setSending(false);
    }
  };

  const copyOrder = async () => {
    if (!order) return;
    try {
      await navigator.clipboard.writeText(order.message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const area = document.createElement("textarea");
      area.value = order.message;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const activeOption = detail ? findOption(detail, detailOptionId) || getDefaultOption(detail) : null;

  return (
    <div className="siteShell" data-hydrated={cartReady ? "true" : "false"}>
      <a className="skipLink" href="#coleccion">
        Ir a la colección
      </a>

      <div className="announcement">
        <div className="container announcementInner">
          <span className="announcementOptional">{settings.announcement[0]}</span>
          <i aria-hidden="true">✦</i>
          <span>{settings.announcement[1]}</span>
          <i aria-hidden="true">✦</i>
          <span className="announcementOptional">{settings.announcement[2]}</span>
        </div>
      </div>

      <header className={`siteHeader ${scrolled ? "isScrolled" : ""}`}>
        <div className="container headerInner">
          <a className="brandLogoLink" href="#inicio" aria-label="Perfumería Azul, ir al inicio">
            <img className="brandLogo" src="/logo-azul.png" alt="Perfumería Azul" width={240} height={268} />
          </a>

          <nav className="desktopNav" aria-label="Navegación principal">
            <a href="#coleccion">Colección</a>
            <a href="#esencia">Nuestra esencia</a>
            <a href="#ritual">El ritual</a>
          </nav>

          <div className="headerActions">
            <button type="button" className="headerIconBtn" onClick={focusSearch} aria-label="Buscar fragancias">
              <Search size={19} />
            </button>
            <a
              className="headerIconBtn headerWhatsapp"
              href={generalWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Asesoría por WhatsApp"
            >
              <MessageCircle size={19} />
            </a>
            <button
              type="button"
              className="bagButton"
              onClick={() => {
                setToast(null);
                setOrder(null);
                setCartStep("bag");
                setCartOpen(true);
              }}
              aria-label={`Abrir bolsa de compras, ${cartCount} ${cartCount === 1 ? "producto" : "productos"}`}
            >
              <ShoppingBag size={18} />
              <span className="bagButtonLabel">Bolsa</span>
              <span className="bagCount" key={cartCount}>
                {cartCount}
              </span>
            </button>
            <button
              type="button"
              className="headerIconBtn mobileMenuBtn"
              onClick={() => {
                setToast(null);
                setMenuOpen(true);
              }}
              aria-label="Abrir menú"
            >
              <Menu size={22} />
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div
          className="mobileNavOverlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setMenuOpen(false);
          }}
        >
          <aside className="mobileNavPanel" role="dialog" aria-modal="true" aria-label="Menú de navegación">
            <div className="mobileNavTop">
              <img src="/logo-azul.png" alt="Perfumería Azul" width={240} height={268} />
              <button type="button" className="iconBtn" onClick={() => setMenuOpen(false)} aria-label="Cerrar menú">
                <X size={21} />
              </button>
            </div>
            <nav className="mobileNavLinks" aria-label="Navegación móvil">
              <a href="#coleccion" onClick={() => setMenuOpen(false)}>
                <span>01</span> Colección <ArrowRight size={17} />
              </a>
              <a href="#esencia" onClick={() => setMenuOpen(false)}>
                <span>03</span> Nuestra esencia <ArrowRight size={17} />
              </a>
              <a href="#ritual" onClick={() => setMenuOpen(false)}>
                <span>04</span> El ritual <ArrowRight size={17} />
              </a>
            </nav>
            <div className="mobileNavFoot">
              <p>¿Te ayudamos a elegir?</p>
              <a className="btn btnWhatsApp" href={generalWhatsappUrl} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={17} /> Escríbenos por WhatsApp
              </a>
            </div>
          </aside>
        </div>
      )}

      <main>
        <section id="inicio" className="hero">
          <div className="heroTexture" aria-hidden="true" />
          <div className="container heroInner">
            <div className="heroCopy">
              <span className="eyebrow heroEyebrow">
                <span className="eyebrowLine" aria-hidden="true" />
                PERFUMERÍA AZUL
                <Sparkles size={13} aria-hidden="true" />
              </span>
              <h1>
                Encuentra tu
                <em>fragancia ideal.</em>
              </h1>
              <p className="heroLead">
                Originales, réplicas 1.1 y perfumes clásicos preparados.
                <strong> Calidad y opciones para cada estilo.</strong>
              </p>
              <div className="heroActions">
                <a className="btn btnPrimary" href="#coleccion">
                  Explorar la colección <ArrowRight size={17} />
                </a>
              </div>
              <div className="heroMeta" aria-label="Características de la colección">
                <span>
                  <Check size={13} /> Opciones de calidad
                </span>
                <span>
                  <Check size={13} /> Pagos a 2 cuotas quincenales
                </span>
                <span>
                  <Check size={13} /> Envíos a toda Colombia
                </span>
              </div>
            </div>

            <div className="heroVisual" aria-label="Perfumes disponibles en Perfumería Azul">
              <div className="heroHalo" aria-hidden="true" />
              <span className="heroGiantWord" aria-hidden="true">AZUL</span>
              <div className="heroOfferList">
                <article className="heroOfferCard">
                  <span className="heroOfferNumber">01</span>
                  <div>
                    <small>CALIDAD Y AUTENTICIDAD</small>
                    <h2>Perfumes totalmente originales</h2>
                    <p>Club de Nuit · Ameer Al Oud · Bad Boy · 212 VIP Black</p>
                    <b>Manejamos cantidades de 100 ml</b>
                  </div>
                </article>
                <article className="heroOfferCard">
                  <span className="heroOfferNumber">02</span>
                  <div>
                    <small>CALIDAD PREMIUM</small>
                    <h2>Réplicas 1.1</h2>
                    <p>Fahrenheit · Nautica Voyage · Tommy · Invictus</p>
                    <b>Aroma muy cercano al original · 100 ml</b>
                  </div>
                </article>
                <article className="heroOfferCard">
                  <span className="heroOfferNumber">03</span>
                  <div>
                    <small>MUY BUENA CALIDAD · EXCELENTE PRECIO</small>
                    <h2>Perfumes clásicos preparados</h2>
                    <p>En el envase que desees</p>
                    <b>30 ml · 50 ml · 100 ml</b>
                  </div>
                </article>
                <div className="heroPaymentInfo">
                  <strong>Precios de contado · Pagos a 2 cuotas quincenales</strong>
                  <span>No aplica para preparados</span>
                </div>
              </div>
            </div>
          </div>
          <a className="heroScroll" href="#coleccion" aria-label="Bajar a la colección">
            <span>Descubre Azul</span>
            <ArrowDown size={16} />
          </a>
        </section>

        <div className="scentRibbon" aria-hidden="true">
          <div className="scentRibbonTrack">
            {[...Array(2)].flatMap((_, group) =>
              ["Cítricos & frescos", "Florales", "Amaderados", "Orientales", "Sets de regalo"].map((item) => (
                <span key={`${group}-${item}`}>
                  {item} <i>✦</i>
                </span>
              )),
            )}
          </div>
        </div>

        <section id="coleccion" className="collectionSection section">
          <div className="container">
            <div className="sectionHeader collectionHeader" data-reveal>
              <div>
                <span className="eyebrow">
                  <span className="eyebrowLine" aria-hidden="true" /> LA COLECCIÓN
                </span>
                <h2>
                  Una firma para cada{" "}
                  <br />
                  versión de <em>ti.</em>
                </h2>
              </div>
            </div>

            <div className="catalogToolbar" data-reveal>
              <div className="familyTabs" role="group" aria-label="Filtrar por familia olfativa">
                {familyFilters.map((filter) => {
                  const count = filter.id === "todos" ? products.length : products.filter((p) => p.family === filter.id).length;
                  return (
                    <button
                      type="button"
                      key={filter.id}
                      className={family === filter.id ? "isActive" : ""}
                      onClick={() => setFamily(filter.id)}
                      aria-pressed={family === filter.id}
                    >
                      {filter.label}
                      <sup>{String(count).padStart(2, "0")}</sup>
                    </button>
                  );
                })}
              </div>
              <div className="catalogTools">
                <label className="catalogSearch">
                  <Search size={17} aria-hidden="true" />
                  <span className="srOnly">Buscar fragancias</span>
                  <input
                    ref={searchRef}
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Busca por nombre o nota..."
                  />
                  {query && (
                    <button type="button" onClick={() => setQuery("")} aria-label="Limpiar búsqueda">
                      <X size={14} />
                    </button>
                  )}
                </label>
                <label className="sortSelect">
                  <span className="srOnly">Ordenar productos</span>
                  <select value={sort} onChange={(event) => setSort(event.target.value as SortMode)}>
                    <option value="featured">Selección Azul</option>
                    <option value="price-asc">Precio: menor a mayor</option>
                    <option value="price-desc">Precio: mayor a menor</option>
                  </select>
                </label>
              </div>
            </div>

            {visibleCategories.length > 0 && (
              <div className="categoryFilterBar" data-reveal>
                <div className="categoryFilterRow">
                  <span className="categoryFilterLabel">Explora por categoría</span>
                  <div className="categoryChips" role="group" aria-label="Filtrar por categoría">
                    <button
                      type="button"
                      className={categoryId === "all" ? "isActive" : ""}
                      onClick={() => {
                        setCategoryId("all");
                        setSubcategoryId("all");
                      }}
                      aria-pressed={categoryId === "all"}
                    >
                      Todas
                    </button>
                    {visibleCategories.map((category) => {
                      const count = products.filter((product) => product.categoryId === category.id).length;
                      return (
                        <button
                          type="button"
                          key={category.id}
                          className={categoryId === category.id ? "isActive" : ""}
                          onClick={() => {
                            setCategoryId(category.id);
                            setSubcategoryId("all");
                          }}
                          aria-pressed={categoryId === category.id}
                        >
                          {category.name}
                          <sup>{String(count).padStart(2, "0")}</sup>
                        </button>
                      );
                    })}
                  </div>
                </div>
                {selectedCategory && visibleSubcategories.length > 0 && (
                  <div className="subcategoryFilterRow">
                    <span className="categoryFilterLabel">{selectedCategory.name}</span>
                    <div className="subcategoryChips" role="group" aria-label="Filtrar por subcategoría">
                      <button
                        type="button"
                        className={subcategoryId === "all" ? "isActive" : ""}
                        onClick={() => setSubcategoryId("all")}
                        aria-pressed={subcategoryId === "all"}
                      >
                        Todas las subcategorías
                      </button>
                      {visibleSubcategories.map((subcategory) => {
                        const count = products.filter((product) => product.subcategoryId === subcategory.id).length;
                        return (
                          <button
                            type="button"
                            key={subcategory.id}
                            className={subcategoryId === subcategory.id ? "isActive" : ""}
                            onClick={() => setSubcategoryId(subcategory.id)}
                            aria-pressed={subcategoryId === subcategory.id}
                          >
                            {subcategory.name}
                            <sup>{String(count).padStart(2, "0")}</sup>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="catalogMeta" aria-live="polite">
              <span>
                {filtered.length} {filtered.length === 1 ? "fragancia" : "fragancias"}
              </span>
              <span className="catalogMetaNote">Toca una fragancia para descubrir sus notas</span>
            </div>

            {filtered.length > 0 ? (
              <div className="productGrid">
                {filtered.map((product) => (
                  <article className="productCard" key={product.id}>
                    <button
                      type="button"
                      className="productMedia"
                      style={{ background: product.tone.background }}
                      onClick={() => openDetail(product)}
                      aria-label={`Ver detalles de ${product.name}`}
                    >
                      {product.badge && <span className="productBadge">{product.badge}</span>}
                      <span className="mediaWord" aria-hidden="true">
                        {product.name.split(" ")[0]}
                      </span>
                      <img src={product.image} alt={product.imageAlt} loading="lazy" width={900} height={1100} />
                      <span className="quickViewBubble" aria-hidden="true">
                        <ArrowUpRight size={18} />
                      </span>
                    </button>
                    <div className="productInfo">
                      <span className="productFamily" style={{ color: product.tone.accent }}>
                        {productFamilyLabel(product)}
                      </span>
                      <h3>
                        <button type="button" onClick={() => openDetail(product)}>
                          {product.name}
                        </button>
                      </h3>
                      <p className="productTagline">{product.tagline}</p>
                      <div className="productMeta">
                        <span>{product.concentration}</span>
                        <span>{product.options.map((option) => option.label).join(" · ")}</span>
                      </div>
                      <div className="productBottom">
                        <div className="productPrice">
                          {product.options.length > 1 && <small>Desde</small>}
                          <strong>{formatPrice(getLowestPrice(product))}</strong>
                        </div>
                        {product.options.length === 1 ? (
                          <button
                            type="button"
                            className="addBtn"
                            onClick={() => addToCart(product, product.options[0])}
                            aria-label={`Añadir ${product.name} a la bolsa`}
                          >
                            Añadir <Plus size={15} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="addBtn"
                            onClick={() => openDetail(product)}
                            aria-label={`Elegir tamaño de ${product.name}`}
                          >
                            Elegir <ArrowRight size={15} />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="emptyResults">
                <Sparkles size={26} />
                <h3>No encontramos esa combinación.</h3>
                <p>Prueba con otra nota o vuelve a ver la colección completa.</p>
                <button
                  type="button"
                  className="btn btnDark"
                  onClick={() => {
                    setQuery("");
                    setFamily("todos");
                    setCategoryId("all");
                    setSubcategoryId("all");
                  }}
                >
                  Limpiar filtros
                </button>
              </div>
            )}

          </div>
        </section>


        <section id="esencia" className="storySection section">
          <div className="container storyGrid">
            <div className="storyVisual" data-reveal>
              <div className="storyBackShape" aria-hidden="true" />
              <div className="storyPhotoFrame">
                <img
                  src="/images/esencia-ambar.webp"
                  alt="Frasco de perfume ámbar sobre lino iluminado por el sol"
                  width={1000}
                  height={1500}
                  loading="lazy"
                />
              </div>
              <div className="storyQuoteCard">
                <span>MANIFIESTO AZUL</span>
                <p>
                  “Una fragancia no se ve.
                  <em> Se recuerda.”</em>
                </p>
              </div>
              <div className="storyCircleSeal" aria-hidden="true">
                <Sparkles size={20} />
                <span>ESENCIA · AZUL · ESENCIA · AZUL ·</span>
              </div>
            </div>

            <div className="storyCopy" data-reveal>
              <span className="eyebrow">
                <span className="eyebrowLine" aria-hidden="true" /> NUESTRA ESENCIA
              </span>
              <h2>
                Lo que no se ve,{" "}
                <br />
                <em>permanece.</em>
              </h2>
              <p className="storyLead">
                Creemos en el poder de una firma invisible. En ese aroma que llega antes que tú, que se queda cuando
                te vas y que convierte un momento cualquiera en algo inolvidable.
              </p>
              <p>
                Perfumería Azul nace de una idea sencilla: que elegir tu perfume también es una forma de contar quién
                eres. Por eso reunimos composiciones equilibradas, ingredientes de calidad y frascos que dan ganas de
                dejar a la vista.
              </p>

              <div className="storyPillars">
                <div>
                  <span>01</span>
                  <div>
                    <b>Composiciones con alma</b>
                    <small>Capas que evolucionan contigo durante horas.</small>
                  </div>
                </div>
                <div>
                  <span>02</span>
                  <div>
                    <b>Detalles que enamoran</b>
                    <small>Frascos pensados para lucir en tu tocador.</small>
                  </div>
                </div>
                <div>
                  <span>03</span>
                  <div>
                    <b>Una experiencia cercana</b>
                    <small>Te acompañamos a elegir y a confirmar tu pedido.</small>
                  </div>
                </div>
              </div>

              <a className="textArrowLink" href="#coleccion">
                Descubrir las fragancias <ArrowRight size={16} />
              </a>
            </div>
          </div>
        </section>

        <section id="ritual" className="ritualSection">
          <div className="container">
            <div className="ritualHeader" data-reveal>
              <div>
                <span className="eyebrow">
                  <span className="eyebrowLine" aria-hidden="true" /> EL RITUAL AZUL
                </span>
                <h2>
                  Elegir tu próximo aroma,{" "}
                  <br />
                  <em>sin prisa.</em>
                </h2>
              </div>
              <p>
                Comprar en Perfumería Azul es tan sencillo como elegir, escribirnos y recibir tu pedido en casa. Sin
                complicaciones, con atención de principio a fin.
              </p>
            </div>

            <div className="ritualSteps">
              <article data-reveal>
                <span className="ritualNumber">01</span>
                <div className="ritualIcon">
                  <Heart size={22} />
                </div>
                <h3>Encuentra tu favorito</h3>
                <p>Explora la colección y guarda tus favoritos en la bolsa.</p>
              </article>
              <article data-reveal>
                <span className="ritualNumber">02</span>
                <div className="ritualIcon">
                  <ShoppingBag size={22} />
                </div>
                <h3>Cuéntanos tus datos</h3>
                <p>Indica a dónde y a nombre de quién enviamos tu pedido. Solo toma un momento.</p>
              </article>
              <article data-reveal>
                <span className="ritualNumber">03</span>
                <div className="ritualIcon">
                  <MessageCircle size={22} />
                </div>
                <h3>Confirma por WhatsApp</h3>
                <p>Recibirás el resumen listo para enviarnos. Coordinamos entrega y pago directamente contigo.</p>
              </article>
            </div>

            <div className="ritualCta" data-reveal>
              <div>
                <span>¿TU PRIMERA VEZ EN AZUL?</span>
                <h3>Deja que tu intuición te guíe.</h3>
              </div>
              <a className="btn btnPrimary" href="#coleccion">
                <ArrowRight size={16} /> Explorar la colección
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer id="contacto" className="siteFooter">
        <div className="container">
          <div className="footerTop">
            <div className="footerBrandBlock">
              <img src="/logo-azul-light.png" alt="Perfumería Azul" width={240} height={268} />
              <p>Fragancias para dejar huella. Elige tu firma invisible y llévala a donde vayas.</p>
              <a className="footerWhatsapp" href={generalWhatsappUrl} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={17} /> Hablemos por WhatsApp
              </a>
            </div>
            <div className="footerLinks">
              <div>
                <span>EXPLORAR</span>
                <a href="#coleccion">La colección</a>
                <a href="#esencia">Nuestra esencia</a>
                <a href="#ritual">Cómo comprar</a>
              </div>
              <div>
                <span>INFORMACIÓN</span>
                <a href="/legal/privacidad">Política de privacidad</a>
                <a href="/legal/terminos">Términos y condiciones</a>
                <a href="/legal/cambios">Cambios y devoluciones</a>
              </div>
              <div>
                <span>ATENCIÓN</span>
                <p>Atención personalizada</p>
                <p>Pedidos y asesoría por WhatsApp</p>
                <p>Envíos a toda Colombia</p>
              </div>
            </div>
          </div>
          <div className="footerBottom">
            <span>© {new Date().getFullYear()} Perfumería Azul. Todos los derechos reservados.</span>
            <span className="footerMotto">
              Hecho con esencia <i>✦</i> Colombia
            </span>
          </div>
        </div>
      </footer>

      <a
        className="floatingWhatsapp"
        href={generalWhatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Asesoría por WhatsApp"
      >
        <MessageCircle size={23} />
        <span>¿Te ayudamos a elegir?</span>
      </a>

      {toast && !cartOpen && !detail && !menuOpen && (
        <div className="toast" role="status" aria-live="polite">
          <CheckCircle2 size={19} />
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => {
              setToast(null);
              setOrder(null);
              setCartStep("bag");
              setCartOpen(true);
            }}
          >
            Ver bolsa
          </button>
          <button type="button" className="toastClose" onClick={() => setToast(null)} aria-label="Cerrar aviso">
            <X size={15} />
          </button>
        </div>
      )}

      {detail && activeOption && (
        <div
          className="overlay productOverlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDetail(null);
          }}
        >
          <section className="productModal" role="dialog" aria-modal="true" aria-labelledby="detail-title">
            <button type="button" className="iconBtn modalClose" onClick={() => setDetail(null)} aria-label="Cerrar detalles">
              <X size={21} />
            </button>
            <div className="detailVisual" style={{ background: detail.tone.background }}>
              <span className="detailWord" aria-hidden="true">
                {detail.name.split(" ")[0]}
              </span>
              <span className="detailFamilyTag">{detail.olfactiveFamily}</span>
              <img src={detail.image} alt={detail.imageAlt} width={900} height={1100} />
            </div>
            <div className="detailContent">
              <span className="eyebrow">{detail.badge || "COLECCIÓN AZUL"}</span>
              <h2 id="detail-title">{detail.name}</h2>
              <p className="detailConcentration">{detail.concentration}</p>
              <p className="detailTagline">{detail.tagline}</p>
              <p className="detailDescription">{detail.description}</p>

              <div className="notesBlock">
                <div className="notesBlockTitle">
                  <span>PIRÁMIDE OLFATIVA</span>
                  <i aria-hidden="true" />
                </div>
                <div className="notesGrid">
                  <div>
                    <small>{detail.family === "sets" ? "CONTIENE" : "SALIDA"}</small>
                    {detail.notes.top.map((note) => (
                      <span key={note}>{note}</span>
                    ))}
                  </div>
                  <div>
                    <small>{detail.family === "sets" ? "INCLUYE" : "CORAZÓN"}</small>
                    {detail.notes.heart.map((note) => (
                      <span key={note}>{note}</span>
                    ))}
                  </div>
                  <div>
                    <small>{detail.family === "sets" ? "EXPERIENCIA" : "FONDO"}</small>
                    {detail.notes.base.map((note) => (
                      <span key={note}>{note}</span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="detailMeters" aria-label="Características de la fragancia">
                {[
                  { label: "Intensidad", value: detail.intensity },
                  { label: "Duración", value: detail.longevity },
                  { label: "Estela", value: detail.trail },
                ].map((meter) => (
                  <div key={meter.label}>
                    <span>{meter.label}</span>
                    <div className="meterDots" aria-hidden="true">
                      {[1, 2, 3, 4, 5].map((dot) => (
                        <i key={dot} className={dot <= meter.value ? "isFilled" : ""} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="optionPicker">
                <div className="optionHeader">
                  <span>ELIGE TU TAMAÑO</span>
                  <small>{activeOption.stock <= 5 ? `Solo ${activeOption.stock} unidades` : "Disponible"}</small>
                </div>
                <div className="optionPills">
                  {detail.options.map((option) => (
                    <button
                      type="button"
                      key={option.id}
                      className={activeOption.id === option.id ? "isActive" : ""}
                      onClick={() => {
                        setDetailOptionId(option.id);
                        setDetailQty(1);
                      }}
                      aria-pressed={activeOption.id === option.id}
                    >
                      <b>{option.label}</b>
                      <span>{formatPrice(option.price)}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="detailPurchase">
                <div className="qtyPicker">
                  <button
                    type="button"
                    onClick={() => setDetailQty((qty) => Math.max(1, qty - 1))}
                    disabled={detailQty <= 1}
                    aria-label="Restar una unidad"
                  >
                    <Minus size={15} />
                  </button>
                  <span aria-live="polite">{detailQty}</span>
                  <button
                    type="button"
                    onClick={() => setDetailQty((qty) => Math.min(activeOption.stock, qty + 1))}
                    disabled={detailQty >= activeOption.stock}
                    aria-label="Sumar una unidad"
                  >
                    <Plus size={15} />
                  </button>
                </div>
                <button
                  type="button"
                  className="btn btnDark detailAddBtn"
                  onClick={() => addToCart(detail, activeOption, detailQty)}
                >
                  Añadir a la bolsa
                  <span>{formatPrice(activeOption.price * detailQty)}</span>
                </button>
              </div>
              <p className="detailShipping">
                <Truck size={15} /> Envíos a toda Colombia. Coordinamos entrega y pago por WhatsApp.
              </p>
            </div>
          </section>
        </div>
      )}

      {cartOpen && (
        <div
          className="overlay cartOverlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeCart();
          }}
        >
          <aside className="cartDrawer" role="dialog" aria-modal="true" aria-labelledby="bag-title">
            <div className="drawerHeader">
              <div>
                <span className="eyebrow">
                  {cartStep === "success" ? "GRACIAS POR ELEGIR AZUL" : "TU SELECCIÓN"}
                </span>
                <h2 id="bag-title">{cartStep === "success" ? "Pedido listo" : cartStep === "details" ? "Tus datos" : "Tu bolsa"}</h2>
              </div>
              <button type="button" className="iconBtn" onClick={closeCart} aria-label="Cerrar bolsa">
                <X size={21} />
              </button>
            </div>

            {cartStep === "success" && order ? (
              <div className="orderSuccess">
                <div className="successIcon">
                  <CheckCircle2 size={34} />
                </div>
                <span className="orderKicker">PEDIDO PREPARADO</span>
                <h3>Tu pedido está listo para enviar.</h3>
                <button type="button" className="orderCode" onClick={copyOrder}>
                  <span>{order.code}</span>
                  <small>Código de tu pedido</small>
                </button>
                <div className="successTotals">
                  <span>
                    {order.count} {order.count === 1 ? "fragancia" : "fragancias"}
                  </span>
                  <strong>{formatPrice(order.total)}</strong>
                </div>
                <p className="successHelp">
                  {hasWhatsappNumber
                    ? "Tu pedido quedó registrado. Abre WhatsApp y envíanos el resumen para confirmar disponibilidad, envío y pago."
                    : "Tu pedido quedó registrado. Abre WhatsApp, elige el contacto de Perfumería Azul y envíanos el resumen para confirmar tu compra."}
                </p>
                <a className="btn btnWhatsApp btnFull" href={order.url} target="_blank" rel="noopener noreferrer">
                  <MessageCircle size={18} /> Abrir WhatsApp con mi pedido
                </a>
                <button type="button" className="btn btnOutline btnFull" onClick={copyOrder}>
                  {copied ? <Check size={17} /> : <Copy size={17} />}
                  {copied ? "Resumen copiado" : "Copiar resumen del pedido"}
                </button>
                <button
                  type="button"
                  className="successContinue"
                  onClick={() => {
                    setOrder(null);
                    setCartOpen(false);
                    setCartStep("bag");
                  }}
                >
                  Seguir explorando <ArrowRight size={15} />
                </button>
              </div>
            ) : cartLines.length === 0 ? (
              <div className="emptyCart">
                <div className="emptyCartIcon">
                  <ShoppingBag size={28} />
                </div>
                <h3>Tu próxima firma te espera.</h3>
                <p>Aún no hay fragancias en tu bolsa. Empieza por la colección o descubre tu aroma ideal.</p>
                <button
                  type="button"
                  className="btn btnDark"
                  onClick={() => {
                    setCartOpen(false);
                    document.getElementById("coleccion")?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  Explorar la colección <ArrowRight size={16} />
                </button>
              </div>
            ) : cartStep === "bag" ? (
              <>
                <div className="cartSteps" aria-hidden="true">
                  <span className="isActive">01 Bolsa</span>
                  <i />
                  <span>02 Datos</span>
                  <i />
                  <span>03 WhatsApp</span>
                </div>
                <div className="cartItems">
                  {cartLines.map((line) => (
                    <div className="cartItem" key={cartLineKey(line)}>
                      <div className="cartThumb" style={{ background: line.product.tone.background }}>
                        <img src={line.product.image} alt="" width={900} height={1100} />
                      </div>
                      <div className="cartItemInfo">
                        <span>{line.product.olfactiveFamily}</span>
                        <b>{line.product.name}</b>
                        <small>
                          {line.option.label} · {formatPrice(line.option.price)} c/u
                        </small>
                        <div className="cartItemBottom">
                          <div className="qtyPicker qtyPickerSmall">
                            <button
                              type="button"
                              onClick={() => updateQuantity(line, line.quantity - 1)}
                              aria-label={`Restar una unidad de ${line.product.name}`}
                            >
                              <Minus size={13} />
                            </button>
                            <span>{line.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(line, line.quantity + 1)}
                              disabled={line.quantity >= line.option.stock}
                              aria-label={`Sumar una unidad de ${line.product.name}`}
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                          <button
                            type="button"
                            className="removeLine"
                            onClick={() => updateQuantity(line, 0)}
                            aria-label={`Quitar ${line.product.name} de la bolsa`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                      <strong>{formatPrice(line.lineTotal)}</strong>
                    </div>
                  ))}
                </div>
                <div className="cartSummary">
                  <div>
                    <span>Subtotal</span>
                    <b>{formatPrice(cartTotal)}</b>
                  </div>
                  <div>
                    <span>Envío</span>
                    <em>Se coordina al confirmar</em>
                  </div>
                  <div className="cartTotal">
                    <span>Total del pedido</span>
                    <strong>{formatPrice(cartTotal)}</strong>
                  </div>
                  <button type="button" className="btn btnDark btnFull" onClick={goToDetails}>
                    Continuar con mis datos <ArrowRight size={16} />
                  </button>
                  <p className="secureNote">
                    <MessageCircle size={14} /> Pedido asistido por WhatsApp. No se realiza ningún cobro en esta página.
                  </p>
                </div>
              </>
            ) : (
              <form className="checkoutForm" onSubmit={submitOrder} noValidate>
                <button type="button" className="formBack" onClick={() => setCartStep("bag")}>
                  <ArrowLeft size={15} /> Volver a la bolsa
                </button>
                <div className="cartSteps" aria-hidden="true">
                  <span>01 Bolsa</span>
                  <i />
                  <span className="isActive">02 Datos</span>
                  <i />
                  <span>03 WhatsApp</span>
                </div>
                <p className="checkoutIntro">
                  Completa tus datos para preparar el mensaje con tu pedido. Lo revisarás y enviarás desde tu WhatsApp.
                </p>
                <div className="formGrid">
                  <label>
                    Nombre completo <i>*</i>
                    <input
                      value={customer.name}
                      onChange={(event) => setCustomer({ ...customer, name: event.target.value })}
                      placeholder="¿A nombre de quién enviamos?"
                      autoComplete="name"
                      required
                    />
                  </label>
                  <label>
                    WhatsApp <i>*</i>
                    <input
                      value={customer.phone}
                      onChange={(event) => setCustomer({ ...customer, phone: event.target.value })}
                      placeholder="Ej. 300 123 4567"
                      inputMode="tel"
                      autoComplete="tel"
                      required
                    />
                  </label>
                  <label>
                    Tipo de identificación <i>*</i>
                    <select
                      value={customer.identificationType}
                      onChange={(event) =>
                        setCustomer({ ...customer, identificationType: event.target.value as Customer["identificationType"] })
                      }
                      required
                    >
                      <option value="cedula">Cédula</option>
                      <option value="nit">NIT</option>
                    </select>
                  </label>
                  <label>
                    Número de identificación <i>*</i>
                    <input
                      value={customer.identificationNumber}
                      onChange={(event) => setCustomer({ ...customer, identificationNumber: event.target.value })}
                      placeholder="Número de cédula o NIT"
                      inputMode="numeric"
                      autoComplete="off"
                      required
                    />
                  </label>
                  <label>
                    Ciudad <i>*</i>
                    <input
                      value={customer.city}
                      onChange={(event) => setCustomer({ ...customer, city: event.target.value })}
                      placeholder="Ej. Bogotá"
                      autoComplete="address-level2"
                      required
                    />
                  </label>
                  <label className="formFull">
                    Dirección de entrega <i>*</i>
                    <input
                      value={customer.address}
                      onChange={(event) => setCustomer({ ...customer, address: event.target.value })}
                      placeholder="Calle, número, barrio y referencias"
                      autoComplete="street-address"
                      required
                    />
                  </label>
                  <label className="formFull">
                    Notas del pedido <small>Opcional</small>
                    <textarea
                      value={customer.notes}
                      onChange={(event) => setCustomer({ ...customer, notes: event.target.value })}
                      placeholder="¿Es para regalo? ¿Tienes alguna indicación especial?"
                      rows={3}
                    />
                  </label>
                </div>
                {formError && (
                  <p className="formError" role="alert">
                    {formError}
                  </p>
                )}
                <div className="checkoutTotals">
                  <div>
                    <span>
                      {cartCount} {cartCount === 1 ? "fragancia" : "fragancias"}
                    </span>
                    <b>{formatPrice(cartTotal)}</b>
                  </div>
                  <small>El envío se coordina al confirmar tu pedido.</small>
                </div>
                <button type="submit" className="btn btnWhatsApp btnFull checkoutSubmit" disabled={sending}>
                  <MessageCircle size={18} /> {sending ? "Registrando pedido..." : "Preparar pedido en WhatsApp"}
                </button>
                <p className="secureNote">
                  <Check size={13} /> No se realiza ningún cobro aquí. Revisarás el mensaje antes de enviarlo.
                </p>
              </form>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
