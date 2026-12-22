import { useEffect } from "react";
import { Link } from "react-router";
import { CarFront, Home, Search } from "lucide-react";
import "./NotFound.css";

/** Shown for any address the site doesn't have. */
const NotFound = () => {
  useEffect(() => {
    document.title = "Page not found | AutoSphere";
  }, []);

  return (
    <main className="status-page">
      <div className="status-page__card">
        <span className="status-page__icon" aria-hidden="true"><CarFront /></span>
        <p className="status-page__code">404</p>
        <h1>This road doesn't lead anywhere</h1>
        <p className="status-page__text">The page you're looking for was moved, removed or never existed. Check the address, or keep browsing our cars.</p>
        <div className="status-page__actions">
          <Link to="/" className="status-page__button status-page__button--primary"><Home aria-hidden="true" />Back to home</Link>
          <Link to="/products" className="status-page__button"><Search aria-hidden="true" />Browse cars</Link>
        </div>
      </div>
    </main>
  );
};

export default NotFound;
