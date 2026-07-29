export default function Card({
  children,
  className = ""
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`bg-droply-card rounded-panel border border-droply-border shadow-soft p-5 ${className}`}>
      {children}
    </div>
  );
}
