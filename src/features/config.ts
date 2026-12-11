import { endpoints } from '../api/endpoints';
import type { Field } from '../components/UI';
import type { Values } from '../api/httpClient';
export function text(name: string, label: string, required = true): Field { 
    return { name, label, required }; }
export function num(name: string, label: string, required = true): Field { 
    return { name, label, kind: 'number', required }; }
export function json(name: string, label: string): Field { 
    return { name, label, kind: 'json', required: true }; }
export function bool(name: string, label: string): Field { 
    return { name, label, kind: 'boolean' }; }
export interface ModuleConfig {
    title: string;
    description: string;
    get: string;
    save?: string;
    remove?: string;
    fields?: Field[];
    columns: [
        string,
        string
    ][];
    defaults?: Values;
    params?: Values;
    method?: 'GET' | 'POST';
}
export const users: ModuleConfig = { title: 'Platform users', description: 'View registered platform users and their roles.', get: endpoints.roles.users, columns: [['name', 'Name'], ['roleId', 'Role ID'], ['role', 'Role']] };
export const roles: ModuleConfig = { title: 'Roles and rights', description: 'Maintain reusable role definitions.', get: endpoints.roles.list, save: endpoints.roles.save, fields: [text('code', 'Role code'), text('name', 'Role name')], columns: [['name', 'Role'], ['code', 'Code']], params: {} };
export const lookups: ModuleConfig = { title: 'Lookup manager', description: 'Maintain parent-child lists and lookup items.', get: endpoints.lookups.list, save: endpoints.lookups.save, fields: [num('projectId', 'Project ID'), text('code', 'Code'), text('name', 'List name'), num('parentListId', 'Parent list ID (0 = none)', false)], defaults: { parentListId: 0 }, columns: [['name', 'List name'], ['code', 'Code'], ['parentListName', 'Parent list'], ['itemsCount', 'Items']] };
export const sources: ModuleConfig = { title: 'Data connections', description: 'Manage external API data sources and operation configurations.', get: endpoints.sources.list, save: endpoints.sources.save, remove: endpoints.sources.remove, fields: [text('code', 'Code'), text('name', 'Connection name'), num('sourceType', 'Source type ID'), text('baseUrl', 'Base URL'), num('authType', 'Authentication type ID'), text('credentialRef', 'Credential reference', false)], defaults: { authType: 0, credentialRef: '' }, columns: [['name', 'Connection'], ['baseUrl', 'Base URL'], ['authTypeName', 'Authentication'], ['healthStatusName', 'Health'], ['operationCount', 'Operations']] };
export const calendars: ModuleConfig = { title: 'Business calendars', description: 'Configure business hours and holiday schedules.', get: endpoints.calendars.list, save: endpoints.calendars.save, remove: endpoints.calendars.remove, fields: [text('name', 'Calendar name'), text('timeZone', 'Time zone'), num('daysId', 'Working days ID'), text('workStart', 'Start time'), text('workEnd', 'End time'), bool('isDefault', 'Default calendar')], defaults: { timeZone: 'Asia/Karachi', workStart: '09:00', workEnd: '18:00', isDefault: false }, columns: [['name', 'Calendar'], ['timeZone', 'Time zone'], ['workStart', 'Start'], ['workEnd', 'End'], ['isDefault', 'Default']] };
export const holidays: ModuleConfig = { title: 'Holidays', description: 'Manage calendar holidays.', get: endpoints.calendars.holidays, save: endpoints.calendars.saveHoliday, remove: endpoints.calendars.removeHoliday, fields: [num('calendarId', 'Calendar ID'), text('holidayDate', 'Holiday date (ISO format)'), text('name', 'Holiday name')], columns: [['calendarId', 'Calendar ID'], ['holidayDate', 'Date'], ['name', 'Holiday']] };
export const projectFields: Field[] = [text('name', 'Project name'), text('code', 'Project code'), { name: 'description', label: 'Description', kind: 'textarea' }, text('referencePrefix', 'Reference prefix'), text('defaultLanguage', 'Default language'), text('owner', 'Owner'), text('markLetter', 'Project mark'), text('markColor', 'Mark color'), num('templateId', 'Template ID'), num('dataSourceId', 'Data source ID'), num('businessCalendarId', 'Business calendar ID'), json('adminUserIds', 'Admin users (array of {id})'), json('terminologyItems', 'Terminology items (JSON array)')];
export const operationFields: Field[] = [num('id', 'Operation ID (0 = new)'), text('code', 'Operation code'), text('name', 'Operation name'), num('httpMethod', 'HTTP method ID'), text('pathTemplate', 'Path template'), num('timeoutMs', 'Timeout (ms)'), num('cacheSeconds', 'Cache seconds'), json('inputs', 'Input definitions (JSON array)'), json('outputs', 'Output definitions (JSON array)')];
