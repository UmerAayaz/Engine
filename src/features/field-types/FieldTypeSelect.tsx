import { useEffect, useState } from 'react';
import { Select } from 'antd';
import { getFieldTypes } from './fieldTypeApi';
import type { FieldType } from './types';
export function FieldTypeSelect({ value, onChange }: {
    value?: number;
    onChange?: (value: number) => void;
}) {
    const [search, setSearch] = useState('');
    const [rows, setRows] = useState<FieldType[]>([]);
    const [selected, setSelected] = useState<FieldType>();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    useEffect(function loadOptions() {
        const controller = new AbortController();
        setLoading(true);
        setError(false);
        const timer = setTimeout(async function load() {
            try {
                const result = await getFieldTypes(1, 50, search, false, controller.signal);
                if (!controller.signal.aborted)
                    setRows(result);
            }
            catch {
                if (!controller.signal.aborted) {
                    setRows([]);
                    setError(true);
                }
            }
            finally {
                if (!controller.signal.aborted)
                    setLoading(false);
            }
        }, 250);
        return function cleanup() { 
            clearTimeout(timer); 
            controller.abort(); };
    }, [search]);
    const options = selected && selected.id === value && !rows.some(r => r.id === value) ? [selected, ...rows] : rows;
    function selectType(id: number) {
        setSelected(rows.find(r => r.id === id));
        onChange?.(id);
    }
    return <Select showSearch filterOption={false} value={value || undefined} onChange={selectType} onSearch={setSearch} loading={loading} status={error ? 'error' : undefined} placeholder="Search field types" options={options.map(r => ({ value: r.id, label: `${r.name} · ${r.key}` }))} notFoundContent={error ? 'Unable to load field types' : loading ? 'Loading...' : 'No field types; search again'} />;
}
