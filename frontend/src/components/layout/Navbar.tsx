import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  ClipboardList,
  House,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  ShoppingBasket,
  Sparkles,
  UserRound,
  Users,
  WalletCards,
  Wheat,
  X,
} from "lucide-react";
import { useAuth } from "../../features/auth/AuthContext";
import { useCart } from "../../hooks/useCart";
import { cn, initials } from "../../lib/format";
import { Badge } from "../ui/Badge";
import { buttonClasses } from "../ui/Button";
import { useToast } from "../ui/Toast";
import { Container } from "./Container";

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
}

function navigationFor(role: string | undefined): NavItem[] {
  if (role === "FARMER") {
    return [
      { to: "/farmer", label: "Dashboard", icon: LayoutDashboard },
      { to: "/farmer/products", label: "Products", icon: Package },
      { to: "/farmer/orders", label: "Orders", icon: ClipboardList },
      { to: "/farmer/payout-settings", label: "Payout Details", icon: WalletCards },
    ];
  }
  if (role === "ADMIN") {
    return [
      { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { to: "/admin/users", label: "Users", icon: Users },
      { to: "/admin/products", label: "Products", icon: Package },
      { to: "/admin/orders", label: "Orders", icon: ClipboardList },
      { to: "/admin/settlements", label: "Settlements", icon: WalletCards },
    ];
  }
  return [];
}

export function Navbar() {
  const { user, logout } = useAuth();
  const { data: cart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const items = navigationFor(user?.role);
  const isBuyer = user?.role === "BUYER";
  const mobileItems: NavItem[] =
    user?.role === "ADMIN"
      ? items
      : user?.role === "FARMER"
        ? [
            { to: "/farmer/products", label: "My Produce", icon: Package, end: true },
            { to: "/farmer/products/new", label: "Add Produce", icon: Plus, end: true },
            { to: "/farmer/orders", label: "Orders", icon: ClipboardList, end: true },
            { to: "/farmer/payout-settings", label: "Payout Details", icon: WalletCards, end: true },
            { to: "/account", label: "Account", icon: UserRound, end: true },
          ]
        : user?.role === "BUYER"
          ? [
              { to: "/orders", label: "My Orders", icon: ClipboardList },
              { to: "/cart", label: "Cart", icon: ShoppingBasket, end: true },
              { to: "/account", label: "Account", icon: UserRound, end: true },
            ]
          : [];

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    toast.info("You have been signed out.");
    navigate("/");
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn("nav-pill px-3 py-1.5 text-xs text-stone-600 sm:px-3.5 sm:py-2 sm:text-sm", isActive && "active");

  return (
    <header className="app-header sticky top-0 z-40">
      <div className="announcement-bar hidden sm:block">
        <Container className="flex h-8 items-center justify-between text-[11px] font-semibold">
          <span className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden />
            Farm-direct produce, delivered fresh
          </span>
          <span className="flex items-center gap-5 text-emerald-100/90">
            <span>Cash on delivery</span>
            <span>Free delivery</span>
          </span>
        </Container>
      </div>
      <Container>
        <div className="flex h-16 items-center justify-between gap-2 sm:h-[72px] sm:gap-4">
          <Link to="/" className="flex shrink-0 items-center gap-2.5 sm:gap-3" aria-label="AgriMarket home">
            <span className="brand-icon h-9 w-9 sm:h-10 sm:w-10">
              <Wheat className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden />
            </span>
            <span className="text-lg font-semibold tracking-tight text-stone-900 sm:text-xl sm:font-black">
              Agri<span className="text-emerald-700">Market</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {(!user || isBuyer) && (
              <NavLink to="/" end className={navLinkClass}>
                Browse
              </NavLink>
            )}
            {items.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.to === "/farmer" || item.to === "/admin"} className={navLinkClass}>
                {item.label}
              </NavLink>
            ))}
            {isBuyer && (
              <NavLink to="/orders" className={navLinkClass}>
                My orders
              </NavLink>
            )}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            {isBuyer && (
              <Link
                to="/cart"
                className="relative rounded-xl border border-stone-200 bg-white p-2.5 text-stone-600 transition hover:border-emerald-300 hover:text-emerald-700"
                aria-label={`Cart with ${cart?.itemCount ?? 0} items`}
              >
                <ShoppingBasket className="h-5 w-5" aria-hidden />
                {Boolean(cart?.itemCount) && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-stone-950">
                    {cart?.itemCount}
                  </span>
                )}
              </Link>
            )}

            {user ? (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((open) => !open)}
                  className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white py-1.5 pr-2 pl-1.5 transition hover:border-stone-300"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                >
                  <span className="avatar-chip h-9 w-9 text-xs">
                    {initials(user.name)}
                  </span>
                  <span className="max-w-28 truncate text-sm font-semibold text-stone-800">{user.name}</span>
                  <ChevronDown className="h-4 w-4 text-stone-400" aria-hidden />
                </button>
                {menuOpen && (
                  <div
                    className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl"
                    role="menu"
                  >
                    <div className="border-b border-stone-100 px-4 py-3">
                      <p className="truncate text-sm font-bold text-stone-900">{user.name}</p>
                      <p className="truncate text-xs text-stone-500">{user.email}</p>
                      <div className="mt-2">
                        <Badge tone={user.role === "ADMIN" ? "indigo" : user.role === "FARMER" ? "emerald" : "sky"}>
                          {user.role}
                        </Badge>
                      </div>
                    </div>
                    <div className="p-1.5">
                      <Link
                        to={user.role === "ADMIN" ? "/admin" : user.role === "FARMER" ? "/farmer" : "/orders"}
                        className="block rounded-lg px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100"
                        role="menuitem"
                      >
                        {user.role === "BUYER" ? "My orders" : "Dashboard"}
                      </Link>
                      {user.role !== "ADMIN" && (
                        <Link
                          to="/account"
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100"
                          role="menuitem"
                        >
                          <UserRound className="h-4 w-4" aria-hidden />
                          Account &amp; privacy
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
                        role="menuitem"
                      >
                        <LogOut className="h-4 w-4" aria-hidden />
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link to="/login" className={buttonClasses("ghost", "md")}>
                  Log in
                </Link>
                <Link to="/register" className={buttonClasses("primary", "md")}>
                  Create account
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            {isBuyer && (
              <Link to="/cart" className="relative rounded-xl border border-stone-200 p-2 text-stone-600 sm:p-2.5" aria-label="Cart">
                <ShoppingBasket className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden />
                {Boolean(cart?.itemCount) && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-stone-950">
                    {cart?.itemCount}
                  </span>
                )}
              </Link>
            )}
            {!user && (
              <Link
                to="/login"
                className="rounded-xl px-2 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-100"
              >
                Log in
              </Link>
            )}
            {(!user || isBuyer) && (
              <Link
                to="/"
                className="rounded-xl border border-stone-200 p-2 text-stone-700 transition hover:border-emerald-300 hover:text-emerald-700"
                aria-label="Home"
                title="Home"
              >
                <House className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden />
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              className="rounded-xl border border-stone-200 p-2 text-stone-700 sm:p-2.5"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden /> : <Menu className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden />}
            </button>
          </div>
        </div>
      </Container>

      {mobileOpen && (
        <div className="border-t border-stone-200 bg-white md:hidden">
          <div className="max-h-[calc(100dvh_-_4rem)] overflow-y-auto overscroll-contain">
            <Container className="py-3">
              {mobileItems.length > 0 && (
                <nav className="flex w-full flex-col gap-1" aria-label="Mobile">
                  {mobileItems.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end ?? (item.to === "/admin" || item.to === "/farmer")}
                      className={({ isActive }) =>
                        cn(
                          "nav-pill flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-stone-600 transition",
                          isActive && "active",
                        )
                      }
                    >
                      <item.icon className="h-4 w-4 shrink-0" aria-hidden />
                      <span>{item.label}</span>
                      {item.to === "/cart" && Boolean(cart?.itemCount) && (
                        <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                          {cart?.itemCount}
                        </span>
                      )}
                    </NavLink>
                  ))}
                </nav>
              )}
              <div className={cn(mobileItems.length > 0 && "mt-3 border-t border-stone-100 pt-3")}>
                {user ? (
                  <>
                    <div className="mb-3 flex min-w-0 items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-stone-900">{user.name}</p>
                        <p className="truncate text-xs text-stone-500">{user.email}</p>
                      </div>
                      <Badge tone={user.role === "ADMIN" ? "indigo" : user.role === "FARMER" ? "emerald" : "sky"}>
                        {user.role}
                      </Badge>
                    </div>
                    {user.role !== "ADMIN" && (
                      <Link
                        to="/account"
                        className={cn(buttonClasses("outline", "md"), "mb-2 w-full justify-start gap-2")}
                      >
                        <UserRound className="h-4 w-4" aria-hidden />
                        Account &amp; privacy
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className={cn(buttonClasses("outline", "md"), "w-full justify-start gap-2 text-rose-600")}
                    >
                      <LogOut className="h-4 w-4" aria-hidden />
                      Sign out
                    </button>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link to="/login" className={buttonClasses("outline", "md")}>
                      Log in
                    </Link>
                    <Link to="/register" className={buttonClasses("primary", "md")}>
                      Sign up
                    </Link>
                  </div>
                )}
              </div>
            </Container>
          </div>
        </div>
      )}
    </header>
  );
}
