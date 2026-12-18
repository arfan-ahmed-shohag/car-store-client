import { Outlet } from "react-router";
import NavBar from "./pages/shared/NavBar";
import Footer from "./pages/shared/Footer";
import CompareBar from "./pages/compare/CompareBar";
import WishlistSync from "./redux/fetchers/wishlist/WishlistSync";

function App() {
  return (
    <>
      <NavBar />
      <div className="pt-20">
        <Outlet />
      </div>
      <Footer />
      <CompareBar />
      <WishlistSync />
    </>
  );
}

export default App;
