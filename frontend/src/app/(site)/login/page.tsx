import type { Metadata } from "next";
import AuthForm from "@/components/login/auth-form";

export const metadata: Metadata = {
  title: "Login | KarmaChakra",
  description: "Log in or create your KarmChakra account.",
};

export default function LoginPage() {
  return <AuthForm />;
}
