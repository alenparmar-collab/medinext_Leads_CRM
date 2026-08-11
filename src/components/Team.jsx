function Team({ teamMembers }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("recruiter");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [created, setCreated] = useState(null);

  const genPassword = () => Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 6).toUpperCase();

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr(""); setCreated(null);
    try {
      await createTeamMember({ name: name.trim(), email: email.trim(), password, role });
      setCreated({ name: name.trim(), email: email.trim(), password });
      setName(""); setEmail(""); setPassword(""); setRole("recruiter");
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
        <div className="text-xs font-semibold text-stone-700 uppercase tracking-wide">Add a team member</div>
        <form onSubmit={submit} className="grid sm:grid-cols-2 gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" required
            className="text-sm border border-stone-300 rounded-md p-2" />
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" required
            className="text-sm border border-stone-300 rounded-md p-2" />
          <div className="flex gap-2">
            <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Temporary password" required minLength={6}
              className="flex-1 text-sm border border-stone-300 rounded-md p-2" />
            <button type="button" onClick={() => setPassword(genPassword())}
              className="text-xs px-2.5 py-1.5 rounded-md border border-stone-300 text-stone-600">Generate</button>
          </div>
          <select value={role} onChange={(e) => setRole(e.target.value)}
            className="text-sm border border-stone-300 rounded-md p-2 bg-white">
            <option value="recruiter">Recruiter</option>
            <option value="manager">Manager</option>
          </select>
          <button type="submit" disabled={busy}
            className="sm:col-span-2 text-sm px-4 py-2 rounded-md bg-stone-900 text-white font-medium disabled:opacity-40">
            {busy ? "Creating..." : "Create account"}
          </button>
        </form>
        {err && <div className="text-xs text-red-600">{err}</div>}
        {created && (
          <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-3 text-sm text-emerald-900 space-y-1">
            <div className="font-semibold">{created.name}'s account is live.</div>
            <div>Share these with them to sign in: <span className="font-mono">{created.email}</span> / <span className="font-mono">{created.password}</span></div>
            <CopyBtn text={`Email: ${created.email}\nPassword: ${created.password}`} label="Copy credentials" />
          </div>
        )}
      </div>

      <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
        <div className="px-4 py-2.5 border-b border-stone-100 text-xs font-semibold text-stone-700 uppercase tracking-wide">
          Team ({teamMembers.length})
        </div>
        {teamMembers.length === 0 ? (
          <div className="p-6"><EmptyState title="No team members yet." hint="Add the first one above." /></div>
        ) : (
          <div className="divide-y divide-stone-100">
            {teamMembers.map((u) => (
              <div key={u.uid} className="px-4 py-2.5 flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-stone-900">{u.name}</div>
                  <div className="text-xs text-stone-500">{u.email}</div>
                </div>
                <span className="text-[11px] uppercase tracking-wide text-stone-400">{u.role}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
