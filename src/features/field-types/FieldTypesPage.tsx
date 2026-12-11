import { useState } from 'react';
import { Alert, App, Button, Drawer, Form, Input, InputNumber, Popconfirm, Select, Space, Switch, Table, Tabs, Tag } from 'antd';
import { EditOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { PageHeader, Panel } from '../../components/UI';
import { endpoints } from '../../api/endpoints';
import { useRows } from '../../api/useRows';
import { errorText } from '../../api/httpClient';
import type { Row } from '../../api/httpClient';
import { saveFieldType, toggleFieldType } from './fieldTypeApi';
import { MaskedValue } from './MaskedValue';
import { formatNumericValue } from './masking';
import type { FieldType, FieldTypeDraft } from './types';
const pageSize = 10;
const blank: FieldTypeDraft = {
    id: 0, key: '', name: '', placeholder: '', pattern: '', keyboardItemId: 0,
    checkModeItemId: 0, allowedCharsItemId: 0, showFirst: 0, showLast: 0,
    isPersonIdentity: false, logUnmasking: true
};
export default function FieldTypesPage({ userId }: {
    userId: number;
}) {
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [showDeactivated, setShowDeactivated] = useState(false);
    const [editing, setEditing] = useState<FieldType | 'new' | null>(null);
    const { message } = App.useApp();
    const records = useRows<Row & FieldType>(endpoints.fieldTypes.list, {
        SearchText: search || undefined, ShowDeactivated: showDeactivated, PageNumber: page, PageSize: pageSize
    });
    const [changing, setChanging] = useState(false);
    async function changeStatus(id: number, isActive: boolean) {
        setChanging(true);
        try {
            await toggleFieldType(id, isActive, userId);
            message.success('Field type status updated');
            await records.reload();
        }
        catch (error) {
            message.error(errorText(error));
        }
        finally {
            setChanging(false);
        }
    }
    function renderStatus(row: FieldType) {
        if (row.isActive === true || (!showDeactivated && row.isActive !== false))
            return <Tag color="green">Active</Tag>;
        if (row.isActive === false)
            return <Tag>Deactivated</Tag>;
        return <Tag>Not returned</Tag>;
    }
    return (<>

        <PageHeader title="Field types" description="Configure reusable field formats, validation and sensitive-data masking." actions={<Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing('new')}>New field type</Button>} />

        <Panel>

            <Tabs items={[
                {
                    key: 'types', label: 'Field definitions', children: <>

                        <div className="toolbar">

                            <Input.Search placeholder="Search field types..." allowClear onSearch={value => { 
                                setSearch(value.trim()); 
                                setPage(1); }} style={{ maxWidth: 300 }} />

                            <Space wrap>
                                <Switch checked={showDeactivated} onChange={value => { 
                                    setShowDeactivated(value); 
                                    setPage(1); }} />
                                <span>Include deactivated</span>
                                <Button icon={<ReloadOutlined />} onClick={records.reload}>Refresh</Button>
                            </Space>

                        </div>

                        {records.error && <Alert type="error" message={records.error} style={{ marginBottom: 12 }} />}

                        <Table<FieldType> rowKey="id" loading={records.loading} dataSource={records.rows} scroll={{ x: 850 }} pagination={{ current: page, pageSize, total: records.rows[0]?.totalCount ?? ((page - 1) * pageSize + records.rows.length), showSizeChanger: false, onChange: setPage }} columns={[
                            {
                                title: 'Field type', render: (_, r) => <>
                                    <strong>
                                        {r.name}
                                    </strong>
                                    <div className="table-subtitle">
                                        {r.key}
                                    </div>
                                </>
                            },
                            { title: 'Format', dataIndex: 'format' },
                            { title: 'Masked as', dataIndex: 'maskedAs' },
                            { title: 'Keyboard', dataIndex: 'keyboard' },
                            { title: 'Validation', dataIndex: 'check' },
                            { title: 'Identity', render: (_, r) => r.isPersonIdentity ? 'Yes' : 'No' },
                            { title: 'Status', render: (_, r) => renderStatus(r) },
                            {
                                title: 'Actions', render: (_, r) => <Space wrap>
                                    <Button type="link" icon={<EditOutlined />} onClick={() => setEditing(r)}>Edit</Button>
                                    {(r.isActive !== true && showDeactivated) && <Popconfirm title="Activate this field type?" onConfirm={() => changeStatus(r.id, true)}>
                                        <Button type="link" disabled={changing}>Activate</Button>
                                    </Popconfirm>}
                                    {r.isActive !== false && <Popconfirm title="Deactivate this field type?" onConfirm={() => changeStatus(r.id, false)}>
                                        <Button type="link" danger disabled={changing}>Deactivate</Button>
                                    </Popconfirm>}
                                </Space>
                            }
                        ]} />

                        {page > 1 && !records.loading && !records.rows.length && <Button onClick={() => setPage(page - 1)}>Previous page</Button>}

                    </>
                },
                { key: 'logs', label: 'Unmask audit logs', children: <UnmaskLogs /> }
            ]} />

        </Panel>

        {editing && <FieldTypeEditor key={editing === 'new' ? 'new' : editing.id} record={editing === 'new' ? undefined : editing} userId={userId} onClose={() => setEditing(null)} onSaved={async function refresh() { 
            await records.reload(); 
            setEditing(null); }} />}

    </>);
}
function FieldTypeEditor({ record, userId, onClose, onSaved }: {
    record?: FieldType;
    userId: number;
    onClose: () => void;
    onSaved: () => Promise<void>;
}) {
    const [form] = Form.useForm<FieldTypeDraft>();
    const [sample, setSample] = useState('');
    const [allowedList, setAllowedList] = useState<number>();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const lists = useRows(endpoints.lookups.list);
    const keyboardList = lists.rows.find(r => String(r.code).toUpperCase() === 'FIELD_KEYBOARD');
    const checkList = lists.rows.find(r => String(r.code).toUpperCase() === 'FIELD_CHECK');
    const keyboards = useRows(endpoints.lookups.items, { id: keyboardList?.id }, 'GET', !!keyboardList);
    const checks = useRows(endpoints.lookups.items, { id: checkList?.id }, 'GET', !!checkList);
    const allowed = useRows(endpoints.lookups.items, { id: allowedList }, 'GET', !!allowedList);
    const first = Form.useWatch('showFirst', form) ?? record?.showFirst ?? 0;
    const last = Form.useWatch('showLast', form) ?? record?.showLast ?? 0;
    const pattern = Form.useWatch('pattern', form) ?? record?.format ?? '';
    const initial: FieldTypeDraft = record ? {
        id: record.id, key: record.key, name: record.name, placeholder: record.placeholder, pattern: record.format,
        keyboardItemId: record.keyboardItemId, checkModeItemId: record.checkModeItemId, allowedCharsItemId: record.allowedCharsItemId,
        showFirst: record.showFirst, showLast: record.showLast, isPersonIdentity: record.isPersonIdentity, logUnmasking: record.logUnmasking
    } : blank;
    function toOptions(rows: Row[], id?: number, label?: string) {
        const result = rows.map(r => ({ value: r.id, label: String(r.name) }));
        if (id && !result.some(r => r.value === id))
            result.push({ value: id, label: label || `Existing item ${id}` });
        return result;
    }
    async function save(values: FieldTypeDraft) {
        setBusy(true);
        setError('');
        try {
            const payload = { ...values, id: initial.id };
            if (![payload.keyboardItemId, payload.checkModeItemId, payload.allowedCharsItemId].every(id => Number.isSafeInteger(id) && id > 0))
                throw new Error('Select valid lookup items.');
            if (![payload.showFirst, payload.showLast].every(n => Number.isSafeInteger(n) && n >= 0))
                throw new Error('Mask counts must be non-negative integers.');
            if (/^9[9\- .()/]*$/.test(payload.pattern) && payload.showFirst + payload.showLast >= payload.pattern.replace(/[^9]/g, '').length)
                throw new Error('Mask at least one digit in the configured format.');
            await saveFieldType(payload, userId);
            await onSaved();
        }
        catch (error) {
            setError(errorText(error));
        }
        finally {
            setBusy(false);
        }
    }
    return (<Drawer title={record ? `Edit field type · ${record.name}` : 'Create field type'} width="min(640px, 100vw)" open onClose={() => !busy && onClose()} extra={<Space>
        <Button disabled={busy} onClick={onClose}>Cancel</Button>
        <Button type="primary" loading={busy} onClick={() => form.submit()}>Save field type</Button>
    </Space>}>

        <Form<FieldTypeDraft> form={form} layout="vertical" initialValues={initial} onFinish={save} disabled={busy}>

            <div className="management-fields">

                <Form.Item name="name" label="Field name" rules={[{ required: true, whitespace: true }]}>
                    <Input />
                </Form.Item>

                <Form.Item name="key" label="Field key" rules={[{ required: true, whitespace: true }]}>
                    <Input />
                </Form.Item>

                <Form.Item name="placeholder" label="Placeholder">
                    <Input />
                </Form.Item>

                <Form.Item name="pattern" label="Format / pattern" rules={[{ required: true, whitespace: true }]}>
                    <Input placeholder="99999-9999999-9" />
                </Form.Item>

                <Form.Item name="keyboardItemId" label="Keyboard type" rules={[{ required: true }]}>
                    <Select loading={keyboards.loading} options={toOptions(keyboards.rows, record?.keyboardItemId, record?.keyboard)} />
                </Form.Item>

                <Form.Item name="checkModeItemId" label="Validation check" rules={[{ required: true }]}>
                    <Select loading={checks.loading} options={toOptions(checks.rows, record?.checkModeItemId, record?.check)} />
                </Form.Item>

                <Form.Item label="Allowed characters lookup" extra="Select the backend lookup containing character rules.">
                    <Select showSearch optionFilterProp="label" value={allowedList} onChange={id => { 
                        setAllowedList(id); 
                        form.setFieldValue('allowedCharsItemId', undefined); }} options={lists.rows.map(r => ({ value: r.id, label: String(r.name) }))} loading={lists.loading} />
                </Form.Item>

                <Form.Item name="allowedCharsItemId" label="Allowed characters" rules={[{ required: true }]}>
                    <Select loading={allowed.loading} options={toOptions(allowed.rows, allowedList ? undefined : record?.allowedCharsItemId, record?.allowedCharacters)} />
                </Form.Item>

            </div>

            {(lists.error || keyboards.error || checks.error || allowed.error) && <Alert type="error" message={lists.error || keyboards.error || checks.error || allowed.error} />}

            <section className="case-type-section">

                <div className="small-title">MASKING RULES</div>

                <div className="management-fields">

                    <Form.Item name="showFirst" label="Show first characters" rules={[{ required: true }]}>
                        <InputNumber min={0} precision={0} style={{ width: '100%' }} />
                    </Form.Item>

                    <Form.Item name="showLast" label="Show last characters" rules={[{ required: true }]}>
                        <InputNumber min={0} precision={0} style={{ width: '100%' }} />
                    </Form.Item>

                    <Form.Item name="isPersonIdentity" label="Person identity" valuePropName="checked">
                        <Switch />
                    </Form.Item>

                    <Form.Item name="logUnmasking" label="Log unmasking" valuePropName="checked">
                        <Switch />
                    </Form.Item>

                </div>

                <div className="note-strip">
                    <strong>Mask preview</strong>
                    <p className="helper-text">Enter a non-sensitive test value. It stays in this editor and is never sent to the server.</p>
                    <Input.Password value={sample} visibilityToggle={false} autoComplete="off" onChange={e => setSample(e.target.value)} placeholder="Enter test value" />
                    <div style={{ marginTop: 12 }}>
                        <MaskedValue value={formatNumericValue(sample, pattern)} settings={{ showFirst: first, showLast: last }} />
                    </div>
                </div>

            </section>

            {error && <Alert type="error" message={error} />}

        </Form>

    </Drawer>);
}
function UnmaskLogs() {
    const [filters, setFilters] = useState<Record<string, unknown>>({});
    const [page, setPage] = useState(1);
    const logs = useRows(endpoints.fieldTypes.unmaskLogs, { ...filters, PageNumber: page, PageSize: pageSize });
    return <>

        <Form layout="inline" onFinish={values => { 
            setPage(1); 
            setFilters({ ...values, FromDate: values.FromDate ? `${values.FromDate}T00:00:00` : undefined, ToDate: values.ToDate ? `${values.ToDate}T23:59:59.999` : undefined }); }} style={{ marginBottom: 16, rowGap: 12 }}>

            <Form.Item name="CaseId" label="Case ID">
                <InputNumber min={1} precision={0} />
            </Form.Item>

            <Form.Item name="FieldTypeId" label="Field type ID">
                <InputNumber min={1} precision={0} />
            </Form.Item>

            <Form.Item name="UserId" label="User ID">
                <InputNumber min={1} precision={0} />
            </Form.Item>

            <Form.Item name="FromDate" label="From">
                <Input type="date" />
            </Form.Item>

            <Form.Item name="ToDate" label="To">
                <Input type="date" />
            </Form.Item>

            <Button htmlType="submit" type="primary">Filter</Button>

        </Form>

        {logs.error && <Alert type="error" message={logs.error} />}

        <Table<Row> rowKey={(r) => String(r.id ?? `${r.caseId}-${r.fieldTypeId}-${r.userId}-${r.createdAt}`)} dataSource={logs.rows} loading={logs.loading} pagination={false} columns={[{ title: 'Case ID', dataIndex: 'caseId' }, { title: 'Field type ID', dataIndex: 'fieldTypeId' }, { title: 'User ID', dataIndex: 'userId' }]} />

        <Space>
            <Button disabled={page === 1 || logs.loading} onClick={() => setPage(page - 1)}>Previous</Button>
            <span>Page {page}</span>
            <Button disabled={logs.loading || logs.rows.length < pageSize} onClick={() => setPage(page + 1)}>Next</Button>
        </Space>

        <p className="helper-text" style={{ marginTop: 12 }}>Only audit metadata is displayed. The unmask-log response schema is not supplied; column mapping requires backend verification.</p>

    </>;
}
