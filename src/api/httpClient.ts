import axios from 'axios';
export interface Row {
    id: number;
    [key: string]: unknown;
}
export type Values = Record<string, unknown>;
export type HttpMethod = 'GET' | 'POST' | 'PUT';
export interface ApiResponse<T> {
    isSuccess: boolean;
    message: string;
    data: T;
}
const client = axios.create({ baseURL: '/api', timeout: 20000 });
export async function request<T>(method: HttpMethod, path: string, values: Values = {}, query = false, signal?: AbortSignal): Promise<T> {
    if (!path || path.startsWith('/') || path.includes('://') || path.split('/').includes('..')) {
        throw new Error('API route not configured. Confirm the endpoint in Swagger.');
    }
    const response = await client.request<ApiResponse<T>>({
        method,
        url: path,
        params: method === 'GET' || query ? values : undefined,
        data: method !== 'GET' && !query ? values : undefined,
        signal
    });
    if (!response.data || typeof response.data.isSuccess !== 'boolean') {
        throw new Error('Unexpected API response format.');
    }
    if (!response.data.isSuccess) {
        throw new Error(response.data.message || 'Request failed.');
    }
    return response.data.data;
}
export function errorText(error: unknown): string {
    if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message;
        return typeof message === 'string' ? message : error.message;
    }
    return error instanceof Error ? error.message : 'Unexpected error.';
}
