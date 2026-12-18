import { Link, useLocation } from "react-router";
import { ArrowLeftRight, X } from "lucide-react";
import { useAppDispatch } from "../../redux/hooks";
import { clearCompare, MAX_COMPARE, removeFromCompare } from "../../redux/fetchers/shopping/shoppingSlice";
import { useCompare } from "../../redux/fetchers/shopping/useCompare";
import { CAR_IMAGE_FALLBACK } from "../../utils/productDisplay";
import "./CompareBar.css";

/** Pages where the bar would cover the main action or repeat the page itself. */
const HIDDEN_ON = ["/compare", "/checkout", "/cart"];

/** The cars picked for comparison, with a button to the compare page. Hidden while empty. */
export default function CompareBar() {
  const dispatch = useAppDispatch();
  const { pathname } = useLocation();
  const { items } = useCompare();
  if (items.length === 0 || HIDDEN_ON.includes(pathname)) return null;
  const ready = items.length >= 2;

  return (
    <aside className="compare-bar" aria-label="Cars to compare">
      <div className="compare-bar__cars">
        {items.map((item) => (
          <div key={item.productId} className="compare-bar__car" title={item.name}>
            <img src={item.image ?? CAR_IMAGE_FALLBACK} alt={item.name} />
            <button type="button" aria-label={`Remove ${item.name} from compare`} onClick={() => dispatch(removeFromCompare(item.productId))}><X aria-hidden="true" /></button>
          </div>
        ))}
        {Array.from({ length: MAX_COMPARE - items.length }, (_, index) => <span key={index} className="compare-bar__empty" aria-hidden="true">Add car</span>)}
      </div>
      <p className="compare-bar__text" aria-live="polite">{ready ? `${items.length} cars selected` : "Add 1 more car"}</p>
      <button type="button" className="compare-bar__clear" onClick={() => dispatch(clearCompare())}>Clear</button>
      <Link className="compare-bar__go" to={`/compare?ids=${items.map((item) => item.productId).join(",")}`} aria-disabled={!ready} tabIndex={ready ? undefined : -1}>
        <ArrowLeftRight aria-hidden="true" />Compare
      </Link>
    </aside>
  );
}
