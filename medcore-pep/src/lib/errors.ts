export class AppError extends Error {
  constructor(public status: number, message: string, public code?: string) {
    super(message);
  }
}
export const badRequest = (m: string) => new AppError(400, m, "VALIDACAO");
export const unauthorized = (m = "Sessão expirada. Entre novamente.") => new AppError(401, m, "NAO_AUTENTICADO");
export const forbidden = (m = "Você não tem permissão para esta ação.") => new AppError(403, m, "SEM_PERMISSAO");
export const notFound = (m = "Registro não encontrado.") => new AppError(404, m, "NAO_ENCONTRADO");
export const conflict = (m: string) => new AppError(409, m, "CONFLITO");
