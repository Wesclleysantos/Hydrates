import axios from 'axios';

type ValidationIssue = { msg?: string };

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError(error)) return fallback;
  const detail: unknown = error.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    const messages = (detail as ValidationIssue[])
      .map((issue) => issue.msg)
      .filter((message): message is string => Boolean(message));
    if (messages.length) return messages.join(' ');
  }
  return error.response?.status
    ? `Não foi possível concluir a solicitação (erro ${error.response.status}).`
    : 'Não foi possível conectar à API. Verifique sua conexão e tente novamente.';
}
