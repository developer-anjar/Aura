export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function databaseError(): AppError {
  return new AppError(
    500,
    'DATABASE_ERROR',
    'Workspace database request failed. Check Supabase connectivity and ensure the project migrations have been applied.',
  );
}
