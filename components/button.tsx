export default function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline";
}) {
  const base = "px-5 py-2.5 rounded-xl font-semibold text-sm transition disabled:opacity-50";
  const variants = {
    primary: "bg-droply-pink text-white hover:bg-droply-pinkHover",
    secondary: "bg-droply-brown text-white hover:opacity-90",
    outline: "border border-droply-border bg-white text-droply-espresso hover:bg-droply-lightPink/40"
  };
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}
