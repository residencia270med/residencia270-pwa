"use client";
import { useEffect } from "react";
export function PrintToolbar({ auto }: { auto?: boolean }) {
  useEffect(() => {
    if (auto) setTimeout(() => window.print(), 400);
  }, [auto]);
  return (
    <div className="no-print sticky top-0 z-10 flex justify-center gap-2 bg-mc-navy p-2">
      <button className="btn-primary" onClick={() => window.print()}>Imprimir / salvar PDF</button>
      <button className="btn-sec" onClick={() => window.close()}>Fechar</button>
    </div>
  );
}
