export class AppError extends Error {
  constructor(code, message = code, status = 422) {
    super(message);
    this.code = code;
    this.status = status;
  }
}
export const notFound = what => new AppError('NOT_FOUND', `${what} not found`, 404);
export const conflict = (code, message) => new AppError(code, message, 409);
