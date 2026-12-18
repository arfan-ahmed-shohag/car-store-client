import { Link, useLocation, useNavigate } from "react-router";
import { useState } from "react";
import { FieldValues, SubmitHandler, useForm } from "react-hook-form";
import { useLoginMutation } from "../../redux/fetchers/auth/authApi";
import { toast } from "react-toastify";
import { TbFidgetSpinner } from "react-icons/tb";
import { ArrowRight, CarFront, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, UserRound } from "lucide-react";
import { Button } from "../../components/ui/button";
import { useAppDispatch } from "../../redux/hooks";
import { setCredentials } from "../../redux/fetchers/auth/authSlice";
import { setCurrency } from "../../redux/fetchers/currency/currencySlice";
import { apiErrorMessage } from "../../redux/api/baseApi";
import "./Login.css";
import "../passwordReset/PasswordReset.css";

const Login = () => {
  const { register, handleSubmit, setValue } = useForm();
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate()
  const location = useLocation()
  const dispatch = useAppDispatch();

  const [login, { isLoading }] = useLoginMutation();

  // Demo accounts come from env, so no real credentials are shipped in the bundle by default.
  const demoCredential = {
    admin: { email: import.meta.env.VITE_DEMO_ADMIN_EMAIL as string | undefined, password: import.meta.env.VITE_DEMO_ADMIN_PASSWORD as string | undefined },
    user: { email: import.meta.env.VITE_DEMO_USER_EMAIL as string | undefined, password: import.meta.env.VITE_DEMO_USER_PASSWORD as string | undefined },
  };
  const hasDemo = (role: "admin" | "user") => Boolean(demoCredential[role].email && demoCredential[role].password);

  const fillDemo = (role: "admin" | "user") => {
    setValue("email", demoCredential[role].email ?? "");
    setValue("password", demoCredential[role].password ?? "");
  };

  const onSubmit: SubmitHandler<FieldValues> = async (formData) => {
    try {
      const session = await login({ email: String(formData.email ?? ""), password: String(formData.password ?? "") }).unwrap();
      dispatch(setCredentials(session));
      if (session.user.preferredCurrency) dispatch(setCurrency(session.user.preferredCurrency));
      toast.success(`Welcome back, ${session.user.firstName}!`);
      // Return to where the visitor came from (with its query string, and the "Buy now" item if any).
      const from = location.state?.from;
      const target = typeof from === "string" ? from : from ? `${from.pathname ?? "/"}${from.search ?? ""}` : "/";
      navigate(target.startsWith("/") && !target.startsWith("//") ? target : "/", { replace: true, state: location.state?.checkout });
    } catch (err) {
      toast.error(apiErrorMessage(err, "We couldn't sign you in. Please try again."));
    }
  };

  return (
    <section className="login-page" aria-labelledby="login-title">
      <div className="login-page__container">
        <div className="login-page__layout">
          <aside className="login-story" aria-labelledby="login-story-title">
            <img className="login-story__image" src="/images/hero/drive-your-dream.jpg" alt="" />
            <div className="login-story__shade" aria-hidden="true" />
            <div className="login-story__copy">
              <p className="login-story__eyebrow">Welcome to AutoSphere</p>
              <h2 id="login-story-title">Your next drive.<br /><span>Starts here.</span></h2>
              <p className="login-story__description">From everyday journeys to open-road adventures, find a car that feels like you.</p>
            </div>
            <div className="login-story__footer">
              <CarFront aria-hidden="true" />
              <p>Every journey begins with the right car.</p>
            </div>
          </aside>

          <div className="login-panel">
            <div className="login-panel__content">
              <div className="login-panel__heading">
                <p className="login-panel__eyebrow">Welcome back</p>
                <h1 id="login-title">Sign in to your account</h1>
                <p>Good to see you again. Let’s get you back on the road.</p>
              </div>

              <form className="login-form" onSubmit={handleSubmit(onSubmit)} aria-busy={isLoading}>
                <div className="login-form__field">
                  <label htmlFor="email">Your email</label>
                  <div className="login-form__input-wrap">
                    <Mail aria-hidden="true" />
                    <input type="email" id="email" className="login-form__input" placeholder="name@company.com" {...register("email")} />
                  </div>
                </div>
                <div className="login-form__field">
                  <div className="login-form__label-row">
                    <label htmlFor="password">Password</label>
                    <Link to="/forgot-password" className="login-form__forgot">Forgot password?</Link>
                  </div>
                  <div className="login-form__input-wrap">
                    <LockKeyhole aria-hidden="true" />
                    <input type={showPassword ? "text" : "password"} id="password" placeholder="••••••••" className="login-form__input login-form__input--password" {...register("password")} />
                    <button type="button" className="login-form__password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} aria-controls="password" onClick={() => setShowPassword((visible) => !visible)}>
                      {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                    </button>
                  </div>
                </div>
                {isLoading ? (
                  <Button className="login-form__submit" aria-label="Signing in">
                    <TbFidgetSpinner className="animate-spin" size={24} />
                    <span>Signing in…</span>
                  </Button>
                ) : (
                  <Button type="submit" className="login-form__submit">
                    Sign in <ArrowRight aria-hidden="true" />
                  </Button>
                )}

                <p className="login-form__signup">
                  Don’t have an account yet? <Link to="/registration">Sign up</Link>
                </p>
              </form>

              {(hasDemo("user") || hasDemo("admin")) && <div className="login-demo">
                <p className="login-demo__label">Explore with a demo account</p>
                <div className="login-demo__buttons">
                  {hasDemo("user") && <Button type="button" variant="outline" className="login-demo__button" onClick={() => fillDemo("user")}>
                    <UserRound aria-hidden="true" /> User Credential
                  </Button>}
                  {hasDemo("admin") && <Button type="button" variant="outline" className="login-demo__button" onClick={() => fillDemo("admin")}>
                    <ShieldCheck aria-hidden="true" /> Admin Credential
                  </Button>}
                </div>
              </div>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Login;
