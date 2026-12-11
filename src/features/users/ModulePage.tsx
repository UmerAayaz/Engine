import { endpoints } from '../../api/endpoints';
import { useState } from 'react';
import { Alert, App, Button, Popconfirm, Space } from 'antd';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { DataTable, FormModal, PageHeader, Panel } from '../../components/UI';
import { useRows } from '../../api/useRows';
import { request, errorText } from '../../api/httpClient';
import type { Row, Values } from '../../api/httpClient';
import type { ModuleConfig } from '../config';
import type { ReactNode } from 'react';
export default function ModulePage({ config, userId, extra }: {
    config: ModuleConfig;
    userId: number;
    extra?: (row: Row, reload: () => Promise<void>) => ReactNode;
}) {
    const { rows, loading, error, reload } = useRows(config.get, config.params, config.method);
    const [editing, setEditing] = useState<Values | null>(null);
    const { message } = App.useApp();
    const columns = [...config.columns.map(([key, title]) => ({ title, dataIndex: key, key, render: (v: unknown) => v == null ? '—' : typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v) })), {
        title: 'Actions', key: 'actions', render: (_: unknown, row: Row) => <Space>
            {config.save && <Button type="link" onClick={async () => {
                try {
                    let detail = row;
                    if (config.get === endpoints.sources.list || config.get === endpoints.calendars.list)
                        detail = await request<Row>('GET', config.get === endpoints.sources.list ? endpoints.sources.detail : endpoints.calendars.detail, { id: row.id });
                    setEditing({ ...config.defaults, ...detail });
                }
                catch (e) {
                    message.error(errorText(e));
                }
            }}>Edit</Button>}
            {config.remove && <Popconfirm title="Delete this record?" onConfirm={async () => {
                try {
                    await request('POST', config.remove!, { id: row.id, userId, ...(config.remove?.includes('holiday') ? { calendarId: row.calendarId } : {}) });
                    message.success('Deleted');
                    await reload();
                }
                catch (e) {
                    message.error(errorText(e));
                }
            }}>
                <Button type="link" danger>Delete</Button>
            </Popconfirm>}
            {extra?.(row, reload)}
        </Space>
    }];
    return <>
        <PageHeader title={config.title} description={config.description} actions={<Space>
            <Button icon={<ReloadOutlined />} onClick={() => void reload()}>Refresh</Button>
            {config.save && <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing({ id: 0, ...config.defaults })}>New</Button>}
        </Space>} />
        <Panel>
            {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 12 }} />}
            <DataTable rows={rows} columns={columns} loading={loading} />
        </Panel>
        {editing && config.fields && <FormModal title={editing.id ? 'Edit record' : 'New record'} initial={editing} fields={config.fields} onClose={() => setEditing(null)} onSave={async (values) => {
            const payload: Values = { id: values.id ?? 0, userId };
            for (const f of config.fields!)
                payload[f.name] = values[f.name];
            await request('POST', config.save!, payload);
            message.success('Saved');
            await reload();
        }} />}
    </>;
}
