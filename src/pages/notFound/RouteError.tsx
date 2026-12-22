import { useEffect } from "react";
import { isRouteErrorResponse, Link, useRouteError } from "react-router";
import { Home, RefreshCw, TriangleAlert } from "lucide-react";
import NotFound from "./NotFound";
import "./NotFound.css";

/** Friendly screen for errors thrown while a page renders, instead of the router's raw error page. */
const RouteError = () => {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;

  useEffect(() => {
    if (!notFound) {
      document.title = "Something went wrong | AutoSphere";
      console.error(error);
    }
  }, [error, notFound]);

  if (notFound) return <NotFound />;

  return (
    <main className="status-page status-page--standalone">
      <div className="status-page__card" role="alert">
        <span className="status-page__icon status-page__icon--error" aria-hidden="true"><TriangleAlert /></span>
        <h1>Something went wrong</h1>
        <p className="status-page__text">This page ran into a problem and couldn't load. Reloading usually fixes it. If it keeps happening, please contact us.</p>
        <div className="status-page__actions">
          <button type="button" className="status-page__button status-page__button--primary" onClick={() => window.location.reload()}><RefreshCw aria-hidden="true" />Reload page</button>
          <Link to="/" className="status-page__button" reloadDocument><Home aria-hidden="true" />Back to home</Link>
        </div>
      </div>
    </main>
  );
};

export default RouteError;
