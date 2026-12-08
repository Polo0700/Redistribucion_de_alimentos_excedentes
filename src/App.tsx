import { Navigate, Route, Routes } from "react-router-dom";
import { TemporalProvider } from "./context/TemporalContext";
import { RequireAuth } from "./components/RequireAuth";
import { PublicLayout } from "./layout/PublicLayout";
import AboutPage from "./pages/AboutPage";
import CartPage from "./pages/CartPage";
import CatalogPage from "./pages/CatalogPage";
import DonatePage from "./pages/DonatePage";
import DonationResultPage from "./pages/DonationResultPage";
import LoginPage from "./pages/LoginPage";
import MisOperacionesPage from "./pages/MisOperacionesPage";
import PaymentHistoryPage from "./pages/PaymentHistoryPage";
import UserPanelPage from "./pages/UserPanelPage";
import MyOrdersPage from "./pages/MyOrdersPage";
import MyRequestsPage from "./pages/MyRequestsPage";
import PaymentPage from "./pages/PaymentPage";
import PaymentResultPage from "./pages/PaymentResultPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import ProfilePage from "./pages/ProfilePage";
import RegistroDetallePage from "./pages/RegistroDetallePage";
import RegisterPage from "./pages/RegisterPage";
import ReservationsPage from "./pages/ReservationsPage";
import WishlistPage from "./pages/WishlistPage";
/** Esta funcion pinta la rutas que se usan
 * @returns: las paginas que se usan en la aplicacion, con sus rutas y layouts correspondientes
 */
export default function App() {
  return (
    <TemporalProvider>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Navigate to="/catalogo" replace />} />
          <Route path="/catalogo" element={<CatalogPage />} />
          <Route path="/catalogo/:id" element={<ProductDetailPage />} />
          <Route path="/informacion" element={<AboutPage />} />


          <Route path="/registro" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Área privada: requiere sesión activa */}
          <Route element={<RequireAuth />}>
            <Route path="/perfil" element={<ProfilePage />} />
            <Route path="/panel" element={<UserPanelPage />} />
            <Route path="/mis-solicitudes" element={<MyRequestsPage />} />
            <Route
              path="/mis-solicitudes/:id"
              element={<RegistroDetallePage />}
            />

            <Route path="/mis-pedidos" element={<MyOrdersPage />} />
            <Route
              path="/mis-apartados"
              element={<MisOperacionesPage tipo="apartado" />}
            />
            <Route
              path="/mis-reservaciones"
              element={<MisOperacionesPage tipo="reservacion" />}
            />
            <Route path="/pago" element={<PaymentPage />} />
            <Route path="/pago/resultado" element={<PaymentResultPage />} />
            <Route path="/donar" element={<DonatePage />} />
            <Route path="/donar/resultado" element={<DonationResultPage />} />
            <Route path="/historial-pagos" element={<PaymentHistoryPage />} />
          </Route>


          <Route path="/carrito" element={<CartPage />} />
          <Route path="/favoritos" element={<WishlistPage />} />
          <Route path="/apartados" element={<ReservationsPage />} />

          <Route
            path="*"
            element={
              <div className="mx-auto max-w-xl rounded-xl border border-gray-200 bg-white p-10 text-center">
                <h2 className="text-lg font-semibold text-gray-900">
                  Página no encontrada
                </h2>
                <p className="mt-2 text-sm text-gray-500">
                  La ruta solicitada no existe.
                </p>
              </div>
            }
          />
        </Route>
      </Routes>
    </TemporalProvider>
  );
}
