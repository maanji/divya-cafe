import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import {
  Home as HomeIcon,
  UtensilsCrossed,
  ShoppingBag,
  ClipboardList,
  Search,
  Plus,
  Minus,
  ArrowLeft,
  ArrowRight,
  Check,
  Store,
  Bike,
  Wallet,
  Banknote,
  Phone,
  User,
  Trash2,
  Flame,
  Lock,
  LogOut,
  ClipboardCheck,
  BarChart3,
  Settings as SettingsIcon,
  Pencil,
  X,
  ImagePlus,
  LayoutDashboard,
  Users as UsersIcon,
  Printer,
  Download,
  FileSpreadsheet,
  MessageSquare,
  Clock,
  EyeOff,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import * as XLSX from "xlsx";

// Point this at your deployed backend, e.g. "https://api.yourdomain.com/api"
// VITE_API_BASE comes from .env.development / .env.production (see those
// files) — set at build time, never hardcoded here.
const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4003/api";

const ORANGE = "#f2711c";

async function api(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

async function apiUpload(path, formData, token) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Upload failed");
  return data;
}

// ---------------------------------------------------------------------------
// Small building blocks
// ---------------------------------------------------------------------------

function Pill({ children, active, onClick, icon }) {
  return (
    <button
      onClick={onClick}
      className={
        "shrink-0 flex items-center gap-1.5 px-4 py-2.5 rounded-full text-[15px] font-medium transition-colors " +
        (active ? "text-white" : "bg-stone-100 text-stone-700 hover:bg-stone-200")
      }
      style={active ? { backgroundColor: ORANGE } : undefined}
    >
      {icon}
      {children}
    </button>
  );
}

function AddButton({ onClick, small }) {
  return (
    <button
      onClick={onClick}
      className={
        "flex items-center gap-1 rounded-full text-white font-semibold active:scale-95 transition-transform " +
        (small ? "px-3.5 py-1.5 text-sm" : "px-4 py-2 text-sm")
      }
      style={{ backgroundColor: ORANGE }}
    >
      <Plus size={16} strokeWidth={2.75} />
      Add
    </button>
  );
}

function Stepper({ value, onDec, onInc }) {
  return (
    <div className="flex items-center gap-4 bg-stone-100 rounded-full px-3 py-1.5">
      <button onClick={onDec} className="text-stone-700">
        <Minus size={18} />
      </button>
      <span className="font-semibold w-4 text-center">{value}</span>
      <button onClick={onInc} className="text-stone-700">
        <Plus size={18} />
      </button>
    </div>
  );
}

function Toggle({ checked, onChange }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={"w-12 h-7 rounded-full flex items-center px-1 transition-colors " + (checked ? "" : "bg-stone-300")}
      style={checked ? { backgroundColor: ORANGE } : undefined}
    >
      <div
        className={"w-5 h-5 rounded-full bg-white transition-transform " + (checked ? "translate-x-5" : "translate-x-0")}
      />
    </button>
  );
}

function FoodCard({ item, qty, onAdd, onDec, onInc }) {
  return (
    <div className="rounded-2xl border border-stone-200 overflow-hidden bg-white flex flex-col">
      <div className="relative aspect-square">
        <img src={item.image_url} alt={item.name} loading="lazy" decoding="async" className="w-full h-full object-cover bg-stone-100" />
        {!!item.popular && (
          <span
            className="absolute top-2.5 left-2.5 flex items-center gap-1 text-white text-xs font-semibold px-2.5 py-1 rounded-full"
            style={{ backgroundColor: ORANGE }}
          >
            <Flame size={12} fill="white" /> Popular
          </span>
        )}
      </div>
      <div className="p-3.5 flex flex-col gap-2 flex-1">
        <div>
          <h3 className="font-bold text-stone-900 leading-tight">{item.name}</h3>
          <p className="text-sm text-stone-500 mt-0.5">{item.description}</p>
        </div>
        <div className="mt-auto flex items-center justify-between pt-1">
          <span className="text-lg font-bold" style={{ color: ORANGE }}>
            ₹{item.price}
          </span>
          {qty > 0 ? <Stepper value={qty} onDec={onDec} onInc={onInc} /> : <AddButton onClick={onAdd} small />}
        </div>
      </div>
    </div>
  );
}

function BottomNav({ tab, setTab, cartCount }) {
  const items = [
    { id: "home", label: "Home", icon: HomeIcon },
    { id: "menu", label: "Menu", icon: UtensilsCrossed },
    { id: "cart", label: "Cart", icon: ShoppingBag, badge: cartCount },
    { id: "track", label: "Track", icon: ClipboardList },
  ];
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-stone-200 flex justify-around py-2.5 max-w-md mx-auto">
      {items.map(({ id, label, icon: Icon, badge }) => {
        const active = tab === id;
        return (
          <button key={id} onClick={() => setTab(id)} className="flex flex-col items-center gap-1 px-4 relative">
            <div className="relative">
              <Icon size={24} strokeWidth={active ? 2.4 : 1.8} color={active ? ORANGE : "#78716c"} />
              {badge > 0 && (
                <span
                  className="absolute -top-1.5 -right-2 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center"
                  style={{ backgroundColor: ORANGE }}
                >
                  {badge}
                </span>
              )}
            </div>
            <span className="text-xs font-medium" style={{ color: active ? ORANGE : "#78716c" }}>
              {label}
            </span>
            {active && <div className="h-0.5 w-8 rounded-full mt-0.5" style={{ backgroundColor: ORANGE }} />}
          </button>
        );
      })}
    </div>
  );
}

function ClosedBanner() {
  return (
    <div className="mx-5 mt-4 bg-red-50 border border-red-200 text-red-700 text-sm font-medium rounded-xl px-4 py-3 text-center">
      Restaurant is currently closed.
      <br />
      Please come back later.
    </div>
  );
}

const CHART_COLORS = [ORANGE, "#16a34a", "#2563eb", "#9333ea", "#dc2626", "#0891b2"];

// ---------------------------------------------------------------------------
// Customer screens
// ---------------------------------------------------------------------------

function HomeScreen({ menu, categories, cart, addItem, decItem, incItem, goMenu, goLogin, storeOpen }) {
  const popular = menu.filter((m) => m.popular);
  return (
    <div className="px-5 pt-6 pb-6">
      <h1 className="text-2xl font-bold text-stone-900">Hey there 👋</h1>
      <p className="text-stone-500 mt-1">What are you craving today?</p>

      <button
        onClick={goMenu}
        className="mt-5 w-full flex items-center gap-3 bg-stone-100 rounded-2xl px-4 py-3.5 text-stone-400"
      >
        <Search size={20} />
        Search food...
      </button>

      <div className="grid grid-cols-4 gap-3 mt-6">
        {categories.map((c) => (
          <button key={c.id} onClick={goMenu} className="flex flex-col items-center gap-2">
            <div className="w-16 h-16 rounded-2xl bg-orange-50 flex items-center justify-center text-3xl">
              {c.emoji}
            </div>
            <span className="text-xs font-medium text-stone-700">{c.label}</span>
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between mt-8 mb-3">
        <h2 className="text-xl font-bold text-stone-900">Popular Picks</h2>
        <button onClick={goMenu} className="text-sm font-semibold flex items-center gap-1" style={{ color: ORANGE }}>
          See all <ArrowRight size={15} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {popular.map((item) => (
          <FoodCard
            key={item.id}
            item={item}
            qty={cart[item.id]?.qty || 0}
            onAdd={() => addItem(item)}
            onDec={() => decItem(item.id)}
            onInc={() => incItem(item.id)}
          />
        ))}
      </div>

      <button onClick={goLogin} className="w-full text-center text-stone-400 text-sm font-medium mt-8">
        Staff Login →
      </button>
    </div>
  );
}

function MenuScreen({ menu, categories, cart, addItem, decItem, incItem }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");

  const allCategories = [{ id: "all", label: "All", emoji: "🍽️" }, ...categories];

  const filtered = useMemo(() => {
    return menu.filter((m) => {
      const matchesCat = category === "all" || m.category_id === category;
      const matchesQuery = m.name.toLowerCase().includes(query.toLowerCase());
      return matchesCat && matchesQuery;
    });
  }, [menu, query, category]);

  return (
    <div className="px-5 pt-6 pb-6">
      <h1 className="text-3xl font-bold text-stone-900">Menu</h1>

      <div className="mt-4 flex items-center gap-3 bg-stone-100 rounded-2xl px-4 py-3.5">
        <Search size={20} className="text-stone-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search food..."
          className="bg-transparent outline-none w-full text-stone-800 placeholder:text-stone-400"
        />
      </div>

      <div className="flex gap-2.5 overflow-x-auto mt-4 pb-1 -mx-5 px-5">
        {allCategories.map((c) => (
          <Pill key={c.id} active={category === c.id} onClick={() => setCategory(c.id)} icon={<span>{c.emoji}</span>}>
            {c.label}
          </Pill>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 mt-5">
        {filtered.map((item) => (
          <FoodCard
            key={item.id}
            item={item}
            qty={cart[item.id]?.qty || 0}
            onAdd={() => addItem(item)}
            onDec={() => decItem(item.id)}
            onInc={() => incItem(item.id)}
          />
        ))}
        {filtered.length === 0 && (
          <p className="col-span-2 text-center text-stone-400 py-10">No items match your search.</p>
        )}
      </div>
    </div>
  );
}

function CartScreen({ cart, decItem, incItem, clearCart, goCheckout }) {
  const items = Object.values(cart);
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);

  if (items.length === 0) {
    return (
      <div className="px-5 pt-24 pb-6 flex flex-col items-center text-center">
        <div className="w-20 h-20 rounded-full bg-orange-50 flex items-center justify-center mb-4">
          <ShoppingBag size={32} style={{ color: ORANGE }} />
        </div>
        <h2 className="text-xl font-bold text-stone-900">Your cart is empty</h2>
        <p className="text-stone-500 mt-1">Add something tasty from the menu.</p>
      </div>
    );
  }

  return (
    <div className="px-5 pt-6 pb-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-stone-900">Your Cart</h1>
        <button onClick={clearCart} className="flex items-center gap-1.5 text-stone-500 text-sm font-medium">
          <Trash2 size={16} /> Clear
        </button>
      </div>

      <div className="flex flex-col gap-4 mt-5">
        {items.map((item) => (
          <div key={item.id} className="flex items-center gap-4 border border-stone-200 rounded-2xl p-3">
            <img src={item.image_url} alt={item.name} loading="lazy" decoding="async" className="w-16 h-16 rounded-xl object-cover bg-stone-100" />
            <div className="flex-1">
              <p className="font-bold text-stone-900">{item.name}</p>
              <p className="font-semibold mt-0.5" style={{ color: ORANGE }}>
                ₹{item.price}
              </p>
            </div>
            <Stepper value={item.qty} onDec={() => decItem(item.id)} onInc={() => incItem(item.id)} />
          </div>
        ))}
      </div>

      <div className="border border-stone-200 rounded-2xl p-4 mt-5">
        <div className="flex justify-between text-stone-600">
          <span>Items ({items.reduce((s, i) => s + i.qty, 0)})</span>
          <span>₹{subtotal}</span>
        </div>
        <div className="h-px bg-stone-200 my-3" />
        <div className="flex justify-between font-bold text-lg text-stone-900">
          <span>Estimated Total</span>
          <span>₹{subtotal}</span>
        </div>
      </div>

      <button
        onClick={goCheckout}
        className="w-full flex items-center justify-center gap-2 text-white font-bold rounded-2xl py-4 mt-5"
        style={{ backgroundColor: ORANGE }}
      >
        Proceed to Checkout <ArrowRight size={18} />
      </button>
    </div>
  );
}

function CheckoutScreen({ cart, settings, onBack, onPlaceOrder, placing }) {
  const items = Object.values(cart);
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);

  const [orderType, setOrderType] = useState("pickup");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [payment, setPayment] = useState("upi");
  const [instructions, setInstructions] = useState("");
  const [error, setError] = useState("");

  const deliveryCharge = orderType === "delivery" ? settings.delivery_charge : 0;
  const total = subtotal + deliveryCharge;
  const belowMinimum = orderType === "delivery" && subtotal < settings.min_delivery_amount;

  const handlePlaceOrder = () => {
    if (!settings.store_open) {
      setError("Restaurant is currently closed. Please come back later.");
      return;
    }
    if (belowMinimum) {
      setError(`Minimum delivery order amount is ₹${settings.min_delivery_amount}.`);
      return;
    }
    if (!name.trim()) return setError("Please enter your name");
    if (!phone.trim()) return setError("Please enter your phone number");
    setError("");
    onPlaceOrder({ name, phone, orderType, paymentMethod: payment, specialInstructions: instructions }).catch((err) =>
      setError(err.message || "Could not place order. Please try again.")
    );
  };

  return (
    <div className="px-5 pt-6 pb-6">
      <div className="flex items-center gap-4">
        <button onClick={onBack}>
          <ArrowLeft size={26} className="text-stone-900" />
        </button>
        <h1 className="text-3xl font-bold text-stone-900">Checkout</h1>
      </div>

      {!settings.store_open && (
        <p className="mt-4 text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm font-medium text-center">
          Restaurant is currently closed.
          <br />
          Please come back later.
        </p>
      )}

      <h2 className="font-bold text-stone-900 mt-6 mb-3">Order Type</h2>
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => setOrderType("pickup")}
          className={
            "flex flex-col items-center gap-2 rounded-2xl border-2 py-6 px-3 " +
            (orderType === "pickup" ? "bg-orange-50" : "border-stone-200")
          }
          style={orderType === "pickup" ? { borderColor: ORANGE } : undefined}
        >
          <Store size={26} style={{ color: ORANGE }} />
          <span className="font-bold text-stone-900">Pickup</span>
          <span className="text-stone-500 text-sm">Collect at counter</span>
        </button>
        <button
          onClick={() => settings.delivery_open && setOrderType("delivery")}
          disabled={!settings.delivery_open}
          className={
            "flex flex-col items-center gap-2 rounded-2xl border-2 py-6 px-3 " +
            (!settings.delivery_open
              ? "border-stone-200 opacity-40 cursor-not-allowed"
              : orderType === "delivery"
              ? "bg-orange-50"
              : "border-stone-200")
          }
          style={orderType === "delivery" && settings.delivery_open ? { borderColor: ORANGE } : undefined}
        >
          <Bike size={26} style={{ color: settings.delivery_open ? ORANGE : "#a8a29e" }} />
          <span className="font-bold text-stone-900">Delivery</span>
          <span className="text-stone-500 text-sm">
            {settings.delivery_open ? `₹${settings.delivery_charge} charge` : "Unavailable"}
          </span>
        </button>
      </div>
      {orderType === "delivery" && settings.delivery_open && (
        <p className="text-stone-500 text-sm mt-2">Minimum delivery order: ₹{settings.min_delivery_amount}</p>
      )}
      {belowMinimum && (
        <p className="text-red-500 text-sm mt-2 font-medium">
          Minimum delivery order amount is ₹{settings.min_delivery_amount}.
        </p>
      )}

      <h2 className="font-bold text-stone-900 mt-6 mb-2">Your Name</h2>
      <div className="flex items-center gap-3 border border-stone-200 rounded-2xl px-4 py-3.5">
        <User size={20} className="text-stone-400" />
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter your name"
          className="outline-none w-full text-stone-800 placeholder:text-stone-400"
        />
      </div>

      <h2 className="font-bold text-stone-900 mt-5 mb-2">Phone Number</h2>
      <div className="flex items-center gap-3 border border-stone-200 rounded-2xl px-4 py-3.5">
        <Phone size={20} className="text-stone-400" />
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, ""))}
          placeholder="Enter phone number"
          className="outline-none w-full text-stone-800 placeholder:text-stone-400"
        />
      </div>

      <h2 className="font-bold text-stone-900 mt-5 mb-2">Special Instructions (optional)</h2>
      <div className="flex items-start gap-3 border border-stone-200 rounded-2xl px-4 py-3.5">
        <MessageSquare size={20} className="text-stone-400 mt-0.5" />
        <textarea
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          placeholder="e.g. less spicy, no onions"
          rows={2}
          className="outline-none w-full text-stone-800 placeholder:text-stone-400 resize-none"
        />
      </div>

      <h2 className="font-bold text-stone-900 mt-6 mb-3">Payment Method</h2>
      <div className="grid grid-cols-2 gap-3">
        {[
          { id: "upi", label: "UPI", icon: Wallet, enabled: true },
          { id: "cash", label: "Cash", icon: Banknote, enabled: settings.cash_enabled },
        ].map(({ id, label, icon: Icon, enabled }) => (
          <button
            key={id}
            onClick={() => enabled && setPayment(id)}
            disabled={!enabled}
            className={
              "flex items-center justify-center gap-2 rounded-2xl border-2 py-3.5 font-semibold " +
              (!enabled
                ? "border-stone-200 opacity-40 cursor-not-allowed"
                : payment === id
                ? "bg-orange-50 text-stone-900"
                : "border-stone-200 text-stone-700")
            }
            style={payment === id && enabled ? { borderColor: ORANGE } : undefined}
          >
            <Icon size={20} style={{ color: enabled ? ORANGE : "#a8a29e" }} />
            {label}
          </button>
        ))}
      </div>
      {payment === "cash" && (
        <p className="text-stone-500 text-sm mt-2">
          Pay at the counter — your order starts once staff confirms the cash payment.
        </p>
      )}

      <div className="border border-stone-200 rounded-2xl p-4 mt-6">
        <div className="flex justify-between text-stone-600">
          <span>Subtotal ({items.reduce((s, i) => s + i.qty, 0)} items)</span>
          <span>₹{subtotal}</span>
        </div>
        <div className="flex justify-between text-stone-600 mt-2">
          <span>Delivery charge</span>
          <span>₹{deliveryCharge}</span>
        </div>
        <div className="h-px bg-stone-200 my-3" />
        <div className="flex justify-between font-bold text-lg text-stone-900">
          <span>Total</span>
          <span>₹{total}</span>
        </div>
      </div>

      {error && <p className="text-red-500 mt-4 font-medium">{error}</p>}

      <button
        onClick={handlePlaceOrder}
        disabled={placing || !settings.store_open || belowMinimum}
        className="w-full text-white font-bold rounded-2xl py-4 mt-5 disabled:opacity-60"
        style={{ backgroundColor: ORANGE }}
      >
        {placing ? "Placing order..." : `Place Order · ₹${total}`}
      </button>
    </div>
  );
}

function ConfirmScreen({ order, onTrack }) {
  const isCash = order.paymentMethod === "cash";
  return (
    <div className="px-5 pt-20 pb-6 flex flex-col items-center text-center">
      <div className="w-24 h-24 rounded-full bg-emerald-50 flex items-center justify-center mb-6">
        <div className="w-16 h-16 rounded-full border-4 border-emerald-500 flex items-center justify-center">
          <Check size={30} className="text-emerald-500" strokeWidth={3} />
        </div>
      </div>
      <h1 className="text-3xl font-bold text-stone-900">
        {isCash ? "Order Received!" : "Payment Confirmed!"}
      </h1>
      <p className="text-stone-500 mt-3">
        {isCash
          ? "Please pay cash at the counter. Your order starts once staff confirms payment."
          : "Your order is now in the kitchen queue."}
      </p>
      <p className="text-2xl font-bold mt-5" style={{ color: ORANGE }}>
        {order.orderNumber}
      </p>
      <button
        onClick={onTrack}
        className="flex items-center gap-2 text-white font-bold rounded-2xl py-4 px-8 mt-8"
        style={{ backgroundColor: ORANGE }}
      >
        Track Order <ArrowRight size={18} />
      </button>
    </div>
  );
}

// Shown when the app loads with ?payment_order=... in the URL — i.e. the
// customer has just been redirected back from the payment gateway. Polls
// our backend (which itself double-checks with the gateway) until the
// order is confirmed paid, failed, or we give up and let them retry.
const PAYMENT_POLL_INTERVAL = 2500;
const PAYMENT_POLL_MAX_TRIES = 24; // ~60 seconds

function PaymentReturnScreen({ orderNumber, onSuccess, onGiveUp }) {
  const [state, setState] = useState("checking"); // checking | paid | failed | timeout
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState("");
  const tries = useRef(0);

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      tries.current += 1;
      try {
        const result = await api(`/payments/status/${orderNumber}`);
        if (cancelled) return;
        if (result.paid) {
          setState("paid");
          return;
        }
        if (result.failed) {
          setState("failed");
          return;
        }
      } catch (err) {
        // keep polling — a transient network blip shouldn't end the flow
      }
      if (tries.current >= PAYMENT_POLL_MAX_TRIES) {
        if (!cancelled) setState("timeout");
        return;
      }
      if (!cancelled) setTimeout(poll, PAYMENT_POLL_INTERVAL);
    }

    poll();
    return () => {
      cancelled = true;
    };
  }, [orderNumber]);

  const retryPayment = async () => {
    setRetrying(true);
    setError("");
    try {
      const returnUrl = `${window.location.origin}${window.location.pathname}`;
      const { redirectUrl } = await api("/payments/retry", {
        method: "POST",
        body: JSON.stringify({ orderNumber, returnUrl }),
      });
      window.location.href = redirectUrl;
    } catch (err) {
      setError(err.message || "Could not restart payment");
      setRetrying(false);
    }
  };

  if (state === "checking") {
    return (
      <div className="px-5 pt-24 pb-6 flex flex-col items-center text-center">
        <div className="w-16 h-16 rounded-full border-4 border-orange-200 border-t-orange-500 animate-spin mb-6" />
        <h2 className="text-xl font-bold text-stone-900">Confirming your payment...</h2>
        <p className="text-stone-500 mt-2">This usually takes a few seconds. Don't close this page.</p>
      </div>
    );
  }

  if (state === "paid") {
    return (
      <div className="px-5 pt-20 pb-6 flex flex-col items-center text-center">
        <div className="w-24 h-24 rounded-full bg-emerald-50 flex items-center justify-center mb-6">
          <div className="w-16 h-16 rounded-full border-4 border-emerald-500 flex items-center justify-center">
            <Check size={30} className="text-emerald-500" strokeWidth={3} />
          </div>
        </div>
        <h1 className="text-3xl font-bold text-stone-900">Payment Confirmed!</h1>
        <p className="text-stone-500 mt-3">Your order is now in the kitchen queue.</p>
        <p className="text-2xl font-bold mt-5" style={{ color: ORANGE }}>
          {orderNumber}
        </p>
        <button
          onClick={() => onSuccess(orderNumber)}
          className="flex items-center gap-2 text-white font-bold rounded-2xl py-4 px-8 mt-8"
          style={{ backgroundColor: ORANGE }}
        >
          Track Order <ArrowRight size={18} />
        </button>
      </div>
    );
  }

  // failed or timeout — both offer a retry
  return (
    <div className="px-5 pt-20 pb-6 flex flex-col items-center text-center">
      <div className="w-24 h-24 rounded-full bg-red-50 flex items-center justify-center mb-6">
        <X size={36} className="text-red-500" />
      </div>
      <h1 className="text-2xl font-bold text-stone-900">
        {state === "failed" ? "Payment Didn't Go Through" : "Still Waiting on Confirmation"}
      </h1>
      <p className="text-stone-500 mt-3">
        {state === "failed"
          ? "Your payment wasn't completed. No amount should be deducted — you can try again."
          : "This is taking longer than usual. If money was deducted, it will reflect automatically — otherwise, try again."}
      </p>
      <p className="text-lg font-bold mt-4" style={{ color: ORANGE }}>
        {orderNumber}
      </p>
      {error && <p className="text-red-500 text-sm mt-3">{error}</p>}
      <button
        onClick={retryPayment}
        disabled={retrying}
        className="w-full text-white font-bold rounded-2xl py-4 mt-6 disabled:opacity-60"
        style={{ backgroundColor: ORANGE }}
      >
        {retrying ? "Redirecting..." : "Retry Payment"}
      </button>
      <button onClick={() => onGiveUp(orderNumber)} className="text-stone-500 text-sm font-medium mt-4">
        Check order status instead →
      </button>
    </div>
  );
}

function trackSteps(order) {
  const paid = order.payment_status === "paid";
  const s = order.status;
  return [
    { label: "Order Placed", done: true },
    { label: "Payment Confirmed", done: paid, inProgress: !paid },
    { label: "Preparing", done: paid && ["preparing", "ready", "delivered"].includes(s), inProgress: paid && s === "preparing" },
    { label: "Ready for Pickup", done: paid && ["ready", "delivered"].includes(s), inProgress: paid && s === "ready" },
    { label: "Delivered", done: paid && s === "delivered" },
  ];
}

function TrackScreen({ orderNumber }) {
  const [order, setOrder] = useState(null);
  const [notFound, setNotFound] = useState(false);

  const fetchOrder = useCallback(async () => {
    if (!orderNumber) return;
    try {
      const data = await api(`/orders/${orderNumber}`);
      setOrder(data);
      setNotFound(false);
    } catch (err) {
      setNotFound(true);
    }
  }, [orderNumber]);

  useEffect(() => {
    fetchOrder();
    const interval = setInterval(fetchOrder, 10000);
    return () => clearInterval(interval);
  }, [fetchOrder]);

  if (!orderNumber) {
    return (
      <div className="px-5 pt-24 pb-6 flex flex-col items-center text-center">
        <div className="w-20 h-20 rounded-full bg-orange-50 flex items-center justify-center mb-4">
          <ClipboardList size={32} style={{ color: ORANGE }} />
        </div>
        <h2 className="text-xl font-bold text-stone-900">No active order</h2>
        <p className="text-stone-500 mt-1">Place an order to see live tracking here.</p>
      </div>
    );
  }

  if (!order) {
    return <div className="px-5 pt-24 pb-6 text-center text-stone-400">{notFound ? "Order not found." : "Loading order..."}</div>;
  }

  const steps = trackSteps(order);
  const currentLabel = steps.find((s) => s.inProgress)?.label || (order.status === "delivered" ? "Delivered" : "Payment Confirmed");
  const orderTime = new Date(order.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
  const readyTime = order.estimated_ready_at
    ? new Date(order.estimated_ready_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <div className="px-5 pt-6 pb-6">
      <p className="text-center text-stone-500">Order Number</p>
      <h1 className="text-center text-3xl font-extrabold text-stone-900 mt-1">{order.order_number}</h1>
      <p className="text-center text-stone-400 text-sm mt-1">{orderTime}</p>
      <div className="flex justify-center mt-4">
        <span className="bg-emerald-50 text-emerald-600 font-semibold px-4 py-2 rounded-full">{currentLabel}</span>
      </div>
      {readyTime && order.status !== "delivered" && (
        <p className="flex items-center justify-center gap-1.5 text-stone-500 text-sm mt-3">
          <Clock size={14} /> Estimated ready by {readyTime}
        </p>
      )}

      <div className="border border-stone-200 rounded-2xl p-5 mt-6">
        {steps.map((step, i) => (
          <div key={step.label} className="flex gap-4">
            <div className="flex flex-col items-center">
              <div
                className={
                  "w-8 h-8 rounded-full flex items-center justify-center border-2 " +
                  (step.done ? "border-emerald-500" : "border-stone-300")
                }
              >
                {step.done && <Check size={16} className="text-emerald-500" strokeWidth={3} />}
              </div>
              {i < steps.length - 1 && (
                <div className={"w-0.5 flex-1 min-h-10 " + (step.done && steps[i + 1] ? "bg-emerald-500" : "bg-stone-200")} />
              )}
            </div>
            <div className="pb-8">
              <p className={"font-bold " + (step.done ? "text-stone-900" : "text-stone-400")}>{step.label}</p>
              {step.inProgress && (
                <p className="font-medium" style={{ color: ORANGE }}>
                  In progress...
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="border border-stone-200 rounded-2xl p-4 mt-2">
        <div className="flex items-center gap-2 font-bold text-stone-900">
          <Store size={18} style={{ color: ORANGE }} />
          {order.order_type === "delivery" ? "Delivery" : "Pickup"}
        </div>
        <div className="h-px bg-stone-200 my-3" />
        {order.items.map((i) => (
          <div key={i.item_id} className="flex justify-between text-stone-600 py-1">
            <span>{i.qty}× {i.name}</span>
            <span>₹{i.price * i.qty}</span>
          </div>
        ))}
        {order.special_instructions && (
          <p className="text-stone-500 text-sm italic mt-2">Note: {order.special_instructions}</p>
        )}
        <div className="h-px bg-stone-200 my-3" />
        <div className="flex justify-between text-stone-600">
          <span>Subtotal</span>
          <span>₹{order.subtotal}</span>
        </div>
        <div className="flex justify-between font-bold text-stone-900 mt-1">
          <span>Total</span>
          <span style={{ color: ORANGE }}>₹{order.total}</span>
        </div>
        <p className="text-stone-400 text-sm mt-3">
          {order.payment_method === "upi"
            ? `Paid ₹${order.total} via UPI`
            : order.payment_status === "paid"
            ? `Cash · ₹${order.total} confirmed`
            : `Cash · ₹${order.total} awaiting confirmation`}
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Login screen (shared by admin + kitchen)
// ---------------------------------------------------------------------------

function LoginScreen({ onBack, onLoggedIn }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError("");
    setLoading(true);
    try {
      const data = await api("/auth/login", { method: "POST", body: JSON.stringify({ username, password }) });
      onLoggedIn(data.token, data.username, data.role);
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="px-5 pt-6 pb-6">
      <div className="flex items-center gap-4">
        <button onClick={onBack}>
          <ArrowLeft size={26} className="text-stone-900" />
        </button>
        <h1 className="text-3xl font-bold text-stone-900">Staff Login</h1>
      </div>

      <div className="flex flex-col items-center mt-10 mb-6">
        <div className="w-16 h-16 rounded-full bg-orange-50 flex items-center justify-center">
          <Lock size={26} style={{ color: ORANGE }} />
        </div>
      </div>

      <h2 className="font-bold text-stone-900 mb-2">Username</h2>
      <div className="flex items-center gap-3 border border-stone-200 rounded-2xl px-4 py-3.5">
        <User size={20} className="text-stone-400" />
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="admin or kitchen"
          className="outline-none w-full text-stone-800 placeholder:text-stone-400"
        />
      </div>

      <h2 className="font-bold text-stone-900 mt-5 mb-2">Password</h2>
      <div className="flex items-center gap-3 border border-stone-200 rounded-2xl px-4 py-3.5">
        <Lock size={20} className="text-stone-400" />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className="outline-none w-full text-stone-800 placeholder:text-stone-400"
        />
      </div>

      {error && <p className="text-red-500 mt-4 font-medium">{error}</p>}

      <button
        onClick={handleLogin}
        disabled={loading}
        className="w-full text-white font-bold rounded-2xl py-4 mt-6 disabled:opacity-60"
        style={{ backgroundColor: ORANGE }}
      >
        {loading ? "Logging in..." : "Log In"}
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Kitchen dashboard
// ---------------------------------------------------------------------------

const KITCHEN_STATUS_ACTIONS = {
  new: { next: "preparing", label: "Start Preparing" },
  preparing: { next: "ready", label: "Mark Ready" },
  ready: { next: "delivered", label: "Mark Delivered" },
};

const KITCHEN_COLUMNS = [
  { status: "new", label: "New", color: "#fde68a", text: "#92400e" },
  { status: "preparing", label: "Preparing", color: "#bfdbfe", text: "#1e40af" },
  { status: "ready", label: "Ready", color: "#bbf7d0", text: "#166534" },
  { status: "delivered", label: "Delivered", color: "#e7e5e4", text: "#57534e" },
];

// A short two-tone beep using the Web Audio API — no audio file needed.
function playNotificationSound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [880, 1175].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.15, ctx.currentTime + i * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.15 + 0.25);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.15);
      osc.stop(ctx.currentTime + i * 0.15 + 0.25);
    });
  } catch (e) {
    // Web Audio unsupported — fail silently
  }
}

function OrderCard({ order, actionLabel, onAdvance }) {
  const time = new Date(order.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return (
    <div className="border border-stone-200 rounded-2xl p-3 bg-white">
      <div className="flex items-center justify-between">
        <span className="font-bold text-stone-900 text-sm">{order.order_number}</span>
        <span className="text-xs text-stone-400">{time}</span>
      </div>
      <p className="text-stone-600 text-xs mt-1">
        {order.customer_name} · {order.phone}
      </p>
      <div className="flex items-center gap-1.5 mt-1">
        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-stone-100 text-stone-600">
          {order.order_type === "delivery" ? "Delivery" : "Pickup"}
        </span>
        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-stone-100 text-stone-600">
          {order.payment_method.toUpperCase()}
        </span>
      </div>
      <div className="h-px bg-stone-100 my-2" />
      {order.items.map((i) => (
        <div key={i.item_id} className="flex justify-between text-stone-700 text-xs py-0.5">
          <span>{i.qty}× {i.name}</span>
          <span>₹{i.price * i.qty}</span>
        </div>
      ))}
      {order.special_instructions && (
        <p className="text-amber-700 bg-amber-50 rounded-lg px-2 py-1 text-xs mt-2 italic">
          {order.special_instructions}
        </p>
      )}
      <div className="flex justify-between font-bold text-stone-900 text-sm mt-2">
        <span>Total</span>
        <span>₹{order.total}</span>
      </div>
      {actionLabel && (
        <button
          onClick={onAdvance}
          className="w-full text-white text-sm font-semibold rounded-xl py-2 mt-2"
          style={{ backgroundColor: ORANGE }}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

function KitchenDashboard({ token, username, settings, onLogout }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const knownIds = useRef(null);

  const fetchOrders = useCallback(async () => {
    try {
      const data = await api("/orders", { headers: { Authorization: `Bearer ${token}` } });
      const incomingIds = new Set(data.map((o) => o.id));
      if (knownIds.current) {
        const hasNew = [...incomingIds].some((id) => !knownIds.current.has(id));
        if (hasNew && settings.sound_enabled) playNotificationSound();
      }
      knownIds.current = incomingIds;
      setOrders(data);
      setError("");
    } catch (err) {
      setError(err.message || "Could not load orders");
    } finally {
      setLoading(false);
    }
  }, [token, settings.sound_enabled]);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 10000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  const advanceStatus = async (order) => {
    const action = KITCHEN_STATUS_ACTIONS[order.status];
    if (!action) return;
    try {
      await api(`/orders/${order.id}/status`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: action.next }),
      });
      fetchOrders();
    } catch (err) {
      setError(err.message || "Could not update order");
    }
  };

  return (
    <div className="px-5 pt-6 pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-stone-900">Kitchen</h1>
          <p className="text-stone-500 mt-1">Username: {username}</p>
        </div>
        <button onClick={onLogout} className="flex items-center gap-1.5 text-stone-500 text-sm font-medium">
          <LogOut size={16} /> Log out
        </button>
      </div>

      {error && <p className="text-red-500 mt-3 font-medium">{error}</p>}
      {loading && <p className="text-stone-400 mt-6">Loading orders...</p>}

      <div className="flex flex-col gap-6 mt-5">
        {KITCHEN_COLUMNS.map((col) => {
          const colOrders = orders.filter((o) => o.status === col.status);
          return (
            <div key={col.status}>
              <div
                className="flex items-center justify-between rounded-xl px-3 py-2 mb-3"
                style={{ backgroundColor: col.color }}
              >
                <span className="font-bold text-sm" style={{ color: col.text }}>
                  {col.label}
                </span>
                <span className="font-bold text-sm" style={{ color: col.text }}>
                  {colOrders.length}
                </span>
              </div>
              {colOrders.length === 0 ? (
                <p className="text-stone-300 text-xs text-center py-3">No orders</p>
              ) : (
                <div className="flex flex-col gap-3">
                  {colOrders.map((order) => (
                    <OrderCard
                      key={order.id}
                      order={order}
                      actionLabel={KITCHEN_STATUS_ACTIONS[order.status]?.label}
                      onAdvance={() => advanceStatus(order)}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Admin dashboard
// ---------------------------------------------------------------------------

function printBill(order) {
  const win = window.open("", "_blank", "width=380,height=600");
  if (!win) return;
  const itemRows = order.items
    .map((i) => `<tr><td>${i.qty}× ${i.name}</td><td style="text-align:right">₹${i.price * i.qty}</td></tr>`)
    .join("");
  win.document.write(`
    <html><head><title>${order.order_number}</title>
    <style>
      body { font-family: monospace; padding: 16px; width: 280px; }
      h2 { text-align: center; margin: 0 0 8px; }
      table { width: 100%; border-collapse: collapse; margin-top: 8px; }
      td { padding: 2px 0; font-size: 13px; }
      .line { border-top: 1px dashed #000; margin: 8px 0; }
      .total { font-weight: bold; font-size: 15px; }
    </style></head>
    <body>
      <h2>${order.order_number}</h2>
      <p>${new Date(order.created_at).toLocaleString()}</p>
      <p>${order.customer_name} · ${order.phone}</p>
      <p>${order.order_type === "delivery" ? "Delivery" : "Pickup"} · ${order.payment_method.toUpperCase()}</p>
      <div class="line"></div>
      <table>${itemRows}</table>
      <div class="line"></div>
      <table>
        <tr><td>Subtotal</td><td style="text-align:right">₹${order.subtotal}</td></tr>
        <tr><td>Delivery</td><td style="text-align:right">₹${order.delivery_charge}</td></tr>
        <tr class="total"><td>Total</td><td style="text-align:right">₹${order.total}</td></tr>
      </table>
      <script>window.print();</script>
    </body></html>
  `);
  win.document.close();
}

function AdminOrdersTab({ token, settings }) {
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [date, setDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const pageSize = 15;
  const knownIds = useRef(null);
  const isDefaultView = !query && !date && page === 1;

  const fetchOrders = useCallback(async () => {
    try {
      const params = new URLSearchParams({ page, pageSize });
      if (query) params.set("q", query);
      if (date) params.set("date", date);
      const data = await api(`/orders/admin/all?${params}`, { headers: { Authorization: `Bearer ${token}` } });

      // Only treat this as "new order" detection on the default, unfiltered
      // first page — comparing IDs while a search/date filter is active
      // would misfire every time the filter itself changes.
      if (isDefaultView) {
        const incomingIds = new Set(data.orders.map((o) => o.id));
        if (knownIds.current) {
          const hasNew = [...incomingIds].some((id) => !knownIds.current.has(id));
          if (hasNew && settings.sound_enabled) playNotificationSound();
        }
        knownIds.current = incomingIds;
      }

      setOrders(data.orders);
      setTotal(data.total);
      setError("");
    } catch (err) {
      setError(err.message || "Could not load orders");
    } finally {
      setLoading(false);
    }
  }, [token, page, query, date, isDefaultView, settings.sound_enabled]);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 8000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  const approvePayment = async (order) => {
    try {
      await api(`/orders/${order.id}/approve-payment`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchOrders();
    } catch (err) {
      setError(err.message || "Could not approve payment");
    }
  };

  const pendingCash = orders.filter((o) => o.payment_method === "cash" && o.payment_status === "pending");
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div>
      <div className="flex gap-2 mb-4">
        <div className="flex-1 flex items-center gap-2 bg-stone-100 rounded-xl px-3 py-2">
          <Search size={16} className="text-stone-400" />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="Order #, name, or phone"
            className="bg-transparent outline-none w-full text-sm"
          />
        </div>
        <input
          type="date"
          value={date}
          onChange={(e) => { setDate(e.target.value); setPage(1); }}
          className="bg-stone-100 rounded-xl px-3 py-2 text-sm outline-none"
        />
      </div>

      {error && <p className="text-red-500 mb-3 font-medium">{error}</p>}
      {loading && <p className="text-stone-400">Loading orders...</p>}

      {!loading && pendingCash.length > 0 && (
        <div className="mb-6">
          <h3 className="font-bold text-stone-900 mb-3">Needs Payment Approval</h3>
          <div className="flex flex-col gap-3">
            {pendingCash.map((order) => (
              <div key={order.id} className="border-2 rounded-2xl p-4" style={{ borderColor: ORANGE }}>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900">{order.order_number}</span>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-orange-50" style={{ color: ORANGE }}>
                    Cash · pending
                  </span>
                </div>
                <p className="text-stone-500 text-sm mt-1">
                  {order.customer_name} · {order.phone} · ₹{order.total}
                </p>
                <button
                  onClick={() => approvePayment(order)}
                  className="w-full text-white font-semibold rounded-xl py-2.5 mt-3"
                  style={{ backgroundColor: ORANGE }}
                >
                  Confirm Payment Received
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <h3 className="font-bold text-stone-900 mb-3">
        Orders {total > 0 && <span className="text-stone-400 font-normal">({total})</span>}
      </h3>
      <div className="flex flex-col gap-3">
        {orders.map((order) => (
          <div key={order.id} className="border border-stone-200 rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-stone-900">{order.order_number}</span>
              <button onClick={() => printBill(order)} className="text-stone-400 flex items-center gap-1 text-xs font-medium">
                <Printer size={14} /> Print
              </button>
            </div>
            <p className="text-stone-500 text-sm mt-1">
              {order.customer_name} · {order.phone} · ₹{order.total}
            </p>
            <p className="text-xs text-stone-400 mt-1">
              {new Date(order.created_at).toLocaleString()} · {order.payment_method} · {order.payment_status} · {order.status}
            </p>
          </div>
        ))}
        {!loading && orders.length === 0 && <p className="text-stone-400 text-sm text-center py-6">No orders found.</p>}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="text-sm font-medium disabled:opacity-30"
            style={{ color: ORANGE }}
          >
            ← Prev
          </button>
          <span className="text-stone-500 text-sm">
            Page {page} of {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="text-sm font-medium disabled:opacity-30"
            style={{ color: ORANGE }}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, accent }) {
  return (
    <div className="border border-stone-200 rounded-2xl p-3">
      <p className="text-stone-500 text-xs">{label}</p>
      <p className="text-xl font-bold mt-0.5" style={{ color: accent ? ORANGE : "#1c1917" }}>
        {value}
      </p>
    </div>
  );
}

function AdminOverviewTab({ token }) {
  const [stats, setStats] = useState(null);
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  const fetchAll = useCallback(async () => {
    try {
      const [s, r] = await Promise.all([
        api("/orders/admin/stats/today", { headers: { Authorization: `Bearer ${token}` } }),
        api("/reports?period=weekly", { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      setStats(s);
      setReport(r);
      setError("");
    } catch (err) {
      setError(err.message || "Could not load dashboard");
    }
  }, [token]);

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 15000);
    return () => clearInterval(interval);
  }, [fetchAll]);

  if (error) return <p className="text-red-500 font-medium">{error}</p>;
  if (!stats || !report) return <p className="text-stone-400">Loading dashboard...</p>;

  const paymentPieData = [
    { name: "Cash", value: stats.paymentCounts.cash },
    { name: "UPI", value: stats.paymentCounts.upi },
  ];

  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Today's Sales" value={`₹${stats.todaySales}`} accent />
        <StatCard label="Today's Orders" value={stats.todayOrders} />
        <StatCard label="Pending Payment" value={stats.statusCounts.pending_payment} />
        <StatCard label="New" value={stats.statusCounts.new} />
        <StatCard label="Preparing" value={stats.statusCounts.preparing} />
        <StatCard label="Ready" value={stats.statusCounts.ready} />
        <StatCard label="Delivered" value={stats.statusCounts.delivered} />
        <StatCard label="Cash / UPI" value={`${stats.paymentCounts.cash} / ${stats.paymentCounts.upi}`} />
      </div>

      <h3 className="font-bold text-stone-900 mt-6 mb-3">Weekly Sales</h3>
      <div className="border border-stone-200 rounded-2xl p-3" style={{ height: 200 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={report.byDay}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="day" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip />
            <Line type="monotone" dataKey="revenue" stroke={ORANGE} strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <h3 className="font-bold text-stone-900 mt-6 mb-3">Payment Method</h3>
      <div className="border border-stone-200 rounded-2xl p-3" style={{ height: 180 }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={paymentPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={60} label>
              {paymentPieData.map((entry, i) => (
                <Cell key={entry.name} fill={CHART_COLORS[i % CHART_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <h3 className="font-bold text-stone-900 mt-6 mb-3">Top Selling Items (Today)</h3>
      <div className="flex flex-col gap-2">
        {stats.topItems.map((item) => (
          <div key={item.name} className="flex justify-between border border-stone-200 rounded-xl px-4 py-3 text-sm">
            <span className="text-stone-800 font-medium">{item.name}</span>
            <span className="text-stone-500">{item.qty_sold} sold</span>
          </div>
        ))}
        {stats.topItems.length === 0 && <p className="text-stone-400 text-sm">No sales yet today.</p>}
      </div>

      <h3 className="font-bold text-stone-900 mt-6 mb-3">Recent Orders</h3>
      <div className="flex flex-col gap-2">
        {stats.recentOrders.map((o) => (
          <div key={o.id} className="flex justify-between border border-stone-200 rounded-xl px-4 py-3 text-sm">
            <span className="text-stone-800 font-medium">{o.order_number}</span>
            <span className="text-stone-500">
              {o.customer_name} · ₹{o.total} · {o.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminReportsTab({ token }) {
  const [period, setPeriod] = useState("daily");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  const query = from && to ? `from=${from}&to=${to}` : `period=${period}`;

  useEffect(() => {
    api(`/reports?${query}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(setReport)
      .catch((err) => setError(err.message));
  }, [query, token]);

  const exportCsv = async () => {
    try {
      const res = await fetch(`${API_BASE}/reports/export?${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "sales-report.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || "Export failed");
    }
  };

  const exportExcel = () => {
    if (!report) return;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(report.byDay), "By Day");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(report.topItems), "Top Items");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(report.byPaymentMethod), "Payment Method");
    XLSX.writeFile(wb, "sales-report.xlsx");
  };

  return (
    <div>
      <div className="flex gap-2 mb-3 flex-wrap">
        {["daily", "weekly", "monthly"].map((p) => (
          <Pill
            key={p}
            active={!from && !to && period === p}
            onClick={() => { setPeriod(p); setFrom(""); setTo(""); }}
          >
            {p[0].toUpperCase() + p.slice(1)}
          </Pill>
        ))}
      </div>
      <div className="flex gap-2 mb-5">
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="bg-stone-100 rounded-xl px-3 py-2 text-sm outline-none flex-1" />
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="bg-stone-100 rounded-xl px-3 py-2 text-sm outline-none flex-1" />
      </div>

      <div className="flex gap-2 mb-5">
        <button onClick={exportCsv} className="flex items-center gap-1.5 text-sm font-semibold border border-stone-200 rounded-xl px-3 py-2">
          <Download size={14} /> Export CSV
        </button>
        <button onClick={exportExcel} className="flex items-center gap-1.5 text-sm font-semibold border border-stone-200 rounded-xl px-3 py-2">
          <FileSpreadsheet size={14} /> Export Excel
        </button>
      </div>

      {error && <p className="text-red-500 font-medium">{error}</p>}
      {!report ? (
        <p className="text-stone-400">Loading report...</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="border border-stone-200 rounded-2xl p-4">
              <p className="text-stone-500 text-sm">Orders</p>
              <p className="text-2xl font-bold text-stone-900">{report.totals.order_count}</p>
            </div>
            <div className="border border-stone-200 rounded-2xl p-4">
              <p className="text-stone-500 text-sm">Revenue</p>
              <p className="text-2xl font-bold" style={{ color: ORANGE }}>
                ₹{report.totals.revenue}
              </p>
            </div>
          </div>

          <h3 className="font-bold text-stone-900 mt-6 mb-3">Sales Over Time</h3>
          <div className="border border-stone-200 rounded-2xl p-3" style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.byDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="day" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="revenue" fill={ORANGE} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <h3 className="font-bold text-stone-900 mt-6 mb-3">Popular Food</h3>
          <div className="border border-stone-200 rounded-2xl p-3" style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.topItems.slice(0, 8)} layout="vertical">
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="qty_sold" fill={ORANGE} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <h3 className="font-bold text-stone-900 mt-6 mb-3">Best Sellers</h3>
          <div className="flex flex-col gap-2">
            {report.topItems.map((item) => (
              <div key={item.item_id} className="flex justify-between border border-stone-200 rounded-xl px-4 py-3">
                <span className="text-stone-800 font-medium">{item.name}</span>
                <span className="text-stone-500 text-sm">
                  {item.qty_sold} sold · ₹{item.revenue}
                </span>
              </div>
            ))}
            {report.topItems.length === 0 && <p className="text-stone-400 text-sm">No sales in this period yet.</p>}
          </div>

          <h3 className="font-bold text-stone-900 mt-6 mb-3">By Payment Method</h3>
          <div className="flex flex-col gap-2">
            {report.byPaymentMethod.map((p) => (
              <div key={p.payment_method} className="flex justify-between border border-stone-200 rounded-xl px-4 py-3 text-sm">
                <span className="text-stone-700 font-medium">{p.payment_method.toUpperCase()}</span>
                <span className="text-stone-500">
                  {p.order_count} orders · ₹{p.revenue}
                </span>
              </div>
            ))}
          </div>

          <h3 className="font-bold text-stone-900 mt-6 mb-3">By Day</h3>
          <div className="flex flex-col gap-2">
            {report.byDay.map((d) => (
              <div key={d.day} className="flex justify-between border border-stone-200 rounded-xl px-4 py-3 text-sm">
                <span className="text-stone-700">{d.day}</span>
                <span className="text-stone-500">
                  {d.order_count} orders · ₹{d.revenue}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function MenuItemForm({ token, categories, initial, onSaved, onCancel }) {
  const [form, setForm] = useState(
    initial || { id: "", name: "", description: "", price: "", category_id: categories[0]?.id || "", image_url: "", popular: false }
  );
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const isEdit = !!initial;

  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("image", file);
      const { url } = await apiUpload("/upload", fd, token);
      setForm((f) => ({ ...f, image_url: url }));
    } catch (err) {
      setError(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!form.name || !form.price || !form.category_id || !form.image_url) {
      setError("Name, price, category, and an image are required");
      return;
    }
    if (!isEdit && !form.id) {
      setError("Item ID is required (e.g. 'veg-momos')");
      return;
    }
    setError("");
    try {
      if (isEdit) {
        await api(`/menu/${initial.id}`, {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({ ...form, price: Number(form.price) }),
        });
      } else {
        await api("/menu", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({ ...form, price: Number(form.price) }),
        });
      }
      onSaved();
    } catch (err) {
      setError(err.message || "Could not save item");
    }
  };

  return (
    <div className="border-2 rounded-2xl p-4 mb-4" style={{ borderColor: ORANGE }}>
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-bold text-stone-900">{isEdit ? "Edit Item" : "New Item"}</h4>
        <button onClick={onCancel}>
          <X size={20} className="text-stone-400" />
        </button>
      </div>

      {!isEdit && (
        <input
          value={form.id}
          onChange={(e) => setForm((f) => ({ ...f, id: e.target.value.trim() }))}
          placeholder="Item ID, e.g. veg-momos"
          className="w-full border border-stone-200 rounded-xl px-3 py-2 mb-2 outline-none"
        />
      )}
      <input
        value={form.name}
        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
        placeholder="Name"
        className="w-full border border-stone-200 rounded-xl px-3 py-2 mb-2 outline-none"
      />
      <input
        value={form.description}
        onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
        placeholder="Description"
        className="w-full border border-stone-200 rounded-xl px-3 py-2 mb-2 outline-none"
      />
      <input
        value={form.price}
        onChange={(e) => setForm((f) => ({ ...f, price: e.target.value.replace(/[^0-9]/g, "") }))}
        placeholder="Price (₹)"
        className="w-full border border-stone-200 rounded-xl px-3 py-2 mb-2 outline-none"
      />
      <select
        value={form.category_id}
        onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
        className="w-full border border-stone-200 rounded-xl px-3 py-2 mb-2 outline-none"
      >
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.emoji} {c.label}
          </option>
        ))}
      </select>

      <div className="flex items-center gap-2 mb-2">
        <input
          value={form.image_url}
          onChange={(e) => setForm((f) => ({ ...f, image_url: e.target.value }))}
          placeholder="Image URL (or upload below)"
          className="flex-1 border border-stone-200 rounded-xl px-3 py-2 outline-none"
        />
      </div>
      <label className="flex items-center gap-2 text-sm font-medium mb-2 cursor-pointer" style={{ color: ORANGE }}>
        <ImagePlus size={18} />
        {uploading ? "Uploading..." : "Upload image"}
        <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
      </label>
      {form.image_url && <img src={form.image_url} alt="preview" loading="lazy" decoding="async" className="w-20 h-20 rounded-lg object-cover mb-2 bg-stone-100" />}

      <label className="flex items-center gap-2 mb-3">
        <input
          type="checkbox"
          checked={form.popular}
          onChange={(e) => setForm((f) => ({ ...f, popular: e.target.checked }))}
        />
        <span className="text-stone-700 text-sm font-medium">Mark as best seller</span>
      </label>

      {error && <p className="text-red-500 text-sm mb-2">{error}</p>}

      <button onClick={handleSave} className="w-full text-white font-semibold rounded-xl py-2.5" style={{ backgroundColor: ORANGE }}>
        Save Item
      </button>
    </div>
  );
}

function AdminMenuTab({ token }) {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState("");
  const [editingItem, setEditingItem] = useState(null); // null | "new" | item object
  const [newCategory, setNewCategory] = useState({ id: "", label: "", emoji: "🍽️" });

  const fetchAll = useCallback(async () => {
    try {
      const [i, c] = await Promise.all([
        api("/menu/all", { headers: { Authorization: `Bearer ${token}` } }),
        api("/categories"),
      ]);
      setItems(i);
      setCategories(c);
    } catch (err) {
      setError(err.message);
    }
  }, [token]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const toggleAvailable = async (item) => {
    await api(`/menu/${item.id}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ available: !item.available }),
    });
    fetchAll();
  };

  const togglePopular = async (item) => {
    await api(`/menu/${item.id}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ popular: !item.popular }),
    });
    fetchAll();
  };

  const deleteItem = async (item) => {
    if (!confirm(`Delete "${item.name}"?`)) return;
    await api(`/menu/${item.id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
    fetchAll();
  };

  const addCategory = async () => {
    if (!newCategory.id || !newCategory.label) return;
    try {
      await api("/categories", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(newCategory),
      });
      setNewCategory({ id: "", label: "", emoji: "🍽️" });
      fetchAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteCategory = async (id) => {
    if (!confirm("Delete this category?")) return;
    try {
      await api(`/categories/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      fetchAll();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      {error && <p className="text-red-500 font-medium mb-3">{error}</p>}

      <h3 className="font-bold text-stone-900 mb-3">Categories</h3>
      <div className="flex flex-wrap gap-2 mb-3">
        {categories.map((c) => (
          <span key={c.id} className="flex items-center gap-1.5 bg-stone-100 rounded-full px-3 py-1.5 text-sm">
            {c.emoji} {c.label}
            <button onClick={() => deleteCategory(c.id)}>
              <X size={14} className="text-stone-400" />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2 mb-6">
        <input
          value={newCategory.emoji}
          onChange={(e) => setNewCategory((c) => ({ ...c, emoji: e.target.value }))}
          className="w-14 border border-stone-200 rounded-xl px-2 py-2 text-center outline-none"
        />
        <input
          value={newCategory.id}
          onChange={(e) => setNewCategory((c) => ({ ...c, id: e.target.value.trim() }))}
          placeholder="id (e.g. desserts)"
          className="flex-1 border border-stone-200 rounded-xl px-3 py-2 outline-none"
        />
        <input
          value={newCategory.label}
          onChange={(e) => setNewCategory((c) => ({ ...c, label: e.target.value }))}
          placeholder="Label"
          className="flex-1 border border-stone-200 rounded-xl px-3 py-2 outline-none"
        />
        <button onClick={addCategory} className="text-white rounded-xl px-3" style={{ backgroundColor: ORANGE }}>
          <Plus size={18} />
        </button>
      </div>

      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-stone-900">Menu Items</h3>
        <button
          onClick={() => setEditingItem("new")}
          className="flex items-center gap-1 text-white text-sm font-semibold rounded-full px-3 py-1.5"
          style={{ backgroundColor: ORANGE }}
        >
          <Plus size={14} /> Add Item
        </button>
      </div>

      {editingItem === "new" && (
        <MenuItemForm token={token} categories={categories} onSaved={() => { setEditingItem(null); fetchAll(); }} onCancel={() => setEditingItem(null)} />
      )}

      <div className="flex flex-col gap-3">
        {items.map((item) => (
          <div key={item.id}>
            {editingItem && editingItem.id === item.id ? (
              <MenuItemForm
                token={token}
                categories={categories}
                initial={item}
                onSaved={() => { setEditingItem(null); fetchAll(); }}
                onCancel={() => setEditingItem(null)}
              />
            ) : (
              <div className="border border-stone-200 rounded-2xl p-3 flex items-center gap-3">
                <img src={item.image_url} alt={item.name} loading="lazy" decoding="async" className="w-14 h-14 rounded-xl object-cover bg-stone-100" />
                <div className="flex-1">
                  <p className="font-bold text-stone-900 text-sm">
                    {item.name} {!!item.popular && <Flame size={12} className="inline text-orange-500" fill="currentColor" />}
                  </p>
                  <p className="text-stone-500 text-xs">{item.category_label} · ₹{item.price}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <div className="flex items-center gap-1">
                    <button onClick={() => togglePopular(item)} title="Toggle best seller">
                      <Flame size={16} className={item.popular ? "text-orange-500" : "text-stone-300"} fill={item.popular ? "currentColor" : "none"} />
                    </button>
                    <button onClick={() => setEditingItem(item)}>
                      <Pencil size={16} className="text-stone-400" />
                    </button>
                    <button onClick={() => deleteItem(item)}>
                      <Trash2 size={16} className="text-stone-400" />
                    </button>
                  </div>
                  <Toggle checked={!!item.available} onChange={() => toggleAvailable(item)} />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminSettingsTab({ token, settings, onUpdated }) {
  const [form, setForm] = useState({
    delivery_charge: settings.delivery_charge,
    min_delivery_amount: settings.min_delivery_amount,
    prep_time_minutes: settings.prep_time_minutes,
    support_number: settings.support_number,
    restaurant_name: settings.restaurant_name,
    upi_id: settings.upi_id,
  });
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [error, setError] = useState("");

  const downloadBackup = async () => {
    setBackingUp(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/backup/download`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Backup failed");
      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") || "";
      const match = disposition.match(/filename="(.+)"/);
      const filename = match ? match[1] : `canteen-backup-${Date.now()}.sql`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || "Backup failed");
    } finally {
      setBackingUp(false);
    }
  };

  const save = async (patch) => {
    setSaving(true);
    setError("");
    try {
      await api("/settings", {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(patch),
      });
      onUpdated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const { url } = await apiUpload("/upload", fd, token);
      await save({ restaurant_logo: url });
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingLogo(false);
    }
  };

  const NumberField = ({ label, field, hint }) => (
    <div className="border border-stone-200 rounded-2xl p-4 mb-4">
      <p className="font-bold text-stone-900 mb-1">{label}</p>
      {hint && <p className="text-stone-500 text-sm mb-2">{hint}</p>}
      <div className="flex items-center gap-2">
        <input
          value={form[field]}
          onChange={(e) => setForm((f) => ({ ...f, [field]: e.target.value.replace(/[^0-9]/g, "") }))}
          className="border border-stone-200 rounded-xl px-3 py-2 w-28 outline-none"
        />
        <button
          onClick={() => save({ [field]: Number(form[field]) })}
          disabled={saving}
          className="text-white font-semibold rounded-xl px-4 py-2 disabled:opacity-60"
          style={{ backgroundColor: ORANGE }}
        >
          Save
        </button>
      </div>
    </div>
  );

  const TextField = ({ label, field, hint }) => (
    <div className="border border-stone-200 rounded-2xl p-4 mb-4">
      <p className="font-bold text-stone-900 mb-1">{label}</p>
      {hint && <p className="text-stone-500 text-sm mb-2">{hint}</p>}
      <div className="flex items-center gap-2">
        <input
          value={form[field]}
          onChange={(e) => setForm((f) => ({ ...f, [field]: e.target.value }))}
          className="border border-stone-200 rounded-xl px-3 py-2 flex-1 outline-none"
        />
        <button
          onClick={() => save({ [field]: form[field] })}
          disabled={saving}
          className="text-white font-semibold rounded-xl px-4 py-2 disabled:opacity-60"
          style={{ backgroundColor: ORANGE }}
        >
          Save
        </button>
      </div>
    </div>
  );

  return (
    <div>
      <div className="flex items-center justify-between border border-stone-200 rounded-2xl p-4 mb-4">
        <div>
          <p className="font-bold text-stone-900">Restaurant Open</p>
          <p className="text-stone-500 text-sm">Turn off to pause all new orders.</p>
        </div>
        <Toggle checked={settings.store_open} onChange={(v) => save({ store_open: v })} />
      </div>

      <div className="flex items-center justify-between border border-stone-200 rounded-2xl p-4 mb-4">
        <div>
          <p className="font-bold text-stone-900">Delivery Enabled</p>
          <p className="text-stone-500 text-sm">Turn off to only allow pickup orders.</p>
        </div>
        <Toggle checked={settings.delivery_open} onChange={(v) => save({ delivery_open: v })} />
      </div>

      <div className="flex items-center justify-between border border-stone-200 rounded-2xl p-4 mb-4">
        <div>
          <p className="font-bold text-stone-900">Cash Enabled</p>
          <p className="text-stone-500 text-sm">Turn off to only accept UPI payments.</p>
        </div>
        <Toggle checked={settings.cash_enabled} onChange={(v) => save({ cash_enabled: v })} />
      </div>

      <div className="flex items-center justify-between border border-stone-200 rounded-2xl p-4 mb-4">
        <div>
          <p className="font-bold text-stone-900">Notification Sound</p>
          <p className="text-stone-500 text-sm">Plays a beep on Kitchen and Admin when a new order arrives.</p>
        </div>
        <Toggle checked={settings.sound_enabled} onChange={(v) => save({ sound_enabled: v })} />
      </div>

      <NumberField label="Delivery Charge (₹)" field="delivery_charge" />
      <NumberField label="Minimum Delivery Amount (₹)" field="min_delivery_amount" hint="Delivery orders below this are blocked." />
      <NumberField label="Estimated Preparation Time (minutes)" field="prep_time_minutes" hint="Used to show customers an estimated ready time." />
      <TextField label="Restaurant Name" field="restaurant_name" />
      <TextField label="Support Number" field="support_number" />
      <TextField label="UPI ID" field="upi_id" hint="Shown to customers for manual UPI payments, if used." />

      <div className="border border-stone-200 rounded-2xl p-4 mb-4">
        <p className="font-bold text-stone-900 mb-2">Restaurant Logo</p>
        {settings.restaurant_logo && (
          <img src={settings.restaurant_logo} alt="logo" loading="lazy" decoding="async" className="w-16 h-16 rounded-xl object-cover mb-2 bg-stone-100" />
        )}
        <label className="flex items-center gap-2 text-sm font-medium cursor-pointer" style={{ color: ORANGE }}>
          <ImagePlus size={18} />
          {uploadingLogo ? "Uploading..." : "Upload logo"}
          <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
        </label>
      </div>

      <div className="border border-stone-200 rounded-2xl p-4 mb-4">
        <p className="font-bold text-stone-900 mb-1">Database Backup</p>
        <p className="text-stone-500 text-sm mb-3">
          Downloads a .sql file with all current data. For automatic daily
          backups, see the "Backup strategy" section in the backend README.
        </p>
        <button
          onClick={downloadBackup}
          disabled={backingUp}
          className="flex items-center gap-1.5 text-white font-semibold rounded-xl px-4 py-2.5 disabled:opacity-60"
          style={{ backgroundColor: ORANGE }}
        >
          <Download size={16} />
          {backingUp ? "Preparing backup..." : "Download Backup"}
        </button>
      </div>

      {error && <p className="text-red-500 font-medium mt-3">{error}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// User management
// ---------------------------------------------------------------------------

function AdminUsersTab({ token }) {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [newUser, setNewUser] = useState({ username: "", password: "", role: "kitchen" });
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});

  const fetchUsers = useCallback(async () => {
    try {
      const data = await api("/users", { headers: { Authorization: `Bearer ${token}` } });
      setUsers(data);
    } catch (err) {
      setError(err.message);
    }
  }, [token]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const createUser = async () => {
    if (!newUser.username || !newUser.password) {
      setError("Username and password are required");
      return;
    }
    try {
      await api("/users", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(newUser),
      });
      setNewUser({ username: "", password: "", role: "kitchen" });
      setError("");
      fetchUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  const patchUser = async (id, patch) => {
    try {
      await api(`/users/${id}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(patch),
      });
      setEditingId(null);
      fetchUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteUser = async (id) => {
    if (!confirm("Delete this user?")) return;
    try {
      await api(`/users/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      fetchUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  const uploadProfilePic = async (id, file) => {
    try {
      const fd = new FormData();
      fd.append("image", file);
      const { url } = await apiUpload("/upload", fd, token);
      await patchUser(id, { profile_pic: url });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <h3 className="font-bold text-stone-900 mb-3">Add User</h3>
      <div className="border-2 rounded-2xl p-4 mb-6" style={{ borderColor: ORANGE }}>
        <input
          value={newUser.username}
          onChange={(e) => setNewUser((u) => ({ ...u, username: e.target.value }))}
          placeholder="Username"
          className="w-full border border-stone-200 rounded-xl px-3 py-2 mb-2 outline-none"
        />
        <input
          value={newUser.password}
          onChange={(e) => setNewUser((u) => ({ ...u, password: e.target.value }))}
          placeholder="Password"
          className="w-full border border-stone-200 rounded-xl px-3 py-2 mb-2 outline-none"
        />
        <select
          value={newUser.role}
          onChange={(e) => setNewUser((u) => ({ ...u, role: e.target.value }))}
          className="w-full border border-stone-200 rounded-xl px-3 py-2 mb-3 outline-none"
        >
          <option value="kitchen">Kitchen</option>
          <option value="admin">Admin</option>
        </select>
        <button onClick={createUser} className="w-full text-white font-semibold rounded-xl py-2.5" style={{ backgroundColor: ORANGE }}>
          Create User
        </button>
      </div>

      {error && <p className="text-red-500 font-medium mb-3">{error}</p>}

      <h3 className="font-bold text-stone-900 mb-3">Users</h3>
      <div className="flex flex-col gap-3">
        {users.map((u) => (
          <div key={u.id} className="border border-stone-200 rounded-2xl p-4">
            {editingId === u.id ? (
              <div>
                <input
                  value={editForm.username ?? u.username}
                  onChange={(e) => setEditForm((f) => ({ ...f, username: e.target.value }))}
                  className="w-full border border-stone-200 rounded-xl px-3 py-2 mb-2 outline-none"
                />
                <input
                  value={editForm.password ?? ""}
                  onChange={(e) => setEditForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder="New password (leave blank to keep current)"
                  className="w-full border border-stone-200 rounded-xl px-3 py-2 mb-2 outline-none"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => patchUser(u.id, editForm)}
                    className="flex-1 text-white font-semibold rounded-xl py-2"
                    style={{ backgroundColor: ORANGE }}
                  >
                    Save
                  </button>
                  <button onClick={() => setEditingId(null)} className="flex-1 border border-stone-200 rounded-xl py-2 font-semibold text-stone-600">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                {u.profile_pic ? (
                  <img src={u.profile_pic} alt="" loading="lazy" decoding="async" className="w-10 h-10 rounded-full object-cover bg-stone-100" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center">
                    <User size={18} style={{ color: ORANGE }} />
                  </div>
                )}
                <div className="flex-1">
                  <p className="font-bold text-stone-900 text-sm">
                    {u.username} {!u.active && <span className="text-red-500 text-xs">(deactivated)</span>}
                  </p>
                  <p className="text-stone-500 text-xs capitalize">{u.role}</p>
                </div>
                <label className="text-stone-400 cursor-pointer">
                  <ImagePlus size={16} />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => e.target.files[0] && uploadProfilePic(u.id, e.target.files[0])}
                  />
                </label>
                <button onClick={() => { setEditingId(u.id); setEditForm({}); }}>
                  <Pencil size={16} className="text-stone-400" />
                </button>
                <button onClick={() => patchUser(u.id, { active: !u.active })}>
                  {u.active ? <EyeOff size={16} className="text-stone-400" /> : <Check size={16} className="text-emerald-500" />}
                </button>
                <button onClick={() => deleteUser(u.id)}>
                  <Trash2 size={16} className="text-stone-400" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminDashboard({ token, username, settings, refreshSettings, onLogout }) {
  const [tab, setTab] = useState("overview");
  const tabs = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "orders", label: "Orders", icon: ClipboardCheck },
    { id: "reports", label: "Reports", icon: BarChart3 },
    { id: "menu", label: "Menu", icon: UtensilsCrossed },
    { id: "users", label: "Users", icon: UsersIcon },
    { id: "settings", label: "Settings", icon: SettingsIcon },
  ];

  return (
    <div className="px-5 pt-6 pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-stone-900">Admin</h1>
          <p className="text-stone-500 mt-1">Signed in as {username}</p>
        </div>
        <button onClick={onLogout} className="flex items-center gap-1.5 text-stone-500 text-sm font-medium">
          <LogOut size={16} /> Log out
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto mt-5 mb-5 -mx-5 px-5">
        {tabs.map((t) => (
          <Pill key={t.id} active={tab === t.id} onClick={() => setTab(t.id)} icon={<t.icon size={14} />}>
            {t.label}
          </Pill>
        ))}
      </div>

      {tab === "overview" && <AdminOverviewTab token={token} />}
      {tab === "orders" && <AdminOrdersTab token={token} settings={settings} />}
      {tab === "reports" && <AdminReportsTab token={token} />}
      {tab === "menu" && <AdminMenuTab token={token} />}
      {tab === "users" && <AdminUsersTab token={token} />}
      {tab === "settings" && <AdminSettingsTab token={token} settings={settings} onUpdated={refreshSettings} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------

export default function App() {
  const [tab, setTab] = useState("home");
  const [cart, setCart] = useState({});
  const [order, setOrder] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [placing, setPlacing] = useState(false);

  // If the URL has ?payment_order=..., we've just been redirected back
  // from the payment gateway — show the confirmation screen instead of
  // the normal app until that's resolved.
  const [paymentReturnOrder] = useState(() => new URLSearchParams(window.location.search).get("payment_order"));

  const [menu, setMenu] = useState([]);
  const [categories, setCategories] = useState([]);
  const [settings, setSettings] = useState({
    delivery_charge: 2,
    delivery_open: true,
    store_open: true,
    cash_enabled: true,
    min_delivery_amount: 100,
    prep_time_minutes: 20,
    restaurant_name: "My Canteen",
    restaurant_logo: "",
    support_number: "8873718153",
    sound_enabled: true,
    upi_id: "",
  });
  const [menuError, setMenuError] = useState("");

  const [authView, setAuthView] = useState(false); // false | "login"
  const [authToken, setAuthToken] = useState(null);
  const [authUsername, setAuthUsername] = useState("");
  const [authRole, setAuthRole] = useState(null); // "admin" | "kitchen"

  const loadPublicData = useCallback(() => {
    Promise.all([api("/menu"), api("/categories"), api("/settings")])
      .then(([m, c, s]) => {
        setMenu(m);
        setCategories(c);
        setSettings(s);
        setMenuError("");
      })
      .catch(() => setMenuError("Could not reach the server — check that the backend is running."));
  }, []);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  const addItem = (item) => setCart((c) => ({ ...c, [item.id]: { ...item, qty: (c[item.id]?.qty || 0) + 1 } }));
  const incItem = (id) => setCart((c) => ({ ...c, [id]: { ...c[id], qty: c[id].qty + 1 } }));
  const decItem = (id) =>
    setCart((c) => {
      const qty = c[id].qty - 1;
      if (qty <= 0) {
        const next = { ...c };
        delete next[id];
        return next;
      }
      return { ...c, [id]: { ...c[id], qty } };
    });
  const clearCart = () => setCart({});
  const cartCount = Object.values(cart).reduce((s, i) => s + i.qty, 0);

  const handlePlaceOrder = async ({ name, phone, orderType, paymentMethod, specialInstructions }) => {
    setPlacing(true);
    try {
      const items = Object.values(cart).map((i) => ({ id: i.id, name: i.name, price: i.price, qty: i.qty }));
      const data = await api("/orders", {
        method: "POST",
        body: JSON.stringify({ name, phone, orderType, paymentMethod, items, specialInstructions }),
      });

      if (paymentMethod === "upi") {
        // Hand off to the payment gateway. The order already exists as
        // "pending" — the gateway's webhook (or our status poll on return)
        // is what actually marks it paid. Cart stays intact until we know
        // the redirect succeeded, in case initiate itself fails.
        const returnUrl = `${window.location.origin}${window.location.pathname}`;
        const { redirectUrl } = await api("/payments/initiate", {
          method: "POST",
          body: JSON.stringify({ orderNumber: data.orderNumber, returnUrl }),
        });
        setCart({});
        window.location.href = redirectUrl;
        return; // page is navigating away — nothing else to do
      }

      setOrder({ orderNumber: data.orderNumber, orderType, paymentMethod });
      setCart({});
      setCheckoutOpen(false);
      setShowConfirm(true);
    } finally {
      setPlacing(false);
    }
  };

  const logout = () => {
    setAuthToken(null);
    setAuthRole(null);
    setAuthView(false);
  };

  // Clears ?payment_order= from the address bar so a refresh doesn't
  // re-trigger the return flow, then goes to Track for that order.
  const finishPaymentReturn = (orderNumber) => {
    window.history.replaceState({}, "", window.location.pathname);
    setOrder({ orderNumber, orderType: "pickup", paymentMethod: "upi" });
    setTab("track");
  };

  if (paymentReturnOrder) {
    return (
      <div className="min-h-screen bg-white flex justify-center font-sans">
        <div className="w-full max-w-md min-h-screen bg-white">
          <PaymentReturnScreen orderNumber={paymentReturnOrder} onSuccess={finishPaymentReturn} onGiveUp={finishPaymentReturn} />
        </div>
      </div>
    );
  }

  if (authView === "login") {
    return (
      <div className="min-h-screen bg-white flex justify-center font-sans">
        <div className="w-full max-w-md min-h-screen bg-white">
          <LoginScreen
            onBack={() => setAuthView(false)}
            onLoggedIn={(token, username, role) => {
              setAuthToken(token);
              setAuthUsername(username);
              setAuthRole(role);
              setAuthView("dashboard");
            }}
          />
        </div>
      </div>
    );
  }

  if (authView === "dashboard" && authRole === "kitchen") {
    return (
      <div className="min-h-screen bg-white flex justify-center font-sans">
        <div className="w-full max-w-md min-h-screen bg-white">
          <KitchenDashboard token={authToken} username={authUsername} settings={settings} onLogout={logout} />
        </div>
      </div>
    );
  }

  if (authView === "dashboard" && authRole === "admin") {
    return (
      <div className="min-h-screen bg-white flex justify-center font-sans">
        <div className="w-full max-w-md min-h-screen bg-white">
          <AdminDashboard
            token={authToken}
            username={authUsername}
            settings={settings}
            refreshSettings={loadPublicData}
            onLogout={logout}
          />
        </div>
      </div>
    );
  }

  let content;
  if (tab === "home") {
    content = (
      <HomeScreen
        menu={menu}
        categories={categories}
        cart={cart}
        addItem={addItem}
        decItem={decItem}
        incItem={incItem}
        goMenu={() => setTab("menu")}
        goLogin={() => setAuthView("login")}
        storeOpen={settings.store_open}
      />
    );
  } else if (tab === "menu") {
    content = <MenuScreen menu={menu} categories={categories} cart={cart} addItem={addItem} decItem={decItem} incItem={incItem} />;
  } else if (tab === "cart") {
    content = checkoutOpen ? (
      <CheckoutScreen cart={cart} settings={settings} placing={placing} onBack={() => setCheckoutOpen(false)} onPlaceOrder={handlePlaceOrder} />
    ) : (
      <CartScreen cart={cart} decItem={decItem} incItem={incItem} clearCart={clearCart} goCheckout={() => setCheckoutOpen(true)} />
    );
  } else if (tab === "track") {
    content = <TrackScreen orderNumber={order?.orderNumber} />;
  }

  return (
    <div className="min-h-screen bg-white flex justify-center font-sans">
      <div className="w-full max-w-md min-h-screen relative bg-white">
        {menuError && <p className="text-center text-xs text-amber-600 bg-amber-50 py-1.5">{menuError}</p>}
        {!settings.store_open && (tab === "home" || tab === "menu") && !showConfirm && <ClosedBanner />}
        <div className="pb-24">
          {showConfirm ? (
            <ConfirmScreen order={order} onTrack={() => { setShowConfirm(false); setTab("track"); }} />
          ) : (
            content
          )}
        </div>
        {!showConfirm && <BottomNav tab={tab} setTab={setTab} cartCount={cartCount} />}
      </div>
    </div>
  );
}
