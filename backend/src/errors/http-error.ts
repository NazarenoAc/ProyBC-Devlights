// An error whose message is safe to show to the user, with the HTTP status to answer.
// Usage from any service or controller: throw new HttpError(404, 'Mesa no encontrada');
export class HttpError extends Error {
  readonly status: number;
  readonly fields: Record<string, string> | undefined;

  constructor(status: number, message: string, fields?: Record<string, string>) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.fields = fields;
  }
}
