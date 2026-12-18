import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { ArrowRight, Eye, EyeOff, LinkIcon, LockKeyhole } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "../../components/ui/button";
import { useResetPasswordMutation, useVerifyResetTokenQuery } from "../../redux/fetchers/auth/authApi";
import { apiErrorMessage } from "../../redux/api/baseApi";
import AuthShell from "./AuthShell";

const TOKEN_RULE = /^[A-Za-z0-9_-]{43}$/;
const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token") ?? "";
  const wellFormed = TOKEN_RULE.test(token);
  const { data: valid, isLoading: checking } = useVerifyResetTokenQuery(token, { skip: !wellFormed });
  const [resetPassword, { isLoading }] = useResetPasswordMutation();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!PASSWORD_RULE.test(password)) return setError("Use at least 8 characters with at least one letter and one number.");
    if (password !== confirm) return setError("The two passwords don't match.");
    setError("");
    try {
      const message = await resetPassword({ token, password, confirmPassword: confirm }).unwrap();
      toast.success(message);
      navigate("/login", { replace: true });
    } catch (err) {
      setError(apiErrorMessage(err, "We couldn't reset your password. Please request a new link."));
    }
  };

  const invalid = !wellFormed || (!checking && valid === false);

  return (
    <AuthShell titleId="reset-title" eyebrow="New password" title="Choose a new password" description="Pick a strong password you haven't used here before. You'll be signed out on all devices.">
      {checking ? (
        <p className="reset-hint" role="status">Checking your link…</p>
      ) : invalid ? (
        <div className="login-form">
          <div className="reset-notice reset-notice--error" role="alert">
            <LinkIcon aria-hidden="true" />
            <p>This reset link is invalid or has expired. Links work once and only for 30 minutes.</p>
          </div>
          <Button asChild className="login-form__submit"><Link to="/forgot-password">Request a new link <ArrowRight aria-hidden="true" /></Link></Button>
          <p className="login-form__signup"><Link to="/login">Back to sign in</Link></p>
        </div>
      ) : (
        <form className="login-form" onSubmit={submit} aria-busy={isLoading} noValidate>
          {([["new-password", "New password", password, setPassword], ["confirm-password", "Confirm new password", confirm, setConfirm]] as const).map(([id, label, value, setValue]) => (
            <div className="login-form__field" key={id}>
              <label htmlFor={id}>{label}</label>
              <div className="login-form__input-wrap">
                <LockKeyhole aria-hidden="true" />
                <input type={show ? "text" : "password"} id={id} className="login-form__input login-form__input--password" autoComplete="new-password" placeholder="••••••••" value={value} onChange={(event) => setValue(event.target.value)} maxLength={128} required />
                {id === "new-password" && (
                  <button type="button" className="login-form__password-toggle" aria-label={show ? "Hide passwords" : "Show passwords"} onClick={() => setShow((visible) => !visible)}>
                    {show ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                  </button>
                )}
              </div>
            </div>
          ))}
          <p className="reset-hint">At least 8 characters, with at least one letter and one number.</p>
          {error && <p className="reset-error" role="alert">{error}</p>}
          <Button type="submit" className="login-form__submit" disabled={isLoading}>{isLoading ? "Saving…" : <>Reset password <ArrowRight aria-hidden="true" /></>}</Button>
        </form>
      )}
    </AuthShell>
  );
}
