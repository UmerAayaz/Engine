import { Button, Input, Spin, Alert } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { useState } from 'react';
import type { Row } from '../api/httpClient';
import { Panel } from './UI';
export function RecordList({ title, rows, selected, onSelect, onNew, subtitle, loading, error }: {
    title: string;
    rows: Row[];
    selected?: number;
    onSelect: (id: number) => void;
    onNew: () => void;
    subtitle: (row: Row) => string;
    loading: boolean;
    error: string;
}) {
    const [search, setSearch] = useState('');
    const visible = rows.filter(row => `${row.name} ${row.code ?? ''}`.toLowerCase().includes(search.toLowerCase()));
    return <Panel>
        <div className="side-list-head">
            <span className="small-title" style={{ margin: 0 }}>
                {title}
            </span>
            <Button type="link" size="small" onClick={onNew}>+ New</Button>
        </div>

        <Input prefix={<SearchOutlined />} placeholder="Filter" allowClear value={search} onChange={e => setSearch(e.target.value)} style={{ marginBottom: 10 }} />

        {error && <Alert type="error" message={error} />}

        <Spin spinning={loading}>
            <div className="side-list">
                {visible.map(row => <button type="button" key={row.id} className={`side-list-item record-list-button ${selected === row.id ? 'selected' : ''}`} onClick={() => onSelect(row.id)}>
                    <strong>
                        {String(row.name)}
                    </strong>
                    <small>
                        {subtitle(row)}
                    </small>
                </button>)}
            </div>
            {!visible.length && !loading && <p className="helper-text">No records found.</p>}
        </Spin>

    </Panel>;
}
