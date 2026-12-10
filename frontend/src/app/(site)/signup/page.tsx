import type { Metadata } from "next";
import AuthForm from "@/components/login/auth-form";

export const metadata: Metadata = {
  title: "Sign up | KarmaChakra",
  description: "Create your KarmChakra account and start your karma journey.",
};

export default function SignupPage() {
  return <AuthForm initialMode="signup" />;
}
