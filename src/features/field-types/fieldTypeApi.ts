import { endpoints } from '../../api/endpoints';
import { request } from '../../api/httpClient';
import type { FieldType, FieldTypeDraft } from './types';
export async function getFieldTypes(pageNumber: number, pageSize: number, searchText = '', showDeactivated = false, signal?: AbortSignal) {
    const data = await request<FieldType[]>('GET', endpoints.fieldTypes.list, {
        SearchText: searchText || undefined,
        ShowDeactivated: showDeactivated,
        PageNumber: pageNumber,
        PageSize: pageSize
    }, false, signal);
    if (!Array.isArray(data))
        throw new Error('Expected a field types array.');
    return data;
}
export async function saveFieldType(values: FieldTypeDraft, userId: number) {
    return request<{
        id: number;
    }>('POST', endpoints.fieldTypes.save, { ...values, userId });
}
export async function toggleFieldType(id: number, isActive: boolean, userId: number) {
    return request<{
        id: number;
    }>('PUT', endpoints.fieldTypes.toggle, { id, isActive, userId });
}
// For future case screens: call only after a backend-authorized reveal, never for a preview.
export async function saveUnmaskLog(caseId: number, fieldTypeId: number, userId: number) {
    if (![caseId, fieldTypeId, userId].every(function validId(id) { 
        return Number.isSafeInteger(id) && id > 0; })) {
        throw new Error('A real case, field type and user are required.');
    }
    return request<{
        id: number;
    }>('POST', endpoints.fieldTypes.saveUnmaskLog, { caseId, fieldTypeId, userId });
}
