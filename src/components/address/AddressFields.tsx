import LocationFields from "./LocationFields";
import { LABEL_NAMES, type AddressFormValue } from "./addressFormat";

interface Props {
  value: AddressFormValue;
  onChange: (value: AddressFormValue) => void;
  fieldClass: string;
  rowClass: string;
  disabled?: boolean;
  /** Show the label (Home/Work/Other) and "default" controls: address book only. */
  bookControls?: boolean;
  /** Shown under the default checkbox when this already is the default (it cannot be unset here). */
  isCurrentDefault?: boolean;
}

/** Recipient, phone, location dropdowns and street lines: one delivery address. */
export default function AddressFields({ value, onChange, fieldClass, rowClass, disabled, bookControls, isCurrentDefault }: Props) {
  const set = (patch: Partial<AddressFormValue>) => onChange({ ...value, ...patch });
  return (
    <>
      <div className={rowClass}>
        <label className={fieldClass}><span>Full name *</span><input value={value.recipientName} onChange={(event) => set({ recipientName: event.target.value })} disabled={disabled} required minLength={2} maxLength={120} autoComplete="name" /></label>
        <label className={fieldClass}><span>Phone number *</span><input type="tel" value={value.phone} onChange={(event) => set({ phone: event.target.value })} disabled={disabled} required maxLength={20} placeholder="01XXXXXXXXX" autoComplete="tel" /></label>
      </div>
      <LocationFields value={value} onChange={(location) => onChange({ ...value, ...location })} fieldClass={fieldClass} rowClass={rowClass} disabled={disabled} />
      <label className={fieldClass}><span>Address *</span><input value={value.line1} onChange={(event) => set({ line1: event.target.value })} disabled={disabled} required minLength={3} maxLength={200} placeholder="House, road, block or village" autoComplete="address-line1" /></label>
      <label className={fieldClass}><span>Apartment, floor or landmark</span><input value={value.line2} onChange={(event) => set({ line2: event.target.value })} disabled={disabled} maxLength={200} placeholder="Optional" autoComplete="address-line2" /></label>
      {bookControls && (
        <div className={rowClass}>
          <fieldset className={fieldClass} style={{ border: 0, padding: 0, margin: 0 }}>
            <legend style={{ marginBottom: 8 }}>Label</legend>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
              {(Object.keys(LABEL_NAMES) as AddressFormValue["label"][]).map((label) => (
                <label key={label} className="admin-check"><input type="radio" name="address-label" checked={value.label === label} onChange={() => set({ label })} disabled={disabled} /><span>{LABEL_NAMES[label]}</span></label>
              ))}
            </div>
          </fieldset>
          <label className="admin-check" style={{ alignSelf: "end" }}>
            <input type="checkbox" checked={value.isDefault} onChange={(event) => set({ isDefault: event.target.checked })} disabled={disabled || isCurrentDefault} />
            <span>{isCurrentDefault ? "This is your default address" : "Use as my default address"}</span>
          </label>
        </div>
      )}
    </>
  );
}
