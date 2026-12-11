import { ConfiguredMaskedValue } from '../field-types/ConfiguredMaskedValue';
import { FieldTypeSelect } from '../field-types/FieldTypeSelect';
import { endpoints } from '../../api/endpoints';
import { useState } from 'react';
import { Alert, App, Button, Drawer, Empty, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Switch, Table, Tag } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined, SaveOutlined } from '@ant-design/icons';
import { PageHeader, Panel, FormModal } from '../../components/UI';
import { RecordList } from '../../components/RecordList';
import { useRows } from '../../api/useRows';
import { request, errorText } from '../../api/httpClient';
import type { Row, Values } from '../../api/httpClient';
import { sources, num, text, bool } from '../config';
type Option = {
    label: string;
    value: number;
};
function options(rows: Row[], code: string, items: Row[], listId: number): Option[] { 
    return rows.some(r => String(r.code).toLowerCase() === code && r.id === listId) ? items.map(r => ({ label: String(r.name), value: r.id })) : []; }
export default function SourcesPage({ userId }: {
    userId: number;
}) {
    const data = useRows(endpoints.sources.list);
    const lists = useRows(endpoints.lookups.list);
    const typeId = lists.rows.find(r => String(r.code).toLowerCase() === 'sourcetype')?.id ?? 0;
    const authId = lists.rows.find(r => String(r.code).toLowerCase() === 'auth-type')?.id ?? 0;
    const methodId = lists.rows.find(r => String(r.code).toLowerCase() === 'http-method')?.id ?? 0;
    const types = useRows(endpoints.lookups.items, { id: typeId }, 'GET', Boolean(typeId));
    const auth = useRows(endpoints.lookups.items, { id: authId }, 'GET', Boolean(authId));
    const methods = useRows(endpoints.lookups.items, { id: methodId }, 'GET', Boolean(methodId));
    const [picked, setPicked] = useState<number>();
    const current = data.rows.find(r => r.id === picked) ?? data.rows[0];
    const [editing, setEditing] = useState<Values | null>(null);
    const [operation, setOperation] = useState<Row | null>(null);
    const [logsSource, setLogsSource] = useState<Row | null>(null);
    const { message } = App.useApp();
    const sourceOptions = options(lists.rows, 'sourcetype', types.rows, typeId);
    const authOptions = [{ label: 'None', value: 0 }, ...options(lists.rows, 'auth-type', auth.rows, authId).filter(x => x.value !== 0)];
    async function edit() {
        if (!current)
            return; 
        try {
                const detail = await request<Row>('GET', endpoints.sources.detail, { id: current.id });
                setEditing({ ...detail });
            }
        catch (e) {
            message.error(errorText(e));
        }
    }
    return <>
        <PageHeader title="Data connections" description="Register external API connections and configure request inputs and response mappings." actions={<Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing({ id: 0, ...sources.defaults })}>New data source</Button>} />

        <div className="case-type-layout management-split">
            <RecordList title="DATA SOURCES" {...data} selected={current?.id} onSelect={setPicked} onNew={() => setEditing({ id: 0, ...sources.defaults })} subtitle={r => `${r.sourceTypeName || 'Source type ' + r.sourceType} · ${r.authTypeName || 'Auth ' + r.authType}`} />

            <div className="case-type-main">
                {current ? <>
                    <div className="case-type-toolbar">
                        <div>
                            <h2>
                                {String(current.name)}
                            </h2>
                            <div className="helper-text">{String(current.sourceTypeName || 'Source type ' + current.sourceType)} · {String(current.authTypeName ?? '—')}</div>
                        </div>
                        <Space wrap>
                            <Button icon={<EditOutlined />} onClick={() => void edit()}>Edit source</Button>
                            <Popconfirm title="Delete this data source?" onConfirm={async () => {
                                try {
                                    await request('POST', endpoints.sources.remove, { id: current.id, userId });
                                    await data.reload();
                                    message.success('Data source deleted');
                                }
                                catch (e) {
                                    message.error(errorText(e));
                                }
                            }}>
                                <Button danger icon={<DeleteOutlined />} />
                            </Popconfirm>
                            <Button type="primary" icon={<PlusOutlined />} onClick={() => setOperation(current)}>Add operation</Button>
                        </Space>
                    </div>

                    <section className="case-type-section">
                        <div className="two-column">
                            <div>
                                <span className="small-title">BASE URL</span>
                                <div style={{ overflowWrap: 'anywhere' }}>
                                    {String(current.baseUrl ?? 'Not configured')}
                                </div>
                            </div>
                            <div>
                                <span className="small-title">AUTHENTICATION</span>
                                <Tag>
                                    {String(current.authTypeName ?? current.authType ?? '—')}
                                </Tag>
                            </div>
                            <div>
                                <span className="small-title">HEALTH STATUS</span>
                                <Tag>
                                    {String(current.healthStatusName ?? 'Unknown')}
                                </Tag>
                            </div>
                            <div>
                                <span className="small-title">LAST CALL</span>
                                {String(current.lastCallAt ?? 'No calls recorded')}
                            </div>
                        </div>
                    </section>

                    <section className="case-type-section">
                        <div className="toolbar">
                            <span className="small-title" style={{ margin: 0 }}>OPERATIONS · {String(current.operationCount ?? 0)}</span>
                            <Button onClick={() => setLogsSource(current)}>Call logs</Button>
                        </div>
                        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Operation listing is not available in the supplied API contract" />
                        <div className="helper-text">New operations can be configured and saved. Retrieving or testing existing operations requires additional backend endpoints.</div>
                    </section>

                </> : <Panel>
                    <Empty description="Select or create a data source" />
                </Panel>}
            </div>
        </div>

        {editing && <FormModal title={editing.id ? 'Edit data source' : 'New data source'} initial={editing} fields={sources.fields!.map(f => f.name === 'sourceType' && sourceOptions.length ? { ...f, kind: 'select' as const, options: sourceOptions } : f.name === 'authType' && authOptions.length > 1 ? { ...f, kind: 'select' as const, options: authOptions } : f)} onClose={() => setEditing(null)} onSave={async (v) => {
            const payload: Values = { id: v.id ?? 0, userId }; 
            for (const f of sources.fields!)
                payload[f.name] = v[f.name]; 
            await request('POST', endpoints.sources.save, payload); 
            await data.reload();
        }} />}

        {operation && <OperationDrawer source={operation} userId={userId} methods={methods.rows.map(r => ({ label: String(r.name), value: r.id }))} onClose={() => setOperation(null)} onSaved={data.reload} />}

        {logsSource && <CallLogs source={logsSource} userId={userId} onClose={() => setLogsSource(null)} />}

    </>;
}
function OperationDrawer({ source, userId, methods, onClose, onSaved }: {
    source: Row;
    userId: number;
    methods: Option[];
    onClose: () => void;
    onSaved: () => Promise<void>;
}) {
    const [form] = Form.useForm();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const { message } = App.useApp();
    async function save(v: Values) {
        setBusy(true); 
        setError(''); 
        try {
            const outputs = ((v.outputs ?? []) as Values[]).map(row => ({ ...row, maskedPatternId: row.isMasked ? row.maskedPatternId : 0 }));
            await request('POST', endpoints.sources.saveOperation, { ...v, outputs, id: 0, dataSourceId: source.id, userId });
            await onSaved();
            message.success('Operation saved');
            onClose();
        }
            catch (e) {
                setError(errorText(e));
            }
            finally {
                setBusy(false);
            }
    }
    return <Drawer open width="min(790px, 100vw)" title={`New operation · ${source.name}`} onClose={() => !busy && onClose()} extra={<Space>
        <Button onClick={onClose} disabled={busy}>Close</Button>
        <Button type="primary" icon={<SaveOutlined />} loading={busy} onClick={() => form.submit()}>Save operation</Button>
    </Space>}>
        <Form form={form} layout="vertical" initialValues={{ timeoutMs: 30000, cacheSeconds: 0, inputs: [], outputs: [] }} onFinish={save}>
            <div className="management-fields">
                <Form.Item name="name" label="Operation name" rules={[{ required: true }]}>
                    <Input />
                </Form.Item>
                <Form.Item name="code" label="Code" rules={[{ required: true }]}>
                    <Input />
                </Form.Item>
                <Form.Item name="httpMethod" label="HTTP method" rules={[{ required: true }]}>
                    {methods.length ? <Select options={methods} /> : <InputNumber style={{ width: '100%' }} placeholder="Verified method ID" />}
                </Form.Item>
                <Form.Item name="pathTemplate" label="Relative API path" rules={[{ required: true }]}>
                    <Input placeholder="/customers/{customerId}" />
                </Form.Item>
                <Form.Item name="timeoutMs" label="Timeout (ms)" rules={[{ required: true }]}>
                    <InputNumber min={1} style={{ width: '100%' }} />
                </Form.Item>
                <Form.Item name="cacheSeconds" label="Cache (seconds)" rules={[{ required: true }]}>
                    <InputNumber min={0} style={{ width: '100%' }} />
                </Form.Item>
            </div>

            <section className="case-type-section">
                <Form.List name="inputs">
                    {(fields, { add, remove }) => <>
                        <div className="toolbar">
                            <span className="small-title" style={{ margin: 0 }}>REQUEST INPUTS</span>
                            <Button icon={<PlusOutlined />} onClick={() => add({ id: 0, isRequired: true, sortOrder: fields.length + 1, defaultValue: '' })}>Add input</Button>
                        </div>
                        {!fields.length && <p className="helper-text">No dynamic inputs configured.</p>}
                        {fields.map(f => <div className="management-editor-row" key={f.key}>
                            <div className="management-fields">
                                <Form.Item name={[f.name, 'id']} hidden>
                                    <InputNumber />
                                </Form.Item>
                                <Form.Item name={[f.name, 'name']} label="Input name" rules={[{ required: true }]}>
                                    <Input />
                                </Form.Item>
                                <Form.Item name={[f.name, 'fieldTypeId']} label="Field type" rules={[{ required: true }]}>
                                    <FieldTypeSelect />
                                </Form.Item>
                                <Form.Item name={[f.name, 'parameterLocation']} label="Parameter location ID" rules={[{ required: true }]}>
                                    <InputNumber style={{ width: '100%' }} />
                                </Form.Item>
                                <Form.Item name={[f.name, 'defaultValue']} label="Default value">
                                    <Input />
                                </Form.Item>
                                <Form.Item name={[f.name, 'sortOrder']} label="Sort order">
                                    <InputNumber min={1} />
                                </Form.Item>
                                <Form.Item name={[f.name, 'isRequired']} label="Required" valuePropName="checked">
                                    <Switch />
                                </Form.Item>
                            </div>
                            <Button danger type="text" icon={<DeleteOutlined />} onClick={() => remove(f.name)} />
                        </div>)}
                    </>}
                </Form.List>
            </section>

            <section className="case-type-section">
                <Form.List name="outputs">
                    {(fields, { add, remove }) => <>
                        <div className="toolbar">
                            <span className="small-title" style={{ margin: 0 }}>RESPONSE FIELD MAPPING</span>
                            <Button icon={<PlusOutlined />} onClick={() => add({ id: 0, isMasked: false, maskedPatternId: 0, sortOrder: fields.length + 1 })}>Add mapping</Button>
                        </div>
                        {!fields.length && <p className="helper-text">No response mappings configured.</p>}
                        {fields.map(f => <div className="management-editor-row" key={f.key}>
                            <div className="management-fields">
                                <Form.Item name={[f.name, 'id']} hidden>
                                    <InputNumber />
                                </Form.Item>
                                <Form.Item name={[f.name, 'responsePath']} label="Response path" rules={[{ required: true }]}>
                                    <Input placeholder="data.name" />
                                </Form.Item>
                                <Form.Item name={[f.name, 'outputName']} label="Output name" rules={[{ required: true }]}>
                                    <Input />
                                </Form.Item>
                                <Form.Item name={[f.name, 'dataTypeId']} label="Data type ID" rules={[{ required: true }]}>
                                    <InputNumber style={{ width: '100%' }} />
                                </Form.Item>
                                <Form.Item noStyle shouldUpdate>
                                    {({ getFieldValue }) => getFieldValue(['outputs', f.name, 'isMasked']) ? <Form.Item name={[f.name, 'maskedPatternId']} label="Mask field type" rules={[{ required: true, validator: (_, v) => v > 0 ? Promise.resolve() : Promise.reject(new Error('Choose a masking field type')) }]}>
                                        <FieldTypeSelect />
                                    </Form.Item> : null}
                                </Form.Item>
                                <Form.Item noStyle shouldUpdate>
                                    {({ getFieldValue }) => getFieldValue(['outputs', f.name, 'isMasked']) && getFieldValue(['outputs', f.name, 'maskedPatternId']) ? <OutputMaskPreview key={getFieldValue(['outputs', f.name, 'maskedPatternId'])} fieldTypeId={getFieldValue(['outputs', f.name, 'maskedPatternId'])} /> : null}
                                </Form.Item>
                                <Form.Item name={[f.name, 'sortOrder']} label="Sort order">
                                    <InputNumber min={1} />
                                </Form.Item>
                                <Form.Item name={[f.name, 'isMasked']} label="Masked" valuePropName="checked">
                                    <Switch />
                                </Form.Item>
                            </div>
                            <Button danger type="text" icon={<DeleteOutlined />} onClick={() => remove(f.name)} />
                        </div>)}
                    </>}
                </Form.List>
            </section>
            <p className="helper-text">Field and mask types come from Field Types. Confirm that maskedPatternId references a FieldType ID; parameter location and data type IDs must be verified.</p>
            {error && <Alert type="error" message={error} />}
        </Form>
    </Drawer>;
}
function CallLogs({ source, userId, onClose }: {
    source: Row;
    userId: number;
    onClose: () => void;
}) {
    const [successful, setSuccessful] = useState(true);
    const logs = useRows(endpoints.sources.logs, { DataSourceId: source.id, IsSuccess: successful }, 'GET');
    const [record, setRecord] = useState(false);
    const { message } = App.useApp();
    return <>
        <Modal open width={900} title={`Call logs · ${source.name}`} onCancel={onClose} footer={<Button onClick={onClose}>Close</Button>}>
            <div className="toolbar">
                <Select value={successful ? 'success' : 'failure'} onChange={v => setSuccessful(v === 'success')} options={[{ label: 'Successful calls', value: 'success' }, { label: 'Failed calls', value: 'failure' }]} />
                <Button onClick={() => setRecord(true)}>Record supplied call log</Button>
            </div>
            {logs.error && <Alert type="error" message={logs.error} />}
            <Table<Row> rowKey="id" loading={logs.loading} dataSource={logs.rows} scroll={{ x: 700 }} columns={[{ title: 'Operation ID', dataIndex: 'operationId' }, { title: 'HTTP status', dataIndex: 'statusCode' }, { title: 'Latency (ms)', dataIndex: 'latencyMs' }, { title: 'Request', dataIndex: 'requestSummary' }, { title: 'Response', dataIndex: 'responseSummary' }, { title: 'Error', dataIndex: 'error' }]} />
        </Modal>
        {record && <FormModal title="Record call log (manual metadata only)" initial={{ requestSummary: '', responseSummary: '', error: '' }} fields={[num('projectId', 'Project ID'), num('operationId', 'Operation ID'), num('callType', 'Call type'), num('statusCode', 'Status code'), num('latencyMs', 'Latency (ms)'), bool('isSuccess', 'Successful'), text('requestSummary', 'Request summary', false), text('responseSummary', 'Response summary', false), text('error', 'Error', false)]} onClose={() => setRecord(false)} onSave={async (v) => { 
            await request('POST', endpoints.sources.saveLog, { ...v, dataSourceId: source.id, runAsUserId: userId, userId }); 
            await logs.reload(); 
            message.success('Log saved'); }} />}
    </>;
}
function OutputMaskPreview({ fieldTypeId }: {
    fieldTypeId: number;
}) {
    const [value, setValue] = useState('');
    return <div className="note-strip">
        <p className="helper-text">Test masking with a non-sensitive value (not sent to backend).</p>
        <Input.Password value={value} visibilityToggle={false} autoComplete="off" onChange={e => setValue(e.target.value)} placeholder="Test value" />
        <ConfiguredMaskedValue value={value} fieldTypeId={fieldTypeId} />
    </div>;
}
