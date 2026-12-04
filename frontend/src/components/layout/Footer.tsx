import { Link } from "react-router-dom";
import { Sprout, Truck, Wallet, Wheat } from "lucide-react";
import { useAuth } from "../../features/auth/AuthContext";
import { Container } from "./Container";

export function Footer() {
  const { user } = useAuth();
  const isBuyer = !user || user.role === "BUYER";
  const isFarmer = user?.role === "FARMER";
  const isAdmin = user?.role === "ADMIN";

  return (
    <footer className="app-footer mt-16">
      <Container className="grid gap-8 py-9 sm:grid-cols-2 sm:gap-10 sm:py-12 lg:grid-cols-[1.4fr_0.8fr_0.8fr_1fr]">
        <div className="max-w-sm">
          <div className="flex items-center gap-2.5">
            <span className="brand-icon h-9 w-9">
              <Wheat className="h-4 w-4" aria-hidden />
            </span>
            <span className="text-lg font-black tracking-tight text-white">
              Agri<span className="text-amber-300">Market</span>
            </span>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-emerald-100/65">
            Farm-fresh produce delivered from Indian farmers to your door, paid in cash
            when your order arrives.
          </p>
          <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-semibold text-emerald-50/80">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1">
              <Wallet className="h-3.5 w-3.5 text-amber-300" aria-hidden /> Cash on delivery
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1">
              <Truck className="h-3.5 w-3.5 text-amber-300" aria-hidden /> Free over ₹500
            </span>
          </div>
        </div>

        <div>
          <p className="text-xs font-extrabold tracking-[0.14em] text-amber-200 uppercase">Shop</p>
          <ul className="mt-3 space-y-2 text-sm text-emerald-100/65">
            <li><Link to="/">Browse produce</Link></li>
            {isBuyer && (
              <>
                <li><Link to="/cart">Your cart</Link></li>
                <li><Link to="/orders">Your orders</Link></li>
              </>
            )}
            {isFarmer && <li><Link to="/farmer">Farmer dashboard</Link></li>}
            {isAdmin && <li><Link to="/admin">Admin console</Link></li>}
          </ul>
        </div>

        <div>
          <p className="text-xs font-extrabold tracking-[0.14em] text-amber-200 uppercase">
            {isFarmer ? "Your farm" : isAdmin ? "Platform" : "Sell"}
          </p>
          <ul className="mt-3 space-y-2 text-sm text-emerald-100/65">
            {isFarmer ? (
              <>
                <li><Link to="/farmer/products">Your produce</Link></li>
                <li><Link to="/farmer/orders">Farm orders</Link></li>
              </>
            ) : isAdmin ? (
              <>
                <li><Link to="/admin/users">Manage users</Link></li>
                <li><Link to="/admin/orders">All orders</Link></li>
              </>
            ) : (
              <>
                <li><Link to="/register?role=FARMER">Become a farmer</Link></li>
                <li><Link to="/login">Farmer sign in</Link></li>
              </>
            )}
          </ul>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5 sm:p-4">
          <p className="flex items-center gap-2 text-sm font-extrabold text-white">
            <Sprout className="h-4 w-4 text-amber-300" aria-hidden />
            Grown with care
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/60">
            Supporting local farms with transparent prices and cash on delivery.
          </p>
          {isBuyer ? (
            <Link
              to="/register?role=FARMER"
              className="mt-3 inline-flex text-xs font-bold text-amber-300 hover:text-amber-200"
            >
              Join as a farmer →
            </Link>
          ) : (
            <Link
              to={isFarmer ? "/farmer/products/new" : "/admin/products"}
              className="mt-3 inline-flex text-xs font-bold text-amber-300 hover:text-amber-200"
            >
              {isFarmer ? "List new produce →" : "Review listings →"}
            </Link>
          )}
        </div>
      </Container>
      <div className="border-t border-white/10 py-4">
        <Container className="flex flex-col gap-1.5 text-xs text-emerald-100/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} AgriMarket. All rights reserved.</p>
          <p>Cash on delivery · ₹49 delivery · Free above ₹500</p>
        </Container>
      </div>
    </footer>
  );
}
