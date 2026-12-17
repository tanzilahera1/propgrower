export default function TemplatesLoading() {
  return (
    <div className="bg-slate-50 min-h-screen pt-14 animate-pulse">
      <div className="w-full h-[460px] bg-gray-200" />
      <div className="max-w-[1200px] mx-auto px-5 py-10 space-y-6">
        <div className="h-10 w-64 mx-auto rounded-lg bg-gray-200" />
        <div className="h-24 rounded-2xl bg-gray-200" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-96 rounded-[20px] bg-white border border-gray-200"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
