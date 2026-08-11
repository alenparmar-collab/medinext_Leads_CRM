function Pipeline({ me, leads, teamMembers, onOpenCallPrep }) {
  const pipelineSorted = [...leads].sort((a, b) => {
    const rank = (l) => (["closed", "dead"].includes(l.stage) ? 1 : 0);
    if (rank(a) !== rank(b)) return rank(a) - rank(b);
    return (a.nextTouch || "9999") < (b.nextTouch || "9999") ? -1 : 1;
  });

  if (pipelineSorted.length === 0) {
    return <EmptyState title="Empty pipeline." hint="Add your first lead from the Add lead tab." />;
  }

  return (
    <div className="space-y-2">
      {pipelineSorted.map((l) => (
        <LeadCard key={l.id} lead={l} me={me} teamMembers={teamMembers} onOpenCallPrep={onOpenCallPrep} />
      ))}
    </div>
  );
}
