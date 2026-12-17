/** Encabezado común de los formularios de acceso. */
export function AuthHeading({ as: Tag = "h2", title, hint }: { as?: "h1" | "h2"; title: string; hint: string }) {
  return (
    <div className="pb-4">
      <Tag className="text-3xl font-semibold tracking-tight">{title}</Tag>
      <p className="mt-2 text-sm text-muted">{hint}</p>
    </div>
  );
}
