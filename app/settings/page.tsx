"use client";

import { useState } from "react";

export default function SettingsPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [saved, setSaved] = useState(false);

  function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setSaved(true);

    setTimeout(() => {
      setSaved(false);
    }, 2000);
  }

  return (
    <main className="min-h-screen bg-[#0F1115] px-8 py-8 text-white">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-semibold">Settings</h1>

        <p className="mt-1 text-sm text-[#9CA3AF]">
          Manage your account and application settings.
        </p>

        <form
          onSubmit={handleSave}
          className="mt-8 rounded-xl border border-[#2A2E38] bg-[#151820] p-6"
        >
          <h2 className="text-lg font-semibold">
            General Settings
          </h2>

          <div className="mt-6 space-y-5">
            <div>
              <label className="mb-2 block text-sm text-[#9CA3AF]">
                Name
              </label>

              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-lg border border-[#2A2E38] bg-[#0F1115] px-4 py-3 text-sm text-white outline-none focus:border-[#14B8A6]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-[#9CA3AF]">
                Email
              </label>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-[#2A2E38] bg-[#0F1115] px-4 py-3 text-sm text-white outline-none focus:border-[#14B8A6]"
              />
            </div>
          </div>

          <div className="mt-6 flex items-center gap-4">
            <button
              type="submit"
              className="rounded-lg bg-[#14B8A6] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0D9488]"
            >
              Save Changes
            </button>

            {saved && (
              <span className="text-sm text-green-400">
                Settings saved.
              </span>
            )}
          </div>
        </form>
      </div>
    </main>
  );
}