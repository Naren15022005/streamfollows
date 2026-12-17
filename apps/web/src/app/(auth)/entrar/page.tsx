import { AuthHeading } from "@/components/auth-heading";
import { SignInForm } from "@/components/sign-in-form";

export default function SignIn() {
  return <SignInForm heading={<AuthHeading as="h1" title="Inicia sesión" hint="Qué bueno verte de nuevo." />} />;
}
