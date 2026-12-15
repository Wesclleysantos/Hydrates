type PlaceholderCardProps = { title: string; children: string }

export default function PlaceholderCard({ title, children }: PlaceholderCardProps) {
  return <section className="placeholder-card"><span className="card-dot" /><div><h2>{title}</h2><p>{children}</p></div></section>
}
