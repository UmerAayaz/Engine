import { endpoints } from '../../api/endpoints';
import { request } from '../../api/httpClient';
import { buildSession } from './sessionModel';
import type { Session } from './sessionModel';
export type { Session, SessionUser, Permission } from './sessionModel';
// This endpoint looks up an identity and rights; it does NOT prove identity.
export async function login(username: string, projectId: number | null, projectName: string | null): Promise<Session> {
    if (!username.trim() || (projectId !== null && (!Number.isSafeInteger(projectId) || projectId <= 0)))
        throw new Error('Invalid username or project.');
    const result = await request<unknown>('GET', endpoints.roles.login, { projectId: projectId ?? undefined, Username: username.trim() });
    return buildSession(result, username.trim(), projectId, projectName);
}
// Keep global authority separate from the selected project's returned rights.
export async function switchWorkspace(current: Session, projectId: number | null, projectName: string | null): Promise<Session> {
    if (!current.isPlatformAdmin)
        throw new Error('Platform workspace access is not available.');
    if (projectId === null) {
        const next = await login(current.username, null, null);
        if (next.user.id !== current.user.id)
            throw new Error('Different user returned.');
        return next;
    }
    const next = await login(current.username, projectId, projectName);
    if (next.user.id !== current.user.id)
        throw new Error('Project response returned a different user.');
    return { ...current, projectId, projectName, roles: [...new Set([...current.globalRoles, ...next.roles])], permissions: next.permissions };
}
