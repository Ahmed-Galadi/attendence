import axios from 'axios';
import { ApiError } from '../types';

export const getApiErrorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError<ApiError>(error)) {
    if (!error.response) {
      return 'Cannot reach the server. Make sure the development stack is running and try again.';
    }

    const { message, errors } = error.response.data ?? {};
    if (errors?.length) {
      const details = errors.map((item) => item.message).join(', ');
      return message ? `${message}: ${details}` : details;
    }

    if (message) return message;

    if (error.response.status === 403) {
      return 'You do not have permission to perform this action.';
    }
  }

  return fallback;
};
