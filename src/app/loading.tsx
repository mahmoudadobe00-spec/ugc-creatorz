// Shown instantly while a page loads: a moving lime bar at the top.
export default function Loading() {
  return (
    <div role="status" aria-label="جاري التحميل" className="fixed inset-x-0 top-0 z-[60] h-1 overflow-hidden bg-line">
      <div className="h-full w-1/3 bg-brand motion-safe:animate-[loading-bar_1s_ease-in-out_infinite]" />
    </div>
  );
}
