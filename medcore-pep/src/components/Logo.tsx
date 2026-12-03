export function Logo({ size = 28, light }: { size?: number; light?: boolean }) {
  return (
    <div className="flex items-center gap-2 select-none">
      <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true">
        <rect width="512" height="512" rx="96" fill={light ? "#ffffff" : "#0f2a44"} />
        <path d="M96 352V160h56l56 96 56-96h56v192h-48V240l-64 104-64-104v112z" fill={light ? "#0f2a44" : "#fff"} />
        <rect x="344" y="232" width="96" height="40" rx="8" fill="#22b8c4" />
        <rect x="372" y="204" width="40" height="96" rx="8" fill="#22b8c4" />
      </svg>
      <span className={`font-semibold tracking-[0.12em] ${light ? "text-white" : "text-mc-navy"}`} style={{ fontSize: size * 0.62 }}>
        MEDCORE<span className="ml-1 font-light text-mc-teal">PEP</span>
      </span>
    </div>
  );
}
