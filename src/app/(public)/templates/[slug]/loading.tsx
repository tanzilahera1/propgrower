export default function TemplateDetailLoading() {
  return (
    <div className="bg-slate-50 min-h-screen pt-20 pb-12 animate-pulse">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="h-5 w-36 rounded bg-gray-200 mb-5" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7">
            <div className="rounded-2xl overflow-hidden border border-gray-200 bg-white">
              <div className="h-11 border-b border-gray-100 bg-gray-50" />
              <div className="h-[520px] bg-gray-100" />
            </div>
          </div>
          <div className="lg:col-span-5 space-y-4">
            <div className="h-5 w-20 rounded bg-gray-200" />
            <div className="h-8 w-4/5 rounded-lg bg-gray-200" />
            <div className="h-24 rounded-2xl bg-white border border-gray-200" />
            <div className="h-16 rounded-2xl bg-white border border-gray-200" />
          </div>
        </div>
      </div>
    </div>
  );
}
