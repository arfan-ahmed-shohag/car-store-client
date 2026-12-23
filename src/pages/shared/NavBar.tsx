import { Link, NavLink } from "react-router";
import { useEffect, useRef, useState } from "react";
import { Heart, Loader2, LogIn, LogOut, Menu, ShoppingBag, X } from "lucide-react";
import { useSelector } from "react-redux";
import { cn } from "../../lib/utils";
import { Button } from "../../components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../../components/ui/collapsible";
import { currentToken, user } from "../../redux/fetchers/auth/authSlice";
import { useLogout } from "../../redux/fetchers/auth/useLogout";
import type { RootState } from "../../redux/store";
import { ThemeToggle } from "../component/themeToggle";
import CurrencyToggle from "../checkout/CurrencyToggle";
import BrandLogo from "./BrandLogo";
import CartDrawer from "../cart/CartDrawer";
import { useWishlist } from "../../redux/fetchers/wishlist/useWishlist";
import { setCartDrawerOpen } from "../../redux/fetchers/shopping/shoppingSlice";
import { useAppDispatch } from "../../redux/hooks";
import "./NavBar.css";

type MenuItem = { label: string; path: string; /** Left out of the top bar on small laptops; still in the footer and the mobile menu. */ secondary?: boolean };

const menuItems: MenuItem[] = [
  { label: "Home", path: "/" },
  { label: "Products", path: "/products" },
  { label: "Track Order", path: "/track-order" },
  { label: "About", path: "/about", secondary: true },
  { label: "Contact", path: "/contact", secondary: true },
];

const NavBar = () => {
  const [isVisible, setIsVisible] = useState(false);
  const dispatch = useAppDispatch();
  const isCartOpen = useSelector((state: RootState) => state.shopping.cartDrawerOpen ?? false);
  const setIsCartOpen = (open: boolean) => dispatch(setCartDrawerOpen(open));
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const userToken = useSelector(currentToken);
  const userInfo = useSelector(user);
  const { logout, loggingOut } = useLogout();
  const cartCount = useSelector((state: RootState) => state.shopping.cart.reduce((sum, item) => sum + item.quantity, 0));
  const wishlistCount = useWishlist().items.length;

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1280px)");
    const closeOnDesktop = () => { if (desktop.matches) setIsVisible(false); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  useEffect(() => {
    if (!isVisible) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) setIsVisible(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsVisible(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isVisible]);

  const handleLogout = async () => {
    setIsVisible(false);
    await logout();
  };

  const linkClassName = ({ isActive }: { isActive: boolean }) => cn(
    "site-header__link",
    isActive && "site-header__link--active",
  );

  const navigationItems: MenuItem[] = userToken
    ? [...menuItems, { label: "Dashboard", path: `/${userInfo?.role}/dashboard` }]
    : menuItems;

  // On phones the wishlist icon is hidden from the crowded header, so the menu links to it instead.
  const navigationLinks = (mobile = false) => (
    <ul className="site-header__links">
      {(mobile ? [...navigationItems, { label: wishlistCount ? `Wishlist (${wishlistCount})` : "Wishlist", path: "/wishlist" }] : navigationItems).map((item) => (
        <li key={item.path} className={item.secondary ? "site-header__item--secondary" : undefined}>
          <NavLink to={item.path} end={item.path === "/"} className={linkClassName} onClick={() => setIsVisible(false)}>
            {item.label}
          </NavLink>
        </li>
      ))}
    </ul>
  );

  return (
    <Collapsible open={isVisible} onOpenChange={setIsVisible} asChild>
      <header className="site-header" ref={headerRef}>
        <div className="site-header__inner">
          <Link to="/" aria-label="AutoSphere home" className="site-header__brand" onClick={() => setIsVisible(false)}>
            <BrandLogo themeAware />
          </Link>
          <nav aria-label="Main navigation" className="site-header__desktop-nav">{navigationLinks()}</nav>
          <div className="site-header__actions">
            <CurrencyToggle className="site-header__currency" label="Display prices in" />
            <Link to="/wishlist" className="site-header__icon site-header__wishlist" aria-label={wishlistCount ? `Wishlist, ${wishlistCount} ${wishlistCount === 1 ? "car" : "cars"}` : "Wishlist"} title="Wishlist" onClick={() => setIsVisible(false)}>
              <Heart aria-hidden="true" />
              {wishlistCount > 0 && <span className="site-header__badge" aria-hidden="true">{wishlistCount > 99 ? "99+" : wishlistCount}</span>}
            </Link>
            <button type="button" className="site-header__icon" data-cart-target aria-haspopup="dialog" aria-expanded={isCartOpen} aria-label={cartCount ? `Open cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}` : "Open cart"} onClick={() => { setIsVisible(false); setIsCartOpen(true); }}>
              <ShoppingBag aria-hidden="true" />
              {cartCount > 0 && <span className="site-header__badge" aria-hidden="true">{cartCount > 99 ? "99+" : cartCount}</span>}
            </button>
            <ThemeToggle className="site-header__icon" />
            {userToken ? (
              <Button type="button" className="site-header__auth" onClick={handleLogout} disabled={loggingOut} aria-busy={loggingOut} aria-label={loggingOut ? "Logging out" : undefined}>
                {loggingOut ? <Loader2 className="site-header__spin" aria-hidden="true" /> : <LogOut aria-hidden="true" />}<span>{loggingOut ? "Logging out…" : "Log out"}</span>
              </Button>
            ) : (
              <Button asChild className="site-header__auth">
                <Link to="/login" onClick={() => setIsVisible(false)}><LogIn aria-hidden="true" /><span>Login</span></Link>
              </Button>
            )}
            <CollapsibleTrigger asChild aria-controls="main-navigation">
              <button
                ref={menuButtonRef}
                type="button"
                className="site-header__icon site-header__menu-toggle"
                aria-label={isVisible ? "Close main menu" : "Open main menu"}
              >
                {isVisible ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
              </button>
            </CollapsibleTrigger>
          </div>
        </div>
        <CollapsibleContent id="main-navigation" className="site-header__mobile-nav" asChild>
          <nav aria-label="Mobile navigation">
            <div className="site-header__mobile-container">
              {navigationLinks(true)}
              {/* On phones the header has no room for these, so the menu carries them. */}
              <div className="site-header__mobile-extra">
                <div className="site-header__mobile-currency">
                  <span>Currency</span>
                  <CurrencyToggle className="site-header__currency site-header__currency--menu" label="Display prices in" />
                </div>
                <div className="site-header__mobile-auth">
                  {userToken ? (
                    <button type="button" className="site-header__mobile-button" onClick={handleLogout} disabled={loggingOut} aria-busy={loggingOut}>
                      {loggingOut ? <Loader2 className="site-header__spin" aria-hidden="true" /> : <LogOut aria-hidden="true" />}<span>{loggingOut ? "Logging out\u2026" : "Log out"}</span>
                    </button>
                  ) : (
                    <>
                      <Link to="/login" className="site-header__mobile-button" onClick={() => setIsVisible(false)}><LogIn aria-hidden="true" /><span>Login</span></Link>
                      <Link to="/registration" className="site-header__mobile-button site-header__mobile-button--ghost" onClick={() => setIsVisible(false)}><span>Create account</span></Link>
                    </>
                  )}
                </div>
              </div>
            </div>
          </nav>
        </CollapsibleContent>
        <CartDrawer open={isCartOpen} onOpenChange={setIsCartOpen} />
      </header>
    </Collapsible>
  );
};

export default NavBar;
