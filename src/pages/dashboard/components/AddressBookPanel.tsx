import { useState, type FormEvent } from "react";
import { MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  useCreateAddressMutation,
  useDeleteAddressMutation,
  useGetMyAddressesQuery,
  useSetDefaultAddressMutation,
  useUpdateAddressMutation,
} from "../../../redux/fetchers/account/addressApi";
import { apiErrorMessage } from "../../../redux/api/baseApi";
import AddressFields from "../../../components/address/AddressFields";
import { addressFormFrom, emptyAddressForm, formatAddress, LABEL_NAMES, toAddressInput, type AddressFormValue } from "../../../components/address/addressFormat";
import type { Address } from "../../../types/api";
import { Badge, EmptyState, Modal } from "./DashboardUi";
import { Sk } from "../../../components/skeleton/Sk";

const MAX_ADDRESSES = 10;

/** The customer's saved delivery addresses: add, edit, choose the default, delete. */
export default function AddressBookPanel({ name, phone }: { name: string; phone: string }) {
  const { data: addresses = [], isLoading } = useGetMyAddressesQuery();
  const [setDefault, { isLoading: settingDefault }] = useSetDefaultAddressMutation();
  const [deleteAddress, { isLoading: deleting }] = useDeleteAddressMutation();
  // null: closed; "new": adding; otherwise the address being edited.
  const [editing, setEditing] = useState<Address | "new" | null>(null);
  const busy = settingDefault || deleting;

  const makeDefault = async (address: Address) => {
    try {
      await setDefault(address.id).unwrap();
      toast.success("Default address updated.");
    } catch (error) {
      toast.error(apiErrorMessage(error, "We couldn't change your default address."));
    }
  };

  const remove = async (address: Address) => {
    if (!window.confirm(`Delete the address for ${address.recipientName}?`)) return;
    try {
      await deleteAddress(address.id).unwrap();
      toast.success("Address deleted.");
    } catch (error) {
      toast.error(apiErrorMessage(error, "We couldn't delete this address."));
    }
  };

  return (
    <section className="admin-panel admin-form-panel">
      <div className="admin-panel__heading">
        <div><h3>Address book</h3><p>Saved addresses appear at checkout. The default one is chosen for you.</p></div>
        <button type="button" className="admin-button admin-button--secondary" onClick={() => setEditing("new")} disabled={addresses.length >= MAX_ADDRESSES}><Plus aria-hidden="true" />Add address</button>
      </div>
      <div className="admin-form-panel__body">
        {isLoading ? (
          <div className="address-book" aria-hidden="true"><Sk className="sk-fill" style={{ height: 120 }} /><Sk className="sk-fill" style={{ height: 120 }} /></div>
        ) : addresses.length === 0 ? (
          <EmptyState title="No saved addresses" description="Add one now, or save it the next time you check out." />
        ) : (
          <ul className="address-book">
            {addresses.map((address) => (
              <li key={address.id} className={`address-card${address.isDefault ? " is-default" : ""}`}>
                <div className="address-card__head">
                  <MapPin aria-hidden="true" />
                  <strong>{address.recipientName}</strong>
                  <Badge tone="processing">{LABEL_NAMES[address.label]}</Badge>
                  {address.isDefault && <Badge tone="active">Default</Badge>}
                </div>
                <p>{formatAddress(address)}</p>
                <p>{address.phone}</p>
                <div className="address-card__actions">
                  <button type="button" className="address-card__action" onClick={() => setEditing(address)} disabled={busy}><Pencil aria-hidden="true" />Edit</button>
                  {!address.isDefault && <button type="button" className="address-card__action" onClick={() => makeDefault(address)} disabled={busy}><Star aria-hidden="true" />Set as default</button>}
                  <button type="button" className="address-card__action address-card__action--danger" onClick={() => remove(address)} disabled={busy}><Trash2 aria-hidden="true" />Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {addresses.length >= MAX_ADDRESSES && <p className="admin-form-note">You can save up to {MAX_ADDRESSES} addresses. Delete one to add another.</p>}
      </div>
      {editing && (
        <AddressDialog
          key={editing === "new" ? "new" : editing.id}
          address={editing === "new" ? null : editing}
          initial={editing === "new" ? { ...emptyAddressForm(name, phone), isDefault: addresses.length === 0 } : addressFormFrom(editing)}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}

function AddressDialog({ address, initial, onClose }: { address: Address | null; initial: AddressFormValue; onClose: () => void }) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [createAddress, { isLoading: creating }] = useCreateAddressMutation();
  const [updateAddress, { isLoading: updating }] = useUpdateAddressMutation();
  const saving = creating || updating;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    const body = toAddressInput(form);
    try {
      if (address) await updateAddress({ id: address.id, ...body }).unwrap();
      else await createAddress(body).unwrap();
      toast.success(address ? "Address updated." : "Address added.");
      onClose();
    } catch (err) {
      setError(apiErrorMessage(err, "We couldn't save this address. Please check it and try again."));
    }
  };

  return (
    <Modal open onOpenChange={(open) => { if (!open) onClose(); }} title={address ? "Edit address" : "Add an address"} description="Choose the location from the lists so your delivery reaches the right place.">
      <form className="admin-modal__body admin-form" onSubmit={submit}>
        <AddressFields value={form} onChange={setForm} fieldClass="admin-field" rowClass="admin-field-grid" disabled={saving} bookControls isCurrentDefault={address?.isDefault} />
        {error && <p className="admin-form-error" role="alert">{error}</p>}
        <div className="admin-modal__actions">
          <button type="button" className="admin-button admin-button--secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="admin-button admin-button--primary" disabled={saving}>{saving ? "Saving…" : "Save address"}</button>
        </div>
      </form>
    </Modal>
  );
}
