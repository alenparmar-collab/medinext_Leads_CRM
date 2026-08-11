function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try { await login(email.trim(), password); }
    catch (e) {
      setErr(
        e.code === "auth/invalid-credential" || e.code === "auth/wrong-password" || e.code === "auth/user-not-found"
          ? "Email or password is wrong."
          : "Could not sign in: " + e.message
      );
    }
    setBusy(false);
  };

  return (
    <div className="min-h-screen bg-stone-100 flex items-center justify-center px-4">
      <form onSubmit={submit} className="w-full max-w-sm bg-white border border-stone-200 rounded-xl p-6 space-y-4">
        <div>
          <div className="text-[11px] tracking-widest uppercase text-emerald-700 font-bold">MediNext</div>
          <h1 className="text-xl font-bold text-stone-900">Pipeline</h1>
          <div className="text-xs text-stone-500 mt-1">Sign in with the account your manager set up for you.</div>
        </div>
        <div className="space-y-2">
          <input
            type="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="you@medinextglobal.com"
            className="w-full text-sm border border-stone-300 rounded-md p-2.5"
          />
          <input
            type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full text-sm border border-stone-300 rounded-md p-2.5"
          />
        </div>
        {err && <div className="text-xs text-red-600">{err}</div>}
        <button type="submit" disabled={busy}
          className="w-full text-sm px-4 py-2.5 rounded-md bg-stone-900 text-white font-medium disabled:opacity-40">
          {busy ? "Signing in..." : "Sign in"}
        </button>
        <div className="text-xs text-stone-400 text-center">
          No account? Ask your manager, accounts are created inside the app, not self-service.
        </div>
      </form>
    </div>
  );
}
