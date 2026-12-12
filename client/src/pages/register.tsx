import { useState, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { type ApiCountry } from "@/lib/countries";
import { AuthPageShell } from "@/components/auth-page-shell";
import { CountrySelector } from "@/components/country-selector";
import { getReferralCodeFromHash, PENDING_REFERRAL_STORAGE_KEY } from "@/lib/referral-link";
import { ChevronDown, Loader2 } from "lucide-react";
import phoneFieldIcon from "@assets/phone_1793195291747.png";
import passwordFieldIcon from "@assets/password_1793195291656.png";
import invitationFieldIcon from "@assets/vip_(1)_1793195291791.png";

const registerSchema = z.object({
  phone: z.string().min(8, "Enter a valid phone number"),
  country: z.string().min(2, "Select a country"),
  password: z.string().min(6, "Use at least 6 characters"),
  confirmPassword: z.string().min(1, "Confirm your password"),
  invitationCode: z.string().optional(),
})
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })
  ;

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const [, navigate] = useLocation();
  const searchString = useSearch();
  const { register } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [countryModalOpen, setCountryModalOpen] = useState(false);

  const params = new URLSearchParams(searchString);
  // Keep accepting legacy invitation links that placed a second "?" before code.
  const currentInvitationMatch = searchString.match(/[?&]code=([^&?#]+)/i);
  let pendingReferralCode = "";
  try {
    pendingReferralCode = window.sessionStorage.getItem(PENDING_REFERRAL_STORAGE_KEY) || "";
  } catch {
    // The URL-based invitation formats remain available when storage is disabled.
  }
  const refCode = currentInvitationMatch?.[1]
    || params.get("invite")
    || params.get("money")
    || params.get("reg")
    || params.get("code")
    || getReferralCodeFromHash(window.location.hash)
    || pendingReferralCode
    || "";

  const form = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      phone: "",
      country: "",
      password: "",
      confirmPassword: "",
      invitationCode: refCode,
    },
  });

  useEffect(() => {
    try {
      window.sessionStorage.removeItem(PENDING_REFERRAL_STORAGE_KEY);
    } catch {
      // Ignore unavailable browser storage.
    }
  }, []);

  const { data: apiCountries, isLoading: countriesLoading } = useQuery<ApiCountry[]>({
    queryKey: ["/api/countries"],
  });

  const [selectedCountry, setSelectedCountry] = useState("");

  useEffect(() => {
    if (!apiCountries || apiCountries.length === 0) return;
    const isValid = apiCountries.some(
      ac => ac.code.toUpperCase() === selectedCountry.toUpperCase() && ac.isActive,
    );
    if (!isValid) {
      const first = apiCountries.find(ac => ac.isActive);
      if (first) {
        setSelectedCountry(first.code);
        form.setValue("country", first.code);
      }
    }
  }, [apiCountries, selectedCountry, form]);

  const countryData = (() => {
    if (apiCountries && apiCountries.length > 0) {
      const c = apiCountries.find(
        ac => ac.code.toUpperCase() === selectedCountry.toUpperCase() && ac.isActive,
      );
      if (c) return { phonePrefix: c.phonePrefix, name: c.name };
      return null;
    }
    return null;
  })();

  async function onSubmit(data: RegisterForm) {
    const phone = data.phone.trim();
    if (!phone) {
      form.setError("phone", { message: "Enter a valid phone number." });
      return;
    }
    setIsLoading(true);
    try {
      await register({
        fullName: `User_${phone}`,
        phone,
        country: data.country,
        password: data.password,
        confirmPassword: data.confirmPassword,
        invitationCode: data.invitationCode,
      });
      toast({ title: "Sign-up complete", description: "Your account is ready. Welcome!" });
      navigate("/");
    } catch (error: any) {
      toast({ title: "Sign-up failed", description: error.message || "Something went wrong.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  }

  const displayedPrefix = countryData?.phonePrefix || (countriesLoading ? "..." : "");
  const phoneField = form.register("phone");

  return (
    <AuthPageShell mode="register">
      <form className="auth-register-form" onSubmit={form.handleSubmit(onSubmit)}>
        <input type="hidden" {...form.register("country")} />
        <div className="auth-fields">
          <div className="auth-field auth-field-stacked auth-phone-field">
            <div className="auth-field-heading">
              <img className="auth-phone-icon auth-field-icon auth-gold-icon" src={phoneFieldIcon} alt="" aria-hidden="true" />
              <span className="auth-field-caption">Phone</span>
              <button
                type="button"
                className="auth-country-button"
                onClick={() => setCountryModalOpen(true)}
                aria-haspopup="dialog"
                aria-expanded={countryModalOpen}
                aria-label={`Selected country: ${countryData?.name || "none"}, dialing code +${displayedPrefix}`}
                title="Choose a country"
                data-testid="button-select-country"
              >
                <span className="auth-country-value">
                  <ChevronDown aria-hidden="true" />
                  <span className="auth-country-code">+{displayedPrefix}</span>
                </span>
              </button>
            </div>
            <div className="auth-field-input-row">
              <input
                {...phoneField}
                onBlur={(event) => {
                  phoneField.onBlur(event);
                }}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="Phone number"
                aria-label="Phone number"
                aria-invalid={Boolean(form.formState.errors.phone)}
                data-testid="input-phone"
              />
            </div>
          </div>
          {form.formState.errors.phone && <p className="auth-error">{form.formState.errors.phone.message}</p>}
          <div className="auth-field auth-field-stacked auth-password-field">
            <div className="auth-field-heading">
              <img className="auth-leading-icon auth-field-icon auth-gold-icon" src={passwordFieldIcon} alt="" aria-hidden="true" />
              <span className="auth-field-caption">Password</span>
            </div>
            <div className="auth-field-input-row">
              <input
                {...form.register("password")}
                type="password"
                autoComplete="new-password"
                placeholder="Password"
                aria-label="Password"
                aria-invalid={Boolean(form.formState.errors.password)}
                data-testid="input-password"
              />
            </div>
          </div>
          {form.formState.errors.password && <p className="auth-error">{form.formState.errors.password.message}</p>}

          <div className="auth-field auth-field-stacked auth-password-field">
            <div className="auth-field-heading">
              <img className="auth-leading-icon auth-field-icon auth-gold-icon" src={passwordFieldIcon} alt="" aria-hidden="true" />
              <span className="auth-field-caption">Confirm password</span>
            </div>
            <div className="auth-field-input-row">
              <input
                {...form.register("confirmPassword")}
                type="password"
                autoComplete="new-password"
                placeholder="Confirm password"
                aria-label="Confirm password"
                aria-invalid={Boolean(form.formState.errors.confirmPassword)}
                data-testid="input-confirm-password"
              />
            </div>
          </div>
          {form.formState.errors.confirmPassword && <p className="auth-error">{form.formState.errors.confirmPassword.message}</p>}

          <div className="auth-field auth-field-stacked auth-invitation-field">
            <div className="auth-field-heading">
              <img className="auth-leading-icon auth-field-icon auth-gold-icon" src={invitationFieldIcon} alt="" aria-hidden="true" />
              <span className="auth-field-caption">Invitation code</span>
            </div>
            <div className="auth-field-input-row">
              <input
                {...form.register("invitationCode")}
                placeholder="Invitation code"
                aria-label="Invitation code"
                data-testid="input-invitation-code"
              />
            </div>
          </div>
        </div>

        <button type="submit" disabled={isLoading} className="auth-submit" data-testid="button-register">
          {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Create account"}
        </button>
        <p className="auth-switch-copy">
          <span>Already have an account?</span>
          <button type="button" className="auth-switch-link" onClick={() => navigate("/login")} data-testid="link-login">
            Log in
          </button>
        </p>
      </form>
      <CountrySelector
        selectedCountryCode={selectedCountry}
        open={countryModalOpen}
        onClose={() => setCountryModalOpen(false)}
        onSelect={(code) => {
          setSelectedCountry(code);
          form.setValue("country", code, { shouldValidate: true });
        }}
      />
    </AuthPageShell>
  );
}
