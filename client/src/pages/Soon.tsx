export default function Soon({ title, step }: { title: string; step: string }) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      <p>Este módulo será construído na {step}. O painel e a lista de empresas já funcionam.</p>
    </div>
  );
}
