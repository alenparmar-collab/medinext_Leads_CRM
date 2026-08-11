// Counting rules (item 7), documented here since they're easy to want to retune:
// - conversations started = leads THIS person added in the period
// - follow-ups sent = "message" log entries this person sent, excluding the
//   opening connection request (flagged isOpener on that first entry)
// - calls booked = "stage_change" log entries this person made into call_booked
function scoreFor(leads, uid, sinceDate) {
  let started = 0, followUps = 0, callsBooked = 0;
  for (const l of leads) {
    if (l.createdBy === uid && l.addedDate >= sinceDate) started++;
    for (const entry of l.log || []) {
      if (entry.actorId !== uid || entry.date < sinceDate) continue;
      if (entry.type === "message" && entry.who === "me" && !entry.isOpener) followUps++;
      if (entry.type === "stage_change" && entry.toStage === "call_booked") callsBooked++;
    }
  }
  return { started, followUps, callsBooked };
}

function StatRow({ label, today, week }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-stone-100 last:border-0">
      <div className="text-sm text-stone-700">{label}</div>
      <div className="flex gap-6 text-right">
        <div><div className="text-lg font-bold text-stone-900">{today}</div><div className="text-[10px] text-stone-400 uppercase">Today</div></div>
        <div><div className="text-lg font-bold text-stone-900">{week}</div><div className="text-[10px] text-stone-400 uppercase">7 days</div></div>
      </div>
    </div>
  );
}

function Scorecard({ me, leads }) {
  const today = scoreFor(leads, me.uid, todayStr());
  const week = scoreFor(leads, me.uid, daysAgoStr(6));
  const active = leads.filter((l) => !["closed", "dead"].includes(l.stage));
  const due = leads.filter((l) => l.nextTouch && l.nextTouch <= todayStr() && !["closed", "dead"].includes(l.stage));

  return (
    <div className="space-y-4">
      <div className="bg-white border border-stone-200 rounded-xl p-4">
        <div className="text-xs font-semibold text-stone-700 uppercase tracking-wide mb-1">Your scorecard</div>
        <StatRow label="Conversations started" today={today.started} week={week.started} />
        <StatRow label="Follow-ups sent" today={today.followUps} week={week.followUps} />
        <StatRow label="Calls booked" today={today.callsBooked} week={week.callsBooked} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white border border-stone-200 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-stone-900">{active.length}</div>
          <div className="text-xs text-stone-500">Active leads</div>
        </div>
        <div className={"border rounded-xl p-4 text-center " + (due.length ? "bg-orange-50 border-orange-300" : "bg-white border-stone-200")}>
          <div className={"text-2xl font-bold " + (due.length ? "text-orange-600" : "text-stone-900")}>{due.length}</div>
          <div className="text-xs text-stone-500">Due today</div>
        </div>
      </div>

      {leads.length === 0 && (
        <EmptyState title="No leads yet." hint="Head to Add lead to research your first profile and build a close plan." />
      )}
    </div>
  );
}
