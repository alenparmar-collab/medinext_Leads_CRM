function EmptyState({ title, hint }) {
  return (
    <div className="bg-white border border-stone-200 rounded-xl p-8 text-center">
      <div className="text-sm font-medium text-stone-700">{title}</div>
      {hint && <div className="text-xs text-stone-500 mt-1">{hint}</div>}
    </div>
  );
}
