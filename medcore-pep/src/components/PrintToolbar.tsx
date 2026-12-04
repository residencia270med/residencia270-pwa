"use client";
import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";

/** Volta para onde o usuário estava: na mesma janela, retorna à página anterior; em aba aberta só para a impressão, fecha a aba. */
export function voltarDaImpressao() {
  if (window.history.length > 1) return window.history.back();
  window.close();
  setTimeout(() => { if (!window.closed) window.location.href = "/ambientes"; }, 300);
}

export function PrintToolbar({ auto }: { auto?: boolean }) {
  useEffect(() => {
    if (auto) setTimeout(() => window.print(), 400);
  }, [auto]);
  return (
    <div className="no-print sticky top-0 z-10 flex justify-center gap-2 bg-mc-navy p-2">
      <button className="btn-sec" onClick={voltarDaImpressao}><ArrowLeft className="h-4 w-4" /> Voltar</button>
      <button className="btn-primary" onClick={() => window.print()}>Imprimir / salvar PDF</button>
    </div>
  );
}
