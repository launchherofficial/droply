export default function DroplyLogo({
  size = 24,
  showText = true,
  textClassName = "",
  dark = false
}: {
  size?: number;
  showText?: boolean;
  textClassName?: string;
  dark?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        style={{ width: size, height: size, background: "#F65B83", borderRadius: size * 0.3 }}
        className="flex items-center justify-center shrink-0"
      >
        <svg width={size * 0.58} height={size * 0.58} viewBox="0 0 24 24" fill="none">
          <path d="M6 8h12l-1 12H7L6 8Z" stroke="white" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M9 8V6.5a3 3 0 0 1 6 0V8" stroke="white" strokeWidth="1.8" />
          <path d="M12 12.5c-.7-.9-2.4-.6-2.4.7 0 1 1 1.7 2.4 3 1.4-1.3 2.4-2 2.4-3 0-1.3-1.7-1.6-2.4-.7Z" fill="white" />
        </svg>
      </span>
      {showText && (
        <span className={`font-serif font-bold ${dark ? "text-white" : "text-droply-espresso"} ${textClassName}`}>
          Droply
        </span>
      )}
    </span>
  );
}
