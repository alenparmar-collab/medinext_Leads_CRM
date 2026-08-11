function App() {
  const [me, setMe] = useState(undefined); // undefined = loading, null = signed out
  const [leads, setLeads] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [tab, setTab] = useState("home");
  const [callPrepLead, setCallPrepLead] = useState(null);

  useEffect(() => onAuthChange(setMe), []);

  useEffect(() => {
    if (!me || !me.role) { setLeads([]); return; }
    return subscribeLeads(me.role, me.uid, setLeads);
  }, [me && me.uid, me && me.role]);

  useEffect(() => {
    if (!me || !me.role) { setTeamMembers([]); return; }
    return subscribeUsers(setTeamMembers);
  }, [me && me.uid]);

  if (me === undefined) {
    return <div className="min-h-screen bg-stone-100 flex items-center justify-center text-sm text-stone-400">Loading...</div>;
  }
  if (me === null) return <Login />;
  if (!me.role) {
    return (
      <div className="min-h-screen bg-stone-100 flex items-center justify-center px-4">
        <div className="max-w-sm text-center space-y-3">
          <div className="text-sm font-semibold text-stone-800">Your account isn't set up yet.</div>
          <div className="text-xs text-stone-500">You're signed in, but no role is assigned to this account. Ask your manager to add you from the Team tab.</div>
          <button onClick={logout} className="text-xs text-stone-400 underline">Sign out</button>
        </div>
      </div>
    );
  }

  const dueCount = leads.filter((l) => l.nextTouch && l.nextTouch <= todayStr() && !["closed", "dead"].includes(l.stage)
    && (me.role === "manager" || l.ownerId === me.uid)).length;

  return (
    <AppShell me={me} tab={tab} setTab={setTab} dueCount={dueCount}>
      {tab === "home" && <Scorecard me={me} leads={leads} />}
      {tab === "due" && <DueToday me={me} leads={leads} teamMembers={teamMembers} onOpenCallPrep={setCallPrepLead} />}
      {tab === "pipeline" && <Pipeline me={me} leads={leads} teamMembers={teamMembers} onOpenCallPrep={setCallPrepLead} />}
      {tab === "add" && <AddLead me={me} leads={leads} onAdded={() => setTab("pipeline")} />}
      {tab === "dashboard" && me.role === "manager" && <Dashboard leads={leads} teamMembers={teamMembers} />}
      {tab === "team" && me.role === "manager" && <Team teamMembers={teamMembers} />}
      {callPrepLead && <CallPrep lead={callPrepLead} me={me} onClose={() => setCallPrepLead(null)} />}
    </AppShell>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
