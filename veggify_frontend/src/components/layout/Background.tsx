/** Fixed, soft "morning field" backdrop: drifting gradient blobs + a faint dot grid. */
export function Background() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute -top-40 -left-32 h-[520px] w-[520px] animate-float rounded-full bg-lime-300/35 blur-[120px]" />
      <div className="absolute top-1/3 -right-40 h-[560px] w-[560px] animate-float rounded-full bg-forest-300/30 blur-[130px] [animation-delay:-3s]" />
      <div className="absolute -bottom-48 left-1/4 h-[480px] w-[480px] animate-float rounded-full bg-amber-200/40 blur-[120px] [animation-delay:-5s]" />
      <div className="absolute inset-0 bg-[radial-gradient(rgba(15,61,46,.09)_1px,transparent_1px)] [mask-image:linear-gradient(to_bottom,black,transparent_70%)] bg-[size:26px_26px]" />
    </div>
  );
}
