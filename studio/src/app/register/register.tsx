"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { registerUser } from "@/services/auth";
import { UserRole } from "@/types/user";

export default function RegisterPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<UserRole>("marketer");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);
      await registerUser(email, password, role);

      if (role === "creator") {
        router.push("/creator/dashboard");
        return;
      }

      router.push("/dashboard");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Registration failed.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="max-w-md mx-auto p-6">
      <h1 className="text-3xl font-bold mb-2">Create account</h1>
      <p className="text-sm text-gray-600 mb-6">
        Join as a marketer or creator.
      </p>

      <form onSubmit={handleRegister} className="space-y-4">
        <div className="space-y-2">
          <label className="block text-sm font-medium">Role</label>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRole("marketer")}
              className={`border rounded px-4 py-3 text-left ${
                role === "marketer" ? "border-black" : "border-gray-300"
              }`}
            >
              <div className="font-medium">Marketer</div>
              <div className="text-sm text-gray-500">
                Find creators and launch campaigns
              </div>
            </button>

            <button
              type="button"
              onClick={() => setRole("creator")}
              className={`border rounded px-4 py-3 text-left ${
                role === "creator" ? "border-black" : "border-gray-300"
              }`}
            >
              <div className="font-medium">Creator</div>
              <div className="text-sm text-gray-500">
                Showcase past work and bid on campaigns
              </div>
            </button>
          </div>
        </div>

        <input
          type="email"
          placeholder="Email"
          className="w-full border rounded px-3 py-2"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="Password"
          className="w-full border rounded px-3 py-2"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="Confirm password"
          className="w-full border rounded px-3 py-2"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />

        <button
          type="submit"
          className="w-full border rounded px-4 py-2"
          disabled={loading}
        >
          {loading ? "Creating account..." : `Register as ${role}`}
        </button>

        {error && <p className="text-red-600 text-sm">{error}</p>}
      </form>
    </main>
  );
}