const API_PREFIX = '/api/v1';


export class ApiError extends Error {
    readonly status: number;
    readonly fields?: Record<string, string>;

    constructor(status: number, message: string, fields?: Record<string, string>) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.fields = fields;
    }
}

type RequestOptions = Omit<RequestInit, 'body'> & {
    body?: unknown;
};

async function toApiError(response: Response): Promise<ApiError> {
    try {
        const data = (await response.json()) as { message?: string; fields?: Record<string, string> };
        return new ApiError(response.status, data.message ?? 'Ocurrió un error inesperado', data.fields);
    } catch {
        return new ApiError(response.status, 'Ocurrió un error inesperado');
    }
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { body, headers, ...init } = options;

    const response = await fetch(`${API_PREFIX}${path}`, {
        ...init,
        credentials: 'include',
        headers: {
            ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
            ...headers,
        }  ,
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
        throw await toApiError(response);
    }

    if (response.status === 204) {
        return undefined as T;
    }

    return (await response.json()) as T;
}

export const api = {
    get: <T>(path: string, options?: RequestOptions) => apiFetch<T>(path, { ...options, method: 'GET' }),
    post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiFetch<T>(path, { ...options, method: 'POST', body }),
    patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiFetch<T>(path, { ...options, method: 'PATCH', body }),
    delete: <T>(path: string, options?: RequestOptions) => apiFetch<T>(path, { ...options, method: 'DELETE' }),
};