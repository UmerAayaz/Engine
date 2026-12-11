import { endpoints } from '../../api/endpoints';
import { useState } from 'react';
import { Alert, App, Button, Form, Input, Select, Space, Table, Tag, Tabs, Checkbox, Empty, Popconfirm } from 'antd';
import { PlusOutlined, ReloadOutlined, SafetyOutlined, SearchOutlined } from '@ant-design/icons';
import { PageHeader, Panel, FormModal } from '../../components/UI';
import { useRows } from '../../api/useRows';
import { request, errorText } from '../../api/httpClient';
import type { Row, Values } from '../../api/httpClient';
import { roles } from '../config';
interface Permission {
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
interface PermissionResult {
    users: Row[];
    permissions: Permission[];
}
export default function RolesPage({ userId, initialProjectId }: {
    userId: number;
    initialProjectId?: number;
}) {
    const projects = useRows(endpoints.projects.list);
    const [selectedProject, setSelectedProject] = useState<number | undefined>(initialProjectId);
    const projectId = selectedProject ?? 0;
    const records = useRows(endpoints.roles.list, { projectId: projectId || undefined }, 'GET');
    const [search, setSearch] = useState('');
    const [editing, setEditing] = useState<Values | null>(null);
    const { message } = App.useApp();
    const filtered = records.rows.filter(r => `${r.name ?? ''} ${r.code ?? ''}`.toLowerCase().includes(search.trim().toLowerCase()));
    return <>

        <PageHeader title="Roles and rights" description="Maintain reusable role definitions and review effective project permissions." actions={<Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing({ id: 0, name: '', code: '' })}>New role</Button>} />

        <Panel>

            <div className="toolbar" style={{ flexWrap: 'wrap' }}>

                <Space wrap>
                    <span className="muted">Project context</span>
                    <Select showSearch optionFilterProp="label" placeholder="Select project" style={{ minWidth: 250 }} value={projectId} loading={projects.loading} options={[{ value: 0, label: "Platform workspace" }, ...projects.rows.map(p => ({ value: p.id, label: String(p.name) }))]} onChange={setSelectedProject} />
                </Space>

                <Button icon={<ReloadOutlined />} onClick={() => { 
                    void projects.reload(); 
                    void records.reload(); }}>Refresh</Button>

            </div>

            {projects.error && <Alert type="error" message={projects.error} />}

            <Tabs defaultActiveKey="roles" items={[
                {
                    key: 'roles', label: 'Role definitions', children: <>

                        <div className="toolbar">
                            <Input prefix={<SearchOutlined />} placeholder="Search roles..." value={search} onChange={e => setSearch(e.target.value)} allowClear style={{ maxWidth: 300 }} />
                            <span className="helper-text">{filtered.length} roles</span>
                        </div>

                        {records.error && <Alert type="error" message={records.error} style={{ marginBottom: 12 }} />}

                        <Table<Row> rowKey="id" loading={records.loading} dataSource={filtered} pagination={false} scroll={{ x: 600 }} columns={[
                            {
                                title: 'Role', render: (_, r) => <Space>
                                    <SafetyOutlined style={{ color: '#70798b' }} />
                                    <div>
                                        <b>
                                            {String(r.name ?? 'Unnamed role')}
                                        </b>
                                        <div className="table-subtitle">
                                            {String(r.code ?? 'Code not returned')}
                                        </div>
                                    </div>
                                </Space>
                            },
                            { title: 'Role ID', dataIndex: 'id' },
                            { title: 'Rights', render: () => <span className="helper-text">View by user</span> },
                            { title: '', align: 'right', render: (_, r) => <Button type="link" onClick={() => setEditing({ id: r.id, name: r.name, code: r.code ?? '' })}>Edit role</Button> }
                        ]} locale={{ emptyText: 'No roles found' }} />

                        <div className="note-strip" style={{ marginTop: 16 }}>Role Save supports role name and code. Edit visibility in User permissions using permissions returned for the selected role. Role assignment and deletion are not documented.</div>

                    </>
                },
                { key: 'permissions', label: 'User permissions', children: projectId === undefined ? <Empty description="Select a project first" /> : <PermissionLookup key={projectId} projectId={projectId} userId={userId} /> }
            ]} />

        </Panel>

        {editing && <FormModal title={editing.id ? `Edit role · ${editing.name}` : 'Create role'} fields={roles.fields!} initial={editing} onClose={() => setEditing(null)} onSave={async (v) => {
            const name = String(v.name ?? '').trim(), code = String(v.code ?? '').trim();
            if (!name || !code)
                throw new Error('Enter a role name and code.');
            if (records.rows.some(r => r.id !== editing.id && (String(r.name).toLowerCase() === name.toLowerCase() || String(r.code).toLowerCase() === code.toLowerCase())))
                throw new Error('A role with this name or code already exists.');
            await request('POST', endpoints.roles.save, { id: editing.id ?? 0, name, code, userId });
            message.success('Role saved');
            await records.reload();
        }} />}

    </>;
}
function PermissionLookup({ projectId, userId }: {
    projectId: number;
    userId: number;
}) {
    const [result, setResult] = useState<PermissionResult | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [filter, setFilter] = useState('');
    const [roleId, setRoleId] = useState<number>();
    const [changes, setChanges] = useState<Record<number, boolean>>({});
    const [saving, setSaving] = useState(false);
    const { message } = App.useApp();
    const roleOptions = Array.from(new Map((result?.permissions ?? []).filter(p => Number.isSafeInteger(p.roleId) && p.roleId > 0).map(p => [p.roleId, { value: p.roleId, label: p.roleName || `Role ${p.roleId}` }])).values());
    const rolePermissions = (result?.permissions ?? []).filter(p => p.roleId === roleId);
    async function savePermissions() {
        if (!projectId || !roleId || !rolePermissions.length || !Object.keys(changes).length)
            return;
        setSaving(true);
        setError('');
        try {
            const permissions = Array.from(new Map(rolePermissions.map(p => [p.permissionId, { permissionId: p.permissionId, isVisible: changes[p.permissionId] ?? p.isVisible }] as const)).values());
            await request('POST', endpoints.roles.setPermissions, { projectId, roleId, permissions, userId });
            setResult(null);
            setRoleId(undefined);
            setChanges({});
            message.success('Permissions saved. Retrieve the user again to verify.');
        }
        catch (error) {
            setError(errorText(error));
        }
        finally {
            setSaving(false);
        }
    }
    const visible = (result?.permissions ?? []).filter(p => `${p.permissionName} ${p.roleName} ${p.terminologyKey}`.toLowerCase().includes(filter.toLowerCase()));
    async function lookup({ username }: {
        username: string;
    }) {
        setBusy(true);
        setError('');
        setResult(null);
        setFilter('');
        setRoleId(undefined);
        setChanges({});
        try {
            const data = await request<PermissionResult>('GET', endpoints.roles.login, { projectId: projectId || undefined, Username: username.trim() });
            if (!data || !Array.isArray(data.users) || !Array.isArray(data.permissions))
                throw new Error('Unexpected permissions response. Confirm API contract.');
            setResult(data);
        }
        catch (e) {
            setError(errorText(e));
        }
        finally {
            setBusy(false);
        }
    }
    return <>

        <Form layout="vertical" onFinish={lookup} disabled={saving || busy}>

            <Space align="end" wrap>
                <Form.Item name="username" label="Directory username" rules={[{ required: true, whitespace: true }]} style={{ marginBottom: 0 }}>
                    <Input placeholder="Enter username" style={{ width: 260 }} />
                </Form.Item>
                <Button type="primary" htmlType="submit" loading={busy}>Get permissions</Button>
            </Space>

        </Form>

        <p className="helper-text" style={{ marginTop: 12 }}>Retrieve effective rights, then select a role to edit the visibility of returned permissions. The full permission catalogue is not documented.</p>

        {error && <Alert type="error" message={error} />}

        {result && <div className="stack">

            <div className="permission-group">
                <div className="small-title">User and assigned roles</div>
                {result.users.length ? result.users.map((u, i) => <div key={`${u.id}-${u.roleId}-${i}`} style={{ marginTop: 8 }}>
                    <Space wrap>
                        <b>
                            {String(u.name)}
                        </b>
                        <Tag>
                            {String(u.role ?? 'No role')}
                        </Tag>
                    </Space>
                </div>) : <Empty description="No user returned" image={Empty.PRESENTED_IMAGE_SIMPLE} />}
            </div>

            <div className="toolbar" style={{ marginBottom: 0 }}>

                <Space wrap>
                    <Select placeholder="Select role to edit" options={roleOptions} value={roleId} allowClear disabled={!projectId || saving} style={{ minWidth: 180 }} onChange={value => { 
                        setRoleId(value); 
                        setChanges({}); }} />
                    <Popconfirm title="Save returned role permissions?" description="Confirm the backend returned the complete role permission list. The API may replace the role permissions." onConfirm={savePermissions} disabled={!roleId || !Object.keys(changes).length || saving}>
                        <Button type="primary" loading={saving} disabled={!roleId || !Object.keys(changes).length}>Save visibility</Button>
                    </Popconfirm>
                </Space>
                <Input prefix={<SearchOutlined />} placeholder="Filter permissions" value={filter} onChange={e => setFilter(e.target.value)} allowClear style={{ maxWidth: 300 }} />
                <span className="helper-text">{visible.length} of {result.permissions.length} permissions</span>
            </div>

            <Table<Permission> rowKey={p => `${p.roleId}-${p.permissionId}`} dataSource={visible} pagination={{ pageSize: 10 }} scroll={{ x: 720 }} columns={[
                {
                    title: 'Permission', render: (_, p) => <>
                        <b>
                            {p.permissionName}
                        </b>
                        <div className="table-subtitle">
                            {p.permissionDescription ?? p.terminologyKey}
                        </div>
                    </>
                },
                {
                    title: 'Terminology', render: (_, p) => <>
                        {p.terminologySingular}
                        <div className="table-subtitle">
                            {p.terminologyPlural}
                        </div>
                    </>
                },
                { title: 'Role', dataIndex: 'roleName' },
                {
                    title: 'Visible', render: (_, p) => <Space>
                        <Checkbox checked={p.roleId === roleId ? (changes[p.permissionId] ?? p.isVisible) : p.isVisible} disabled={!projectId || p.roleId !== roleId || saving} aria-label={p.permissionName} onChange={e => setChanges(old => ({ ...old, [p.permissionId]: e.target.checked }))} />
                        <Tag color={(p.roleId === roleId ? (changes[p.permissionId] ?? p.isVisible) : p.isVisible) ? 'green' : undefined}>
                            {(p.roleId === roleId ? (changes[p.permissionId] ?? p.isVisible) : p.isVisible) ? 'Visible' : 'Hidden'}
                        </Tag>
                    </Space>
                }
            ]} />

        </div>}

    </>;
}
