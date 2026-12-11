import { useCallback, useEffect, useRef, useState } from 'react';
import { request, errorText } from './httpClient';
import type { Row, Values, HttpMethod } from './httpClient';
interface LoadState<T> {
    scope: string;
    rows: T[];
    loading: boolean;
    error: string;
}
export function useRows<T extends Row = Row>(path: string, params: Values = {}, method: HttpMethod = 'GET', enabled = true) {
    const key = JSON.stringify(params);
    const scope = JSON.stringify([path, key, method, enabled]);
    const [state, setState] = useState<LoadState<T>>({ scope, rows: [], loading: enabled, error: '' });
    const controller = useRef<AbortController | null>(null);
    const reload = useCallback(async function reload() {
        controller.current?.abort();
        const current = new AbortController();
        controller.current = current;
        setState(previous => ({ scope, rows: enabled && previous.scope === scope ? previous.rows : [], loading: enabled, error: '' }));
        if (!enabled)
            return;
        try {
            const data = await request<unknown>(method, path, JSON.parse(key), false, current.signal);
            if (!Array.isArray(data))
                throw new Error('Expected an array in API data.');
            if (!current.signal.aborted)
                setState({ scope, rows: data as T[], loading: false, error: '' });
        }
        catch (error) {
            if (!current.signal.aborted)
                setState({ scope, rows: [], loading: false, error: errorText(error) });
        }
    }, [path, key, method, enabled, scope]);
    useEffect(function loadRows() {
        void reload();
        return function cancelRequest() { 
            controller.current?.abort(); };
    }, [reload]);
    // Never expose rows from a previous route, project, search or filter.
    const active = state.scope === scope ? state : { rows: [], loading: enabled, error: '' };
    return { rows: active.rows, loading: active.loading, error: active.error, reload };
}
