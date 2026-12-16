import { ConfiguredMaskedValue } from '../field-types/ConfiguredMaskedValue';
import { FieldTypeSelect } from '../field-types/FieldTypeSelect';
import { endpoints } from '../../api/endpoints';
import { useState } from 'react';
import {
  Alert,
  App,
  Button,
  Drawer,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Switch,
  Table,
  Tag,
} from 'antd';
import {
  DeleteOutlined,
  PlusOutlined,
  SaveOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { FormModal } from '../../components/UI';
import { useRows } from '../../api/useRows';
import { request, errorText } from '../../api/httpClient';
import type { Row, Values } from '../../api/httpClient';
import { sources, num, text, bool } from '../config';
import './datasource.css';

type Option = {
  label: string;
  value: number;
};

function options(rows: Row[], code: string, items: Row[], listId: number): Option[] {
  return rows.some(r => String(r.code).toLowerCase() === code && r.id === listId)
    ? items.map(r => ({ label: String(r.name), value: r.id }))
    : [];
}

/** Accepts unknown because Row values are typed as unknown in this project. */
function healthKind(name?: unknown): 'ok' | 'warn' | 'down' {
  const s = String(name ?? '').toLowerCase();
  if (/(connected|ok|healthy|online|up|active)/.test(s)) return 'ok';
  if (/(degrad|warn|slow)/.test(s)) return 'warn';
  return 'down';
}

function healthColor(name?: unknown): string {
  const k = healthKind(name);
  return k === 'ok' ? 'green' : k === 'warn' ? 'orange' : 'red';
}

export default function SourcesPage({ userId }: { userId: number }) {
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
  const [filter, setFilter] = useState('');

  const { message } = App.useApp();

  const sourceOptions = options(lists.rows, 'sourcetype', types.rows, typeId);
  const authOptions = [
    { label: 'None', value: 0 },
    ...options(lists.rows, 'auth-type', auth.rows, authId).filter(x => x.value !== 0),
  ];

  const filteredRows = data.rows.filter(r =>
    String(r.name ?? '').toLowerCase().includes(filter.toLowerCase()),
  );

  async function edit() {
    if (!current) return;
    try {
      const detail = await request<Row>('GET', endpoints.sources.detail, { id: current.id });
      setEditing({ ...detail });
    } catch (e) {
      message.error(errorText(e));
    }
  }

  return (
    <div className="ds-app">
      {/* Page heading */}
      <div className="ds-page-head">
        <h1 className="ds-page-title">Data sources</h1>
        <div className="ds-page-desc">
          Systems this project reads from or writes to. Forms use them for look ups;
          workflows use them in automatic actions.
        </div>
      </div>

      <div className="ds-split">
        {/* Sidebar */}
        <aside className="ds-sidebar">
          <div className="ds-sidebar-head">
            <span className="ds-sidebar-title">DATA SOURCES</span>
            <button
              type="button"
              className="ds-connect-link"
              onClick={() => setEditing({ id: 0, ...sources.defaults })}
            >
              <PlusOutlined /> Connect
            </button>
          </div>

          <div className="ds-filter-box">
            <Input
              prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
              placeholder="Filter"
              value={filter}
              onChange={e => setFilter(e.target.value)}
              allowClear
            />
          </div>

          <div className="ds-source-list">
            {data.loading && !data.rows.length ? (
              <div className="ds-sidebar-empty">Loading…</div>
            ) : data.error ? (
              <div className="ds-sidebar-empty">{data.error}</div>
            ) : !filteredRows.length ? (
              <div className="ds-sidebar-empty">No data sources yet.</div>
            ) : (
              filteredRows.map(r => (
                <div
                  key={r.id}
                  className={`ds-source-item${r.id === current?.id ? ' active' : ''}`}
                  onClick={() => setPicked(r.id)}
                >
                  <div className="ds-source-name">{String(r.name)}</div>
                  <div className="ds-source-sub">
                    {String(r.sourceTypeName || 'Source type ' + String(r.sourceType))} ·{' '}
                    {String(r.authTypeName || 'Auth ' + String(r.authType))}
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Main */}
        <div className="ds-main">
          {current ? (
            <>
              {/* Detail header */}
              <div className="ds-detail-header">
                <h2 className="ds-detail-title">{String(current.name)}</h2>
                <span className={`ds-status-pill ${healthKind(current.healthStatusName)}`}>
                  <span className="ds-status-dot" />
                  {String(current.healthStatusName ?? 'Unknown')}
                </span>
                {current.lastCallAt ? (
                  <span className="ds-last-call">
                    Last call {String(current.lastCallAt)}
                  </span>
                ) : null}

                <div className="ds-header-actions">
                  <Button onClick={() => setLogsSource(current)}>Call logs</Button>
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => setOperation(current)}
                  >
                    Add operation
                  </Button>
                  <Popconfirm
                    title="Delete this data source?"
                    onConfirm={async () => {
                      try {
                        await request('POST', endpoints.sources.remove, {
                          id: current.id,
                          userId,
                        });
                        await data.reload();
                        message.success('Data source deleted');
                      } catch (e) {
                        message.error(errorText(e));
                      }
                    }}
                  >
                    <Button danger icon={<DeleteOutlined />} />
                  </Popconfirm>
                </div>
              </div>

              {/* Panel 1: CONNECTION */}
              <section className="ds-panel">
                <div className="ds-panel-header">
                  <span className="ds-panel-title">
                    <span className="ds-panel-num">1</span> CONNECTION
                  </span>
                  <button
                    type="button"
                    className="ds-panel-link"
                    onClick={() => void edit()}
                  >
                    Edit
                  </button>
                </div>
                <div className="ds-panel-body">
                  <div className="ds-conn-grid">
                    <div>
                      <div className="ds-locked-label">Type</div>
                      <div className="ds-locked-box">
                        {String(
                          current.sourceTypeName ||
                            'Source type ' + String(current.sourceType),
                        )}
                      </div>
                    </div>
                    <div>
                      <div className="ds-locked-label">Base address</div>
                      <div className="ds-locked-box">
                        <span className="ds-mono">
                          {String(current.baseUrl ?? 'Not configured')}
                        </span>
                      </div>
                    </div>
                    <div>
                      <div className="ds-locked-label">Sign-in</div>
                      <div className="ds-locked-box">
                        {String(current.authTypeName ?? current.authType ?? '—')}
                      </div>
                    </div>
                    <div>
                      <div className="ds-locked-label">Health</div>
                      <div className="ds-locked-box">
                        <Tag color={healthColor(current.healthStatusName)}>
                          {String(current.healthStatusName ?? 'Unknown')}
                        </Tag>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Panel 2: OPERATIONS */}
              <section className="ds-panel">
                <div className="ds-panel-header">
                  <span className="ds-panel-title">
                    <span className="ds-panel-num">2</span> OPERATIONS ·{' '}
                    {String(current.operationCount ?? 0)}
                  </span>
                  <button
                    type="button"
                    className="ds-panel-link"
                    onClick={() => setOperation(current)}
                  >
                    <PlusOutlined /> Add operation
                  </button>
                </div>
                <div className="ds-panel-body">
                  <div className="ds-ops-empty">
                    Operation listing is not available in the supplied API contract
                  </div>
                  <div className="ds-helper">
                    New operations can be configured and saved. Retrieving or testing
                    existing operations requires additional backend endpoints.
                  </div>
                </div>
              </section>

              {/* Panel 3: TEST (visual placeholder, no fake API calls) */}
              <section className="ds-panel">
                <div className="ds-panel-header">
                  <span className="ds-panel-title">
                    <span className="ds-panel-num">3</span> TEST
                  </span>
                </div>
                <div className="ds-panel-body">
                  <div className="ds-test-foot">Add an operation to try it here.</div>
                </div>
              </section>
            </>
          ) : (
            <div className="ds-panel">
              <div className="ds-panel-body">
                <Empty description="Select or create a data source" />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Edit / Connect modal (design layout, same save payload) */}
      {editing && (
        <EditDataSourceModal
          editing={editing}
          userId={userId}
          sourceOptions={sourceOptions}
          authOptions={authOptions}
          onClose={() => setEditing(null)}
          onSaved={data.reload}
        />
      )}

      {/* Operation drawer (same fields/save) */}
      {operation && (
        <OperationDrawer
          source={operation}
          userId={userId}
          methods={methods.rows.map(r => ({ label: String(r.name), value: r.id }))}
          onClose={() => setOperation(null)}
          onSaved={data.reload}
        />
      )}

      {/* Call logs modal (same logic) */}
      {logsSource && (
        <CallLogs
          source={logsSource}
          userId={userId}
          onClose={() => setLogsSource(null)}
        />
      )}
    </div>
  );
}

/* ---------------- Edit / Connect Modal ---------------- */

function EditDataSourceModal({
  editing,
  userId,
  sourceOptions,
  authOptions,
  onClose,
  onSaved,
}: {
  editing: Values;
  userId: number;
  sourceOptions: Option[];
  authOptions: Option[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const { message } = App.useApp();

  // Same field option mapping as original FormModal call
  const fields: any[] = (sources.fields ?? []).map((f: any) =>
    f.name === 'sourceType' && sourceOptions.length
      ? { ...f, kind: 'select' as const, options: sourceOptions }
      : f.name === 'authType' && authOptions.length > 1
      ? { ...f, kind: 'select' as const, options: authOptions }
      : f,
  );

  async function submit() {
    setBusy(true);
    try {
      const v = await form.validateFields();
      const merged = { ...editing, ...v };

      // Same payload construction as original
      const payload: Values = { id: merged.id ?? 0, userId };
      for (const f of sources.fields!) {
        payload[f.name] = merged[f.name];
      }

      await request('POST', endpoints.sources.save, payload);
      await onSaved();
      onClose();
    } catch (e: any) {
      if (e?.errorFields) return; // antd validation
      message.error(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      title={
        editing.id
          ? `Edit connection · ${String(editing.name ?? '')}`
          : 'Connect a data source'
      }
      okText={editing.id ? 'Save' : 'Connect'}
      cancelText="Cancel"
      onOk={() => void submit()}
      confirmLoading={busy}
      onCancel={onClose}
      destroyOnHidden
      width={620}
    >
      <Form form={form} layout="vertical" initialValues={editing} style={{ marginTop: 12 }}>
        <div className="ds-modal-grid">
          {fields.map((f: any) => {
            const full = f.name === 'baseUrl' || f.name === 'secretRef';

            const label = (
              <span>
                {f.required && <span style={{ color: '#dc2626', marginRight: 4 }}>*</span>}
                {f.label}
              </span>
            );

            const extra =
              f.name === 'code' ? (
                <span className="ds-extra-text">
                  Lower-case letters, digits and hyphens
                </span>
              ) : f.name === 'secretRef' ? (
                <span className="ds-extra-text">
                  The name of the secret in the key vault. The secret itself is never
                  entered here.
                </span>
              ) : undefined;

            return (
              <div key={f.name} className={full ? 'ds-full-col' : undefined}>
                {f.kind === 'bool' ? (
                  <Form.Item name={f.name} label={f.label} valuePropName="checked">
                    <Switch />
                  </Form.Item>
                ) : (
                  <Form.Item
                    name={f.name}
                    label={label}
                    rules={
                      f.required
                        ? [
                            {
                              required: true,
                              message: `Enter ${String(f.label).toLowerCase()}.`,
                            },
                          ]
                        : undefined
                    }
                    extra={extra}
                  >
                    {f.kind === 'number' ? (
                      <InputNumber style={{ width: '100%' }} />
                    ) : f.kind === 'select' ? (
                      <Select options={f.options ?? []} style={{ width: '100%' }} />
                    ) : (
                      <Input
                        placeholder={f.name === 'baseUrl' ? 'https://' : undefined}
                        style={
                          f.name === 'baseUrl' ||
                          f.name === 'code' ||
                          f.name === 'secretRef'
                            ? { fontFamily: 'var(--ds-mono)' }
                            : undefined
                        }
                      />
                    )}
                  </Form.Item>
                )}
              </div>
            );
          })}
        </div>
      </Form>
    </Modal>
  );
}

/* ---------------- Operation Drawer ---------------- */

function OperationDrawer({
  source,
  userId,
  methods,
  onClose,
  onSaved,
}: {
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

  // Same save payload as original
  async function save(v: Values) {
    setBusy(true);
    setError('');
    try {
      const outputs = ((v.outputs ?? []) as Values[]).map(row => ({
        ...row,
        maskedPatternId: row.isMasked ? row.maskedPatternId : 0,
      }));

      await request('POST', endpoints.sources.saveOperation, {
        ...v,
        outputs,
        id: 0,
        dataSourceId: source.id,
        userId,
      });

      await onSaved();
      message.success('Operation saved');
      onClose();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Drawer
      open
      width="min(790px, 100vw)"
      title={`Add operation · ${String(source.name)}`}
      onClose={() => !busy && onClose()}
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            type="primary"
            icon={<SaveOutlined />}
            loading={busy}
            onClick={() => form.submit()}
          >
            Save
          </Button>
        </div>
      }
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{ timeoutMs: 30000, cacheSeconds: 0, inputs: [], outputs: [] }}
        onFinish={save}
      >
        {/* OPERATION */}
        <div className="ds-drawer-section">
          <div className="ds-drawer-section-title">OPERATION</div>

          <Form.Item name="name" label="Name" rules={[{ required: true }]}>
            <Input placeholder="Customer by CNIC" />
          </Form.Item>

          <div className="ds-path-row">
            <Form.Item name="httpMethod" label="Method" rules={[{ required: true }]}>
              {methods.length ? (
                <Select options={methods} style={{ width: '100%' }} />
              ) : (
                <InputNumber style={{ width: '100%' }} placeholder="Verified method ID" />
              )}
            </Form.Item>

            <Form.Item
              name="pathTemplate"
              label="Path"
              rules={[{ required: true }]}
              extra={
                <span className="ds-extra-text">
                  Each {'{placeholder}'} becomes an input. Other inputs go in the query
                  (GET) or the body.
                </span>
              }
            >
              <Input
                placeholder="/customers/{customerId}"
                style={{ fontFamily: 'var(--ds-mono)' }}
              />
            </Form.Item>
          </div>

          <div className="ds-three-col">
            <Form.Item name="code" label="Code" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
            <Form.Item name="timeoutMs" label="Timeout (ms)" rules={[{ required: true }]}>
              <InputNumber min={1} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="cacheSeconds" label="Cache (s)" rules={[{ required: true }]}>
              <InputNumber min={0} style={{ width: '100%' }} />
            </Form.Item>
          </div>
        </div>

        {/* INPUTS */}
        <div className="ds-drawer-section">
          <div className="ds-drawer-section-title">INPUTS</div>

          <Form.List name="inputs">
            {(fields, { add, remove }) => (
              <>
                <div className="ds-mini-table">
                  <div className="ds-mini-head ds-inputs-cols">
                    <span>Name</span>
                    <span>Field type</span>
                    <span>Required</span>
                    <span>Location ID</span>
                    <span>Default</span>
                    <span>Sort</span>
                    <span />
                  </div>

                  {!fields.length && (
                    <div className="ds-mini-empty">
                      No inputs. Add {'{placeholders}'} to the path, or add one here.
                    </div>
                  )}

                  {fields.map(f => (
                    <div className="ds-mini-row ds-inputs-cols" key={f.key}>
                      <Form.Item name={[f.name, 'id']} hidden>
                        <InputNumber />
                      </Form.Item>

                      <Form.Item
                        name={[f.name, 'name']}
                        rules={[{ required: true }]}
                        style={{ margin: 0 }}
                      >
                        <Input size="small" />
                      </Form.Item>

                      <Form.Item
                        name={[f.name, 'fieldTypeId']}
                        rules={[{ required: true }]}
                        style={{ margin: 0 }}
                      >
                        <FieldTypeSelect />
                      </Form.Item>

                      <Form.Item
                        name={[f.name, 'isRequired']}
                        valuePropName="checked"
                        style={{ margin: 0 }}
                      >
                        <Switch size="small" />
                      </Form.Item>

                      <Form.Item
                        name={[f.name, 'parameterLocation']}
                        rules={[{ required: true }]}
                        style={{ margin: 0 }}
                      >
                        <InputNumber size="small" style={{ width: '100%' }} />
                      </Form.Item>

                      <Form.Item
                        name={[f.name, 'defaultValue']}
                        style={{ margin: 0 }}
                      >
                        <Input size="small" />
                      </Form.Item>

                      <Form.Item
                        name={[f.name, 'sortOrder']}
                        style={{ margin: 0 }}
                      >
                        <InputNumber size="small" min={1} style={{ width: '100%' }} />
                      </Form.Item>

                      <Button
                        danger
                        type="text"
                        size="small"
                        icon={<DeleteOutlined />}
                        onClick={() => remove(f.name)}
                      />
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  className="ds-panel-link"
                  style={{ marginTop: 10 }}
                  onClick={() =>
                    add({
                      id: 0,
                      isRequired: true,
                      sortOrder: fields.length + 1,
                      defaultValue: '',
                    })
                  }
                >
                  <PlusOutlined /> Add input
                </button>
              </>
            )}
          </Form.List>
        </div>

        {/* RESPONSE MAPPING */}
        <div className="ds-drawer-section">
          <div className="ds-drawer-section-title">RESPONSE MAPPING</div>

          <Form.List name="outputs">
            {(fields, { add, remove }) => (
              <>
                <div className="ds-mini-table">
                  <div className="ds-mini-head ds-outputs-cols">
                    <span>Response path</span>
                    <span>Output name</span>
                    <span>Type ID</span>
                    <span>Mask</span>
                    <span>Sort</span>
                    <span />
                  </div>

                  {!fields.length && (
                    <div className="ds-mini-empty">
                      Nothing mapped yet. Forms only see the values mapped here.
                    </div>
                  )}

                  {fields.map(f => (
                    <div className="ds-mini-row ds-outputs-cols" key={f.key}>
                      <Form.Item name={[f.name, 'id']} hidden>
                        <InputNumber />
                      </Form.Item>

                      <Form.Item
                        name={[f.name, 'responsePath']}
                        rules={[{ required: true }]}
                        style={{ margin: 0 }}
                      >
                        <Input size="small" placeholder="data.name" />
                      </Form.Item>

                      <Form.Item
                        name={[f.name, 'outputName']}
                        rules={[{ required: true }]}
                        style={{ margin: 0 }}
                      >
                        <Input size="small" />
                      </Form.Item>

                      <Form.Item
                        name={[f.name, 'dataTypeId']}
                        rules={[{ required: true }]}
                        style={{ margin: 0 }}
                      >
                        <InputNumber size="small" style={{ width: '100%' }} />
                      </Form.Item>

                      <Form.Item
                        name={[f.name, 'isMasked']}
                        valuePropName="checked"
                        style={{ margin: 0 }}
                      >
                        <Switch size="small" />
                      </Form.Item>

                      <Form.Item
                        name={[f.name, 'sortOrder']}
                        style={{ margin: 0 }}
                      >
                        <InputNumber size="small" min={1} style={{ width: '100%' }} />
                      </Form.Item>

                      <Button
                        danger
                        type="text"
                        size="small"
                        icon={<DeleteOutlined />}
                        onClick={() => remove(f.name)}
                      />

                      <div style={{ gridColumn: '1 / -1' }}>
                        <Form.Item noStyle shouldUpdate>
                          {({ getFieldValue }) =>
                            getFieldValue(['outputs', f.name, 'isMasked']) ? (
                              <div
                                style={{
                                  display: 'flex',
                                  gap: 8,
                                  alignItems: 'center',
                                  marginTop: 4,
                                }}
                              >
                                <Form.Item
                                  name={[f.name, 'maskedPatternId']}
                                  rules={[
                                    {
                                      required: true,
                                      validator: (_, v) =>
                                        v > 0
                                          ? Promise.resolve()
                                          : Promise.reject(
                                              new Error('Choose a masking field type'),
                                            ),
                                    },
                                  ]}
                                  style={{ margin: 0, flex: 1 }}
                                >
                                  <FieldTypeSelect />
                                </Form.Item>

                                <Form.Item noStyle shouldUpdate>
                                  {({ getFieldValue: gf }) =>
                                    gf(['outputs', f.name, 'maskedPatternId']) ? (
                                      <OutputMaskPreview
                                        key={gf(['outputs', f.name, 'maskedPatternId'])}
                                        fieldTypeId={gf(['outputs', f.name, 'maskedPatternId'])}
                                      />
                                    ) : null
                                  }
                                </Form.Item>
                              </div>
                            ) : null
                          }
                        </Form.Item>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  className="ds-panel-link"
                  style={{ marginTop: 10 }}
                  onClick={() =>
                    add({
                      id: 0,
                      isMasked: false,
                      maskedPatternId: 0,
                      sortOrder: fields.length + 1,
                    })
                  }
                >
                  <PlusOutlined /> Add mapping
                </button>
              </>
            )}
          </Form.List>
        </div>

        <p className="ds-helper">
          Field and mask types come from Field Types. Confirm that maskedPatternId
          references a FieldType ID; parameter location and data type IDs must be verified.
        </p>

        {error && <Alert type="error" message={error} />}
      </Form>
    </Drawer>
  );
}

/* ---------------- Call Logs Modal ---------------- */

function CallLogs({
  source,
  userId,
  onClose,
}: {
  source: Row;
  userId: number;
  onClose: () => void;
}) {
  const [successful, setSuccessful] = useState(true);
  const logs = useRows(
    endpoints.sources.logs,
    { DataSourceId: source.id, IsSuccess: successful },
    'GET',
  );
  const [record, setRecord] = useState(false);
  const { message } = App.useApp();

  return (
    <>
      <Modal
        open
        width={900}
        title={`Call logs · ${String(source.name)}`}
        onCancel={onClose}
        footer={<Button onClick={onClose}>Close</Button>}
      >
        <div className="ds-toolbar">
          <Select
            value={successful ? 'success' : 'failure'}
            onChange={v => setSuccessful(v === 'success')}
            style={{ width: 180 }}
            options={[
              { label: 'Successful calls', value: 'success' },
              { label: 'Failed calls', value: 'failure' },
            ]}
          />
          <Button onClick={() => setRecord(true)}>Record supplied call log</Button>
        </div>

        {logs.error && <Alert type="error" message={logs.error} />}

        <Table<Row>
          rowKey="id"
          size="small"
          loading={logs.loading}
          dataSource={logs.rows}
          scroll={{ x: 700 }}
          columns={[
            { title: 'Operation ID', dataIndex: 'operationId' },
            { title: 'HTTP status', dataIndex: 'statusCode' },
            { title: 'Latency (ms)', dataIndex: 'latencyMs' },
            { title: 'Request', dataIndex: 'requestSummary' },
            { title: 'Response', dataIndex: 'responseSummary' },
            { title: 'Error', dataIndex: 'error' },
          ]}
        />
      </Modal>

      {record && (
        <FormModal
          title="Record call log (manual metadata only)"
          initial={{ requestSummary: '', responseSummary: '', error: '' }}
          fields={[
            num('projectId', 'Project ID'),
            num('operationId', 'Operation ID'),
            num('callType', 'Call type'),
            num('statusCode', 'Status code'),
            num('latencyMs', 'Latency (ms)'),
            bool('isSuccess', 'Successful'),
            text('requestSummary', 'Request summary', false),
            text('responseSummary', 'Response summary', false),
            text('error', 'Error', false),
          ]}
          onClose={() => setRecord(false)}
          onSave={async v => {
            await request('POST', endpoints.sources.saveLog, {
              ...v,
              dataSourceId: source.id,
              runAsUserId: userId,
              userId,
            });
            await logs.reload();
            message.success('Log saved');
          }}
        />
      )}
    </>
  );
}

/* ---------------- Mask preview (unchanged logic) ---------------- */

function OutputMaskPreview({ fieldTypeId }: { fieldTypeId: number }) {
  const [value, setValue] = useState('');
  return (
    <div className="note-strip">
      <p className="helper-text">
        Test masking with a non-sensitive value (not sent to backend).
      </p>
      <Input.Password
        value={value}
        visibilityToggle={false}
        autoComplete="off"
        onChange={e => setValue(e.target.value)}
        placeholder="Test value"
      />
      <ConfiguredMaskedValue value={value} fieldTypeId={fieldTypeId} />
    </div>
  );
}