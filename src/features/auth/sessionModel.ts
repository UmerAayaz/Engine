export interface Permission {
    permissionId: number;
    permissionName: string;
    terminologyKey: string;
    terminologySingular: string;
    terminologyPlural: string;
    permissionDescription?: string;
    isVisible: boolean;
    roleId: number;
    roleName: string;
}
export interface SessionUser {
    id: number;
    name: string;
    roleId: number | null;
    role: string | null;
}
export interface Session {
    username: string;
    projectId: number | null;
    projectName: string | null;
    user: SessionUser;
    roles: string[];
    globalRoles: string[];
    globalPermissions: Permission[];
    isPlatformAdmin: boolean;
    permissions: Permission[];
}
export function buildSession(result: unknown, username: string, projectId: number | null, projectName: string | null): Session {
    if (!result || typeof result !== 'object')
        throw new Error('Invalid login response.');
    const { users, permissions } = result as {
        users?: unknown;
        permissions?: unknown;
    };
    if (!Array.isArray(users) || !Array.isArray(permissions))
        throw new Error('Expected users and permissions arrays.');
    if (!users.length)
        throw new Error('Username not found for this project.');
    if (!users.every(u => u && Number.isSafeInteger(u.id) && u.id > 0 && typeof u.name === 'string' && (u.roleId === null || Number.isSafeInteger(u.roleId)) && (u.role === null || typeof u.role === 'string')))
        throw new Error('Invalid user data returned by login API.');
    const records = users as SessionUser[];
    const user = records[0];
    if (records.some(u => u.id !== user.id))
        throw new Error('Login returned multiple identities.');
    const roles = [...new Set(records.filter(u => u.roleId !== null && u.role?.trim()).map(u => u.role!))];
    if (!roles.length)
        throw new Error('No role assigned for this project.');
    if (!permissions.every(p => p && typeof p.permissionId === 'number' && typeof p.isVisible === 'boolean'))
        throw new Error('Invalid permissions returned by login API.');
    const isPlatformAdmin = records.some(u => u.roleId !== null && u.role?.trim().toLowerCase() === 'platform admin');
    if (projectId === null && !isPlatformAdmin)
        throw new Error('No platform administrator role returned. Select an assigned project.');
    return {
        username, projectId, projectName, user, roles,
        permissions: permissions as Permission[], isPlatformAdmin,
        globalRoles: isPlatformAdmin ? roles.filter(role => role.trim().toLowerCase() === 'platform admin' || projectId === null) : [], globalPermissions: isPlatformAdmin && projectId === null ? permissions as Permission[] : []
    };
}
