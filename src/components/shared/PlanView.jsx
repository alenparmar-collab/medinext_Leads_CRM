function PlanView({ plan }) {
  const [open, setOpen] = useState(false);
  if (!plan) return null;
  return (
    <div className="border border-violet-200 bg-violet-50 rounded-lg">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-violet-900">
        <span>Close plan</span><span>{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div className="px-3 pb-3 space-y-2 text-xs text-stone-700">
          {plan.closeAngle && <div><span className="font-semibold">Angle:</span> {plan.closeAngle}</div>}
          {plan.openerOnAccept && (
            <div className="flex items-start gap-2">
              <div className="flex-1"><span className="font-semibold">Opener on accept:</span> {plan.openerOnAccept}</div>
              <CopyBtn text={plan.openerOnAccept} />
            </div>
          )}
          {(plan.diagnosticQuestions || []).length > 0 && (
            <div>
              <span className="font-semibold">Diagnostic questions:</span>
              <ul className="mt-1 space-y-1">
                {plan.diagnosticQuestions.map((q, i) => (
                  <li key={i} className="flex items-start gap-2"><span className="flex-1">{q}</span><CopyBtn text={q} /></li>
                ))}
              </ul>
            </div>
          )}
          {(plan.likelyObjections || []).length > 0 && (
            <div>
              <span className="font-semibold">Likely objections:</span>
              {plan.likelyObjections.map((o, i) => (
                <div key={i} className="mt-1">
                  <span className="italic">"{typeof o === "string" ? o : o.objection}"</span>
                  {o.answer && <span> → {o.answer}</span>}
                </div>
              ))}
            </div>
          )}
          {plan.preCallMessage && (
            <div className="flex items-start gap-2">
              <div className="flex-1"><span className="font-semibold">Pre-call education message:</span> {plan.preCallMessage}</div>
              <CopyBtn text={plan.preCallMessage} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
