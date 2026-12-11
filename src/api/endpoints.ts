// Workflow Engine apis.docx (9 December 2026).
export const endpoints = {
    calendars: {
        list: 'BusinessCalendar/calendars-get',
        detail: 'BusinessCalendar/calendar-get-by-id',
        save: 'BusinessCalendar/calendar-save',
        remove: 'BusinessCalendar/calendar-delete',
        holidays: 'BusinessCalendar/holidays-get',
        saveHoliday: 'BusinessCalendar/holiday-save',
        removeHoliday: 'BusinessCalendar/holiday-delete'
    },
    sources: {
        list: 'Datasource/datasources-get',
        detail: 'Datasource/datasource-get-by-ids',
        save: 'Datasource/datasource-save',
        remove: 'Datasource/datasource-delete',
        saveOperation: 'Datasource/datasource-operation-save',
        saveLog: 'Datasource/datasource-call-log-save',
        logs: 'Datasource/datasource-call-log-get'
    },
    lookups: {
        list: 'Lookup/lookup-lists-get',
        save: 'Lookup/lookup-list-save',
        items: 'Lookup/lookup-list-item-get',
        saveItems: 'Lookup/lookup-list-items-save'
    },
    projects: {
        list: 'Project/projects-get',
        // POST path is missing in the updated document. Configure verified route.
        onboard: (import.meta.env.VITE_PROJECT_ONBOARD_PATH || '').replace(/^\/?api\//, ''),
        status: 'Project/project-status-update'
    },
    roles: {
        list: 'RolePermission/roles-get',
        save: 'RolePermission/role-save',
        setPermissions: 'RolePermission/permissions-set',
        users: 'RolePermission/users-get',
        login: 'RolePermission/user-login'
    },
    fieldTypes: {
        list: 'FieldType/field-types-get',
        save: 'FieldType/field-type-save',
        toggle: 'FieldType/field-type-toggle-status',
        saveUnmaskLog: 'FieldType/field-unmask-log-save',
        unmaskLogs: 'FieldType/field-unmask-log-get'
    }
} as const;
