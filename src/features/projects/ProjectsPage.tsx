import { endpoints } from '../../api/endpoints';
import { useState } from 'react';
import { Alert, App, Button, Space, Table, Input, Select, Empty } from 'antd';
import { PlusOutlined, AppstoreOutlined, ClockCircleOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageHeader, Panel, SummaryCard, StatusTag, FormModal } from '../../components/UI';
import { useRows } from '../../api/useRows';
import { request } from '../../api/httpClient';
import type { Row } from '../../api/httpClient';
export default function ProjectsPage({ userId }: {
    userId: number;
}) {
    const { rows, loading, error, reload } = useRows(endpoints.projects.list); 
    const lookupLists = useRows(endpoints.lookups.list); 
    const statusList = lookupLists.rows.find(r => String(r.code).toUpperCase() === 'PS'); 
    const statuses = useRows(endpoints.lookups.items, { id: statusList?.id }, 'GET', Boolean(statusList)); 
    const [params, setParams] = useSearchParams(); 
    const [status, setStatus] = useState('all'); 
    const [editing, setEditing] = useState<Row | null>(null); 
    const navigate = useNavigate(); 
    const { message } = App.useApp(); 
    const search = params.get('search') || ''; 
    const filtered = rows.filter(r => [r.name, r.code, r.referencePrefix].some(v => String(v).toLowerCase().includes(search.toLowerCase())) && (status === 'all' || String(r.statusName) === status)); 
    return <>
        <PageHeader title="Projects" description="Manage your organization projects, configuration and lifecycle." actions={<Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/platform/projects/new')}>Onboard a project</Button>} />
        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))' }}>
            <SummaryCard label="Total projects" value={rows.length} icon={<AppstoreOutlined />} />
            <SummaryCard label="Drafts" value={rows.filter(r => r.statusName === 'Drafts').length} icon={<ClockCircleOutlined />} />
            <SummaryCard label="Published" value={rows.filter(r => r.statusName === 'Published').length} icon={<CheckCircleOutlined />} />
        </div>
        <Panel>
            {error && <Alert type="error" message={error} />}
            <div className="toolbar">
                <Input placeholder="Search projects..." value={search} onChange={e => setParams(e.target.value ? { search: e.target.value } : {}, { replace: true })} allowClear style={{ maxWidth: 300 }} />
                <Space>
                    <Select value={status} onChange={setStatus} options={[{ label: 'All statuses', value: 'all' }, ...Array.from(new Set(rows.map(r => String(r.statusName)))).map(s => ({ label: s, value: s }))]} style={{ width: 160 }} />
                    <Button onClick={() => void reload()}>Refresh</Button>
                </Space>
            </div>
            <Table<Row> rowKey="id" locale={{
                emptyText: !loading && !error && !rows.length ? <Empty description="No projects yet">
                    <Button type="primary" onClick={() => navigate('/platform/projects/new')}>Onboard first project</Button>
                </Empty> : 'No matching projects'
            }} loading={loading} dataSource={filtered} scroll={{ x: 750 }} columns={[{
                title: 'Project', render: (_, r) => <Space>
                    <span className="avatar-mark" style={{ background: String(r.markColor || '#111827') }}>
                        {String(r.markLetter || 'P')}
                    </span>
                    <div>
                        <span className="table-title">
                            {String(r.name)}
                        </span>
                        <span className="table-subtitle">
                            {String(r.code)}
                        </span>
                    </div>
                </Space>
            }, { title: 'Status', render: (_, r) => <StatusTag value={String(r.statusName)} /> }, { title: 'Owner', dataIndex: 'owner' }, { title: 'Reference', dataIndex: 'referencePrefix' }, { title: 'Last change', dataIndex: 'lastChangeAt' }, { title: 'Actions', render: (_, r) => <Button type="link" onClick={() => setEditing(r)}>Change status</Button> }]} />
        </Panel>
        {editing && <FormModal title="Change project status" initial={{ statusId: editing.statusId }} fields={[{ name: 'statusId', label: 'Status', kind: 'select', required: true, options: statuses.rows.map(r => ({ label: String(r.name), value: r.id })) }]} onClose={() => setEditing(null)} onSave={async (v) => { 
            await request('PUT', endpoints.projects.status, { projectId: editing.id, statusId: v.statusId, userId }); 
            message.success('Status updated'); 
            await reload(); }} />}
    </>;
}
