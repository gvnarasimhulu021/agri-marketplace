import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { RootLayout } from "./components/layout/RootLayout";
import { DashboardShell } from "./components/layout/DashboardShell";
import { ScrollToTop } from "./components/layout/ScrollToTop";
import { RoleRoute } from "./components/guards/RouteGuards";
import { ToastProvider } from "./components/ui/Toast";
import { AuthProvider } from "./features/auth/AuthContext";
import { LoginPage } from "./features/auth/LoginPage";
import { RegisterPage } from "./features/auth/RegisterPage";
import { ForgotPasswordPage } from "./features/auth/ForgotPasswordPage";
import { AccountPage } from "./features/auth/AccountPage";
import { CatalogPage } from "./features/catalog/CatalogPage";
import { ProductDetailPage } from "./features/catalog/ProductDetailPage";
import { CartPage } from "./features/cart/CartPage";
import { CheckoutPage } from "./features/cart/CheckoutPage";
import { BuyerOrdersPage } from "./features/buyer/BuyerOrdersPage";
import { BuyerOrderDetailPage } from "./features/buyer/BuyerOrderDetailPage";
import { FarmerDashboardPage } from "./features/farmer/FarmerDashboardPage";
import { FarmerProductsPage } from "./features/farmer/FarmerProductsPage";
import { FarmerProductFormPage } from "./features/farmer/FarmerProductFormPage";
import { FarmerOrdersPage } from "./features/farmer/FarmerOrdersPage";
import { FarmerOrderDetailPage } from "./features/farmer/FarmerOrderDetailPage";
import { FarmerPayoutSettingsPage } from "./features/farmer/FarmerPayoutSettingsPage";
import { AdminDashboardPage } from "./features/admin/AdminDashboardPage";
import { AdminUsersPage } from "./features/admin/AdminUsersPage";
import { AdminProductsPage } from "./features/admin/AdminProductsPage";
import { AdminOrdersPage } from "./features/admin/AdminOrdersPage";
import { AdminOrderDetailPage } from "./features/admin/AdminOrderDetailPage";
import { AdminSettlementsPage } from "./features/admin/AdminSettlementsPage";
import { ForbiddenPage, NotFoundPage } from "./features/misc/ErrorPages";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 10_000,
    },
    mutations: {
      retry: 0,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BrowserRouter>
          <AuthProvider>
            <ScrollToTop />
            <Routes>
              <Route element={<RootLayout />}>
                <Route index element={<CatalogPage />} />
                <Route path="products/:id" element={<ProductDetailPage />} />
                <Route path="login" element={<LoginPage />} />
                <Route path="register" element={<RegisterPage />} />
                <Route path="forgot-password" element={<ForgotPasswordPage />} />
                <Route path="403" element={<ForbiddenPage />} />

                <Route element={<RoleRoute roles={["BUYER", "FARMER"]} />}>
                  <Route path="account" element={<AccountPage />} />
                </Route>

                <Route element={<RoleRoute roles={["BUYER"]} />}>
                  <Route path="cart" element={<CartPage />} />
                  <Route path="checkout" element={<CheckoutPage />} />
                  <Route path="orders" element={<BuyerOrdersPage />} />
                  <Route path="orders/:id" element={<BuyerOrderDetailPage />} />
                </Route>

                <Route
                  element={
                    <RoleRoute roles={["FARMER"]}>
                      <DashboardShell role="FARMER" />
                    </RoleRoute>
                  }
                >
                  <Route path="farmer" element={<FarmerDashboardPage />} />
                  <Route path="farmer/products" element={<FarmerProductsPage />} />
                  <Route path="farmer/products/new" element={<FarmerProductFormPage />} />
                  <Route path="farmer/products/:id/edit" element={<FarmerProductFormPage />} />
                  <Route path="farmer/orders" element={<FarmerOrdersPage />} />
                  <Route path="farmer/orders/:id" element={<FarmerOrderDetailPage />} />
                  <Route path="farmer/payout-settings" element={<FarmerPayoutSettingsPage />} />
                </Route>

                <Route
                  element={
                    <RoleRoute roles={["ADMIN"]}>
                      <DashboardShell role="ADMIN" />
                    </RoleRoute>
                  }
                >
                  <Route path="admin" element={<AdminDashboardPage />} />
                  <Route path="admin/users" element={<AdminUsersPage />} />
                  <Route path="admin/products" element={<AdminProductsPage />} />
                  <Route path="admin/orders" element={<AdminOrdersPage />} />
                  <Route path="admin/orders/:id" element={<AdminOrderDetailPage />} />
                  <Route path="admin/settlements" element={<AdminSettlementsPage />} />
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}
