/**
 * Abre a página de impressão. No app instalado (tablet/Mac) ou em tela de toque, abre na mesma
 * janela e o botão "Voltar" retorna ao ponto de origem; em navegador de computador, abre em nova aba.
 */
export function abrirImpressao(url: string) {
  const nav = window.navigator as Navigator & { standalone?: boolean };
  const mesmaJanela = window.matchMedia("(display-mode: standalone)").matches || !!nav.standalone || nav.maxTouchPoints > 1;
  if (mesmaJanela) window.location.assign(url);
  else window.open(url, "_blank", "noopener");
}
