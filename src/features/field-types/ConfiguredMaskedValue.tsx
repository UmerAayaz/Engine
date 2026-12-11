import { useRows } from '../../api/useRows';
import { endpoints } from '../../api/endpoints';
import type { Row } from '../../api/httpClient';
import type { FieldType } from './types';
import { MaskedValue } from './MaskedValue';
export function ConfiguredMaskedValue({ value, fieldTypeId }: {
    value: string;
    fieldTypeId?: number;
}) {
    const definitions = useRows<Row & FieldType>(endpoints.fieldTypes.list, { Id: fieldTypeId, ShowDeactivated: false, PageNumber: 1, PageSize: 1 }, 'GET', Boolean(fieldTypeId));
    const definition = definitions.rows.find(row => row.id === fieldTypeId);
    // Pending, missing, or failed configuration must not reveal the value.
    return <MaskedValue value={value} settings={!definitions.loading && !definitions.error ? definition : undefined} />;
}
