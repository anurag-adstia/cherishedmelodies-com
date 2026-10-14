import type { Metadata } from "next";
import { LoginClient } from "./LoginClient";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="hero-glow">
      <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12 sm:px-6">
        <LoginClient />
      </div>
    </div>
  );
}
