export default function EmptyState({
  title,
  description
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="bg-white rounded-panel border border-droply-border p-8 text-center">
      <p className="text-droply-espresso font-semibold">{title}</p>
      <p className="text-droply-muted text-sm mt-1">{description}</p>
    </div>
  );
}
