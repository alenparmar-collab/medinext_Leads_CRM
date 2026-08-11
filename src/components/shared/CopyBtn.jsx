function CopyBtn({ text, label }) {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={async (e) => {
        e.stopPropagation();
        try { await navigator.clipboard.writeText(text); }
        catch {
          const ta = document.createElement("textarea");
          ta.value = text; document.body.appendChild(ta); ta.select();
          document.execCommand("copy"); document.body.removeChild(ta);
        }
        setDone(true); setTimeout(() => setDone(false), 1500);
      }}
      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-stone-900 text-white text-xs font-medium hover:bg-stone-700"
    >{done ? "Copied ✓" : (label || "Copy")}</button>
  );
}
