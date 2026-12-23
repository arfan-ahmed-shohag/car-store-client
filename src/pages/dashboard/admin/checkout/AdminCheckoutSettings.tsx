import { useState, type FormEvent } from "react";
import { Banknote, Check, Ticket, Truck } from "lucide-react";
import { Link } from "react-router";
import { toast } from "sonner";
import { EmptyState, PageHeading } from "../../components/DashboardUi";
import { useGetCheckoutSettingsQuery, useSaveCheckoutSettingsMutation } from "../../../../redux/fetchers/admin/couponApi";
import { apiErrorMessage } from "../../../../redux/api/baseApi";
import type { CheckoutSettings } from "../../../../types/api";

interface Draft { deliveryFeeUsd: string; deliveryFeeBdt: string; freeDeliveryOverUsd: string; freeDeliveryOverBdt: string; codEnabled: boolean }

const toDraft = (settings: CheckoutSettings): Draft => ({
  deliveryFeeUsd: String(settings.deliveryFeeUsd),
  deliveryFeeBdt: String(settings.deliveryFeeBdt),
  freeDeliveryOverUsd: settings.freeDeliveryOverUsd === null ? "" : String(settings.freeDeliveryOverUsd),
  freeDeliveryOverBdt: settings.freeDeliveryOverBdt === null ? "" : String(settings.freeDeliveryOverBdt),
  codEnabled: settings.codEnabled,
});

export default function AdminCheckoutSettings() {
  const { data, isLoading, isError, refetch } = useGetCheckoutSettingsQuery();

  return (
    <div className="admin-workspace">
      <PageHeading eyebrow="Checkout" title="Delivery & payment" description="Set the delivery charge and choose whether customers can pay in cash on delivery.">
        <Link className="admin-button admin-button--secondary" to="/admin/coupons"><Ticket aria-hidden="true" />Coupons</Link>
      </PageHeading>
      {isLoading ? <section className="admin-panel"><div className="admin-panel__heading"><div><h3>Loading settings…</h3></div></div></section> : isError || !data ? (
        <EmptyState title="We couldn't load the checkout settings" description="Please try again."><button type="button" className="admin-button admin-button--secondary" onClick={() => refetch()}>Try again</button></EmptyState>
      ) : (
        // Keyed by the saved values, so the form starts from them again after each save.
        <SettingsForm key={JSON.stringify(data)} settings={data} />
      )}
    </div>
  );
}

function SettingsForm({ settings }: { settings: CheckoutSettings }) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(settings));
  const [error, setError] = useState("");
  const [save, { isLoading: saving }] = useSaveCheckoutSettingsMutation();
  const update = <Key extends keyof Draft>(key: Key, value: Draft[Key]) => setDraft((current) => ({ ...current, [key]: value }));
  const optional = (value: string) => (value.trim() === "" ? null : Number(value));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    try {
      await save({
        deliveryFeeUsd: Number(draft.deliveryFeeUsd),
        deliveryFeeBdt: Number(draft.deliveryFeeBdt),
        freeDeliveryOverUsd: optional(draft.freeDeliveryOverUsd),
        freeDeliveryOverBdt: optional(draft.freeDeliveryOverBdt),
        codEnabled: draft.codEnabled,
      }).unwrap();
      toast.success("Checkout settings saved.");
    } catch (err) {
      setError(apiErrorMessage(err, "We couldn't save the checkout settings."));
    }
  };

  return (
    <form className="admin-checkout-settings" onSubmit={submit}>
      <section className="admin-panel admin-form-panel">
        <div className="admin-panel__heading"><div><h3>Delivery charge</h3><p>A flat fee added to every order at checkout. Set it to 0 for free delivery.</p></div><Truck className="admin-panel__subtle-icon" aria-hidden="true" /></div>
        <div className="admin-form-panel__body admin-form">
          <div className="admin-field-grid">
            <label className="admin-field"><span>Delivery fee (USD) *</span><input type="number" min={0} step="0.01" value={draft.deliveryFeeUsd} onChange={(event) => update("deliveryFeeUsd", event.target.value)} required /></label>
            <label className="admin-field"><span>Delivery fee (BDT) *</span><input type="number" min={0} step="0.01" value={draft.deliveryFeeBdt} onChange={(event) => update("deliveryFeeBdt", event.target.value)} required /></label>
            <label className="admin-field"><span>Free delivery over (USD)</span><input type="number" min={1} step="0.01" value={draft.freeDeliveryOverUsd} onChange={(event) => update("freeDeliveryOverUsd", event.target.value)} placeholder="Never free" /><small>Counted on the cars' total after any coupon.</small></label>
            <label className="admin-field"><span>Free delivery over (BDT)</span><input type="number" min={1} step="0.01" value={draft.freeDeliveryOverBdt} onChange={(event) => update("freeDeliveryOverBdt", event.target.value)} placeholder="Never free" /></label>
          </div>
        </div>
      </section>

      <section className="admin-panel admin-form-panel">
        <div className="admin-panel__heading"><div><h3>Payment methods</h3><p>Online card payments through Stripe are always available, up to Stripe's limit of 999,999.99 per order.</p></div><Banknote className="admin-panel__subtle-icon" aria-hidden="true" /></div>
        <div className="admin-form-panel__body admin-form">
          <div className="admin-toggle-row">
            <div>
              <strong>Cash on delivery</strong>
              <p>Customers place the order now and pay in cash when the car arrives. The order goes straight to processing, and it's marked paid when you mark it delivered.</p>
            </div>
            <button type="button" className="admin-switch" role="switch" aria-checked={draft.codEnabled} aria-label="Offer cash on delivery" onClick={() => update("codEnabled", !draft.codEnabled)}><span /></button>
          </div>
        </div>
      </section>

      {error && <p className="admin-form-error" role="alert">{error}</p>}
      <div className="admin-checkout-settings__actions">
        <button type="submit" className="admin-button admin-button--primary" disabled={saving}><Check aria-hidden="true" />{saving ? "Saving…" : "Save settings"}</button>
      </div>
    </form>
  );
}
