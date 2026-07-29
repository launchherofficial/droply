const VARIANTS = {
  success: "bg-droply-successBg text-droply-success",
  warning: "bg-droply-warningBg text-droply-warning",
  pink: "bg-droply-lightPink text-droply-espresso",
  neutral: "bg-stone-100 text-stone-600"
};

export default function Badge({
  children,
  variant = "neutral"
}: {
  children: React.ReactNode;
  variant?: keyof typeof VARIANTS;
}) {
  return (
    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${VARIANTS[variant]}`}>
      {children}
    </span>
  );
}
