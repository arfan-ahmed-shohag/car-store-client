import { useRef, useState, type FormEvent } from "react";
import { Camera, Eye, EyeOff, KeyRound, Save, ShieldCheck, UserRound } from "lucide-react";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "../../../redux/hooks";
import { setCredentials, setUserProfile, user as selectUser } from "../../../redux/fetchers/auth/authSlice";
import { useChangePasswordMutation, useGetAvatarSignatureMutation, useUpdateMeMutation } from "../../../redux/fetchers/auth/authApi";
import { apiErrorMessage } from "../../../redux/api/baseApi";
import { setCurrency } from "../../../redux/fetchers/currency/currencySlice";
import { uploadToCloudinary } from "../../../utils/cloudinaryUpload";
import type { AuthUser } from "../../../types/api";
import { Avatar, PageHeading } from "./DashboardUi";
import AddressBookPanel from "./AddressBookPanel";
import { formatDate } from "./dashboardFormat";

const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;
const PHONE_RULE = /^(\+?\d{7,15}|01[3-9]\d{8})$/;
const CURRENCIES = ["BDT", "USD"] as const;

type ProfileForm = Record<"firstName" | "lastName" | "phoneNumber" | "gender" | "dateOfBirth" | "about" | "preferredCurrency", string> & { marketingOptIn: boolean };

const toForm = (profile: AuthUser | null): ProfileForm => ({
  firstName: profile?.firstName ?? "",
  lastName: profile?.lastName ?? "",
  phoneNumber: profile?.phoneNumber ?? "",
  gender: profile?.gender ?? "",
  dateOfBirth: profile?.dateOfBirth ? profile.dateOfBirth.slice(0, 10) : "",
  about: profile?.about ?? "",
  preferredCurrency: profile?.preferredCurrency ?? "",
  marketingOptIn: profile?.marketingOptIn ?? false,
});

/** Profile, photo and password for the signed-in account; used by both dashboards. */
export default function AccountProfile({ eyebrow = "Your account", description = "Keep your details up to date so we can reach you about your orders." }: { eyebrow?: string; description?: string }) {
  const dispatch = useAppDispatch();
  const profile = useAppSelector(selectUser);
  const [form, setForm] = useState<ProfileForm>(() => toForm(profile));
  const [updateMe, { isLoading: saving }] = useUpdateMeMutation();
  const [getSignature] = useGetAvatarSignatureMutation();
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const isAdmin = profile?.role === "admin";

  const update = <K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) => setForm((current) => ({ ...current, [key]: value }));

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const phone = form.phoneNumber.replace(/[\s-]/g, "");
    if (phone && !PHONE_RULE.test(phone)) {
      toast.error("Please enter a valid phone number.");
      return;
    }
    // Empty optional text fields are sent as "" (clears them); date and phone are only sent when set.
    const body = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      about: form.about.trim(),
      preferredCurrency: CURRENCIES.find((currency) => currency === form.preferredCurrency) ?? null,
      marketingOptIn: form.marketingOptIn,
      ...(phone ? { phoneNumber: phone } : {}),
      ...(form.gender ? { gender: form.gender } : {}),
      ...(form.dateOfBirth ? { dateOfBirth: form.dateOfBirth } : {}),
    };
    try {
      const updated = await updateMe(body).unwrap();
      dispatch(setUserProfile(updated));
      if (updated.preferredCurrency) dispatch(setCurrency(updated.preferredCurrency));
      setForm(toForm(updated));
      toast.success("Your profile was updated.");
    } catch (error) {
      toast.error(apiErrorMessage(error, "We couldn't save your profile. Please try again."));
    }
  };

  const changeAvatar = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const signature = await getSignature().unwrap();
      const uploaded = await uploadToCloudinary(file, signature);
      const updated = await updateMe({ avatarUrl: uploaded.url }).unwrap();
      dispatch(setUserProfile(updated));
      toast.success("Your photo was updated.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : apiErrorMessage(error, "We couldn't update your photo."));
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  if (!profile) return null;

  return (
    <div className="admin-workspace">
      <PageHeading eyebrow={eyebrow} title="My profile" description={description} />
      <div className="admin-account-layout">
        <aside className="admin-panel admin-profile-card">
          <Avatar name={profile.fullName} imageUrl={profile.avatarUrl} seed={profile.id} />
          <h3>{profile.fullName}</h3>
          <p>{profile.email}</p>
          <span className="admin-profile-role">{isAdmin ? <><ShieldCheck aria-hidden="true" />Administrator</> : <><UserRound aria-hidden="true" />Customer</>}</span>
          <div><span>Member since</span><strong>{formatDate(profile.createdAt)}</strong></div>
          <div><span>Last sign-in</span><strong>{formatDate(profile.lastLoginAt)}</strong></div>
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" id="avatar-upload" onChange={(event) => changeAvatar(event.target.files?.[0])} />
          <label htmlFor="avatar-upload" className="admin-button admin-button--secondary" aria-disabled={uploading} style={{ cursor: "pointer" }}><Camera aria-hidden="true" />{uploading ? "Uploading…" : "Change photo"}</label>
        </aside>

        <div style={{ display: "grid", gap: 24, minWidth: 0 }}>
          <form className="admin-panel admin-form-panel" onSubmit={saveProfile}>
            <div className="admin-panel__heading"><div><h3>Personal information</h3><p>Used for delivery and to contact you about orders.</p></div></div>
            <div className="admin-form-panel__body admin-form">
              <div className="admin-field-grid">
                <label className="admin-field"><span>First name *</span><input value={form.firstName} onChange={(event) => update("firstName", event.target.value)} required minLength={2} maxLength={50} autoComplete="given-name" /></label>
                <label className="admin-field"><span>Last name *</span><input value={form.lastName} onChange={(event) => update("lastName", event.target.value)} required maxLength={50} autoComplete="family-name" /></label>
              </div>
              <label className="admin-field"><span>Email address</span><input type="email" value={profile.email} readOnly /><small>Contact us if you need to change your email.</small></label>
              <div className="admin-field-grid">
                <label className="admin-field"><span>Phone number</span><input type="tel" value={form.phoneNumber} onChange={(event) => update("phoneNumber", event.target.value)} placeholder="01XXXXXXXXX" maxLength={20} autoComplete="tel" /></label>
                <label className="admin-field"><span>Gender</span><select value={form.gender} onChange={(event) => update("gender", event.target.value)}><option value="">Prefer not to say</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></label>
              </div>
              <div className="admin-field-grid">
                <label className="admin-field"><span>Date of birth</span><input type="date" value={form.dateOfBirth} onChange={(event) => update("dateOfBirth", event.target.value)} max={new Date().toISOString().slice(0, 10)} /></label>
                <label className="admin-field"><span>Preferred currency</span><select value={form.preferredCurrency} onChange={(event) => update("preferredCurrency", event.target.value)}><option value="">No preference</option><option value="BDT">Bangladeshi taka (৳)</option><option value="USD">US dollar ($)</option></select></label>
              </div>
              <label className="admin-field"><span>About you</span><textarea rows={3} value={form.about} onChange={(event) => update("about", event.target.value)} maxLength={500} /></label>
              <label className="admin-check"><input type="checkbox" checked={form.marketingOptIn} onChange={(event) => update("marketingOptIn", event.target.checked)} /><span>Email me about new arrivals, deals and offers. You can turn this off at any time.</span></label>
              <div className="admin-account-save">
                <p className="admin-form-note">Changes are saved to your account.</p>
                <button className="admin-button admin-button--primary" type="submit" disabled={saving}><Save aria-hidden="true" />{saving ? "Saving…" : "Save changes"}</button>
              </div>
            </div>
          </form>
          {!isAdmin && <AddressBookPanel name={profile.fullName} phone={profile.phoneNumber ?? ""} />}
          <PasswordPanel />
        </div>
      </div>
    </div>
  );
}

function PasswordPanel() {
  const dispatch = useAppDispatch();
  const [changePassword, { isLoading }] = useChangePasswordMutation();
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    const formElement = event.currentTarget;
    const data = new FormData(formElement);
    const currentPassword = String(data.get("currentPassword") ?? "");
    const newPassword = String(data.get("newPassword") ?? "");
    if (!PASSWORD_RULE.test(newPassword)) return setError("Use at least 8 characters with a letter and a number.");
    if (newPassword !== String(data.get("confirmPassword") ?? "")) return setError("The new passwords don't match.");
    try {
      const session = await changePassword({ currentPassword, newPassword }).unwrap();
      dispatch(setCredentials(session));
      formElement.reset();
      toast.success("Password changed. You've been signed out on your other devices.");
    } catch (err) {
      setError(apiErrorMessage(err, "We couldn't change your password. Please try again."));
    }
  };

  const type = visible ? "text" : "password";
  return (
    <form className="admin-panel admin-form-panel" onSubmit={submit}>
      <div className="admin-panel__heading">
        <div><h3>Password</h3><p>Changing it signs you out on every other device.</p></div>
        <button type="button" className="admin-icon-button" aria-label={visible ? "Hide passwords" : "Show passwords"} onClick={() => setVisible((value) => !value)}>{visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}</button>
      </div>
      <div className="admin-form-panel__body admin-form">
        <label className="admin-field"><span>Current password</span><input name="currentPassword" type={type} autoComplete="current-password" required maxLength={128} /></label>
        <div className="admin-field-grid">
          <label className="admin-field"><span>New password</span><input name="newPassword" type={type} autoComplete="new-password" required minLength={8} maxLength={128} /></label>
          <label className="admin-field"><span>Confirm new password</span><input name="confirmPassword" type={type} autoComplete="new-password" required minLength={8} maxLength={128} /></label>
        </div>
        {error && <p className="admin-form-error" role="alert">{error}</p>}
        <div className="admin-account-save">
          <p className="admin-form-note">At least 8 characters, with a letter and a number.</p>
          <button className="admin-button admin-button--primary" type="submit" disabled={isLoading}><KeyRound aria-hidden="true" />{isLoading ? "Updating…" : "Update password"}</button>
        </div>
      </div>
    </form>
  );
}
