export type ActionResponse<T = null> = {
  success: boolean;
  message: string;
  data?: T;
  errors?: Record<string, string[]>;
};

export type ApiErrorResponse = {
  success: false;
  message: string;
  code?: string;
  errors?: Record<string, string[]>;
};
