function StageBadge({ stage }) {
  const s = STAGES.find((x) => x.id === stage);
  return <span className={"px-2 py-0.5 rounded-full text-[11px] font-semibold " + STAGE_COLORS[stage]}>{s ? s.label : stage}</span>;
}
