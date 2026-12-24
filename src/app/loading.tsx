export default function Loading() {
  return (
    <div className="pt-2" aria-busy="true" aria-label="Загрузка">
      <div className="skeleton h-[min(60svh,560px)] w-full !rounded-big" />
      <div className="mt-12 flex gap-5 overflow-hidden">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="w-[180px] shrink-0">
            <div className="skeleton aspect-[2/3] w-full" />
            <div className="skeleton mt-3 h-4 w-3/4 !rounded-md" />
            <div className="skeleton mt-2 h-3 w-1/2 !rounded-md" />
          </div>
        ))}
      </div>
    </div>
  );
}
