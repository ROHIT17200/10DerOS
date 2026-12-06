export default function WorkspaceLoading() {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="h-16 bg-slate-950 border-b border-white/10" />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8 animate-pulse">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-20 rounded-2xl bg-white border border-slate-200"
            />
          ))}
        </div>
        <div className="h-72 rounded-3xl bg-white border border-slate-200" />
        <div className="grid md:grid-cols-2 gap-4">
          <div className="h-40 rounded-2xl bg-white border border-slate-200" />
          <div className="h-40 rounded-2xl bg-white border border-slate-200" />
        </div>
      </main>
    </div>
  );
}
