export class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: { field: string; message: string }[],
  ) {
    super(message);
  }
}

export const sendSuccess = (
  res: any,
  statusCode: number,
  data: any,
  message = "Success",
  meta?: Record<string, any>,
) => {
  return res.status(statusCode).json({
    success: true,
    data,
    ...(meta ? { meta } : {}),
    error: {},
    message,
  });
};
