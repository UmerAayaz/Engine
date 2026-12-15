{
  "id": 0, 
  "userId": 1,
  "name": "New Calendar",
  "timeZone": "Asia/Karachi",
  "workStart": "10:00:00",
  "workEnd": "18:00:00",
  "daysId": "mon-sat",
  "isDefault": false,
  
  "isRamadan": true,
  "ramadanStart": "10:00:00",
  "ramadanEnd": "15:00:00",
  "ramadanStartDate": "2026-02-18",
  "ramadanEndDate": "2026-03-19"
}




import { useState } from 'react';
import {
  Alert,
  App,
  Button,
  Calendar,
  DatePicker,
  Empty,
  Form,
  Input,
  Modal,
  Popconfirm,
  Space,
  Tag,
  Tooltip,
} from 'antd';

import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  LeftOutlined,
  RightOutlined,
} from '@ant-design/icons';

import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';

import { endpoints } from '../../api/endpoints';
import { PageHeader, Panel, FormModal } from '../../components/UI';
import { RecordList } from '../../components/RecordList';
import { useRows } from '../../api/useRows';
import { request, errorText } from '../../api/httpClient';
import type { Row, Values } from '../../api/httpClient';
import { calendars } from '../config';

import './CalendarsPage.css';

export default function CalendarsPage({
  userId,
}: {
  userId: number;
}) {
  const data = useRows(endpoints.calendars.list);
  const holidays = useRows(endpoints.calendars.holidays);

  const [picked, setPicked] = useState<number>();

  const current =
    data.rows.find((r) => r.id === picked) ?? data.rows[0];

  const [editing, setEditing] = useState<Values | null>(null);

  const [holiday, setHoliday] = useState<{
    id: number;
    calendarId: number;
    name: string;
    date: Dayjs;
  } | null>(null);

  const [busy, setBusy] = useState(false);
  const [month, setMonth] = useState(dayjs());

  const { message } = App.useApp();

  const events = holidays.rows.filter(
    (r) => Number(r.calendarId) === current?.id
  );

  function add(date = dayjs()) {
    if (current) {
      setHoliday({
        id: 0,
        calendarId: current.id,
        name: '',
        date,
      });
    }
  }

  async function edit() {
    if (!current) return;

    try {
      const r = await request<Row>(
        'GET',
        endpoints.calendars.detail,
        { id: current.id }
      );

      setEditing({ ...r });
    } catch (e) {
      message.error(errorText(e));
    }
  }

  async function remove(path: string, values: Values) {
    try {
      await request('POST', path, {
        ...values,
        userId,
      });

      await data.reload();
      await holidays.reload();

      message.success('Removed');
    } catch (e) {
      message.error(errorText(e));
    }
  }

  function changeMonth(direction: number) {
    setMonth((prev) => prev.add(direction, 'month'));
  }

  function openHoliday(date: Dayjs) {
    if (!current) return;

    const existing = events.find((r) =>
      dayjs(String(r.holidayDate)).isSame(date, 'day')
    );

    if (existing) {
      setHoliday({
        id: Number(existing.id),
        calendarId: current.id,
        name: String(existing.name),
        date,
      });
    } else {
      add(date);
    }
  }

  return (
    <div className="calendar-page">
      <div className="stack">

        {/* PAGE HEADER */}

        <PageHeader
          title="Business calendars"
          description="Working days, hours and holidays used by projects for SLA and due date calculations."
          actions={
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() =>
                setEditing({
                  id: 0,
                  ...calendars.defaults,
                })
              }
            >
              New calendar
            </Button>
          }
        />

        {/* MAIN LAYOUT */}

        <div className="split-layout">

          {/* LEFT SIDEBAR */}

          <div className="split-side">
            <RecordList
              title="CALENDARS"
              {...data}
              selected={current?.id}
              onSelect={setPicked}
              onNew={() =>
                setEditing({
                  id: 0,
                  ...calendars.defaults,
                })
              }
              subtitle={(r) =>
                `${r.timeZone ?? '—'}${
                  r.isDefault ? ' · Default' : ''
                }`
              }
            />
          </div>

          {/* RIGHT CONTENT */}

          <div className="split-main">

            {current ? (
              <>

                {/* CALENDAR HEADER */}

                <div className="calendar-header-row">

                  <div className="calendar-heading-info">
                    <h2 className="calendar-title">
                      {String(current.name)}
                    </h2>

                    <div className="calendar-meta">
                      {current.timeZone && (
                        <span className="chip">
                          Time zone: {String(current.timeZone)}
                        </span>
                      )}

                      {Boolean(current.isDefault) && (
                        <Tag color="green">Default</Tag>
                      )}
                    </div>
                  </div>

                  <div className="calendar-actions">

                    <Tooltip title="Edit calendar">
                      <Button
                        icon={<EditOutlined />}
                        onClick={() => void edit()}
                      />
                    </Tooltip>

                    <Popconfirm
                      title="Delete this calendar?"
                      description="Are you sure you want to delete this calendar?"
                      okText="Delete"
                      cancelText="Cancel"
                      okButtonProps={{ danger: true }}
                      onConfirm={() =>
                        remove(
                          endpoints.calendars.remove,
                          { id: current.id }
                        )
                      }
                    >
                      <Tooltip title="Delete calendar">
                        <Button
                          danger
                          icon={<DeleteOutlined />}
                        />
                      </Tooltip>
                    </Popconfirm>

                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      onClick={() => add()}
                    >
                      Add holiday
                    </Button>

                  </div>
                </div>

                {/* CALENDAR INFORMATION */}

                <div className="calendar-info-grid">

                  <div className="calendar-info-card">
                    <span className="small-title">
                      TIMEZONE
                    </span>

                    <strong>
                      {String(current.timeZone ?? '—')}
                    </strong>
                  </div>

                  <div className="calendar-info-card">
                    <span className="small-title">
                      WORKING HOURS
                    </span>

                    <strong>
                      {String(current.workStart ?? '—')}
                      {' – '}
                      {String(current.workEnd ?? '—')}
                    </strong>
                  </div>

                  <div className="calendar-info-card">
                    <span className="small-title">
                      TOTAL HOLIDAYS
                    </span>

                    <strong>
                      {events.length} days
                    </strong>
                  </div>

                  <div className="calendar-info-card">
                    <span className="small-title">
                      WORKING DAYS ID
                    </span>

                    <strong>
                      {String(current.daysId ?? '—')}
                    </strong>
                  </div>

                </div>

                {/* HOLIDAYS PANEL */}

                <div className="panel">

                  <div className="panel-header holiday-panel-header">

                    <div>
                      Holidays

                      <span className="holiday-count">
                        {events.length}
                      </span>
                    </div>

                    <Button
                      size="small"
                      type="primary"
                      ghost
                      icon={<PlusOutlined />}
                      onClick={() => add()}
                    >
                      Add holiday
                    </Button>

                  </div>

                  <div className="panel-body">

                    {holidays.error && (
                      <Alert
                        type="error"
                        message={holidays.error}
                        showIcon
                        style={{ marginBottom: 16 }}
                      />
                    )}

                    {!events.length ? (
                      <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description={
                          holidays.loading
                            ? 'Loading holidays...'
                            : 'No holidays for this calendar'
                        }
                      />
                    ) : (

                      <div className="holiday-list">

                        {events.map((h) => (
                          <div
                            className="holiday-row"
                            key={h.id}
                          >

                            <div className="holiday-info">

                              <div className="holiday-icon">
                                <span>
                                  {dayjs(
                                    String(h.holidayDate)
                                  ).format('DD')}
                                </span>

                                <small>
                                  {dayjs(
                                    String(h.holidayDate)
                                  ).format('MMM')}
                                </small>
                              </div>

                              <div>
                                <strong>
                                  {String(h.name)}
                                </strong>

                                <div className="helper-text">
                                  {dayjs(
                                    String(h.holidayDate)
                                  ).format('dddd, DD MMMM YYYY')}
                                </div>
                              </div>

                            </div>

                            <Space>

                              <Tooltip title="Edit holiday">
                                <Button
                                  size="small"
                                  icon={<EditOutlined />}
                                  onClick={() =>
                                    setHoliday({
                                      id: Number(h.id),
                                      calendarId: current.id,
                                      name: String(h.name),
                                      date: dayjs(
                                        String(h.holidayDate)
                                      ),
                                    })
                                  }
                                />
                              </Tooltip>

                              <Popconfirm
                                title="Remove this holiday?"
                                onConfirm={() =>
                                  remove(
                                    endpoints.calendars.removeHoliday,
                                    {
                                      id: h.id,
                                      calendarId: current.id,
                                    }
                                  )
                                }
                              >
                                <Tooltip title="Delete holiday">
                                  <Button
                                    size="small"
                                    danger
                                    icon={<DeleteOutlined />}
                                  />
                                </Tooltip>
                              </Popconfirm>

                            </Space>

                          </div>
                        ))}

                      </div>
                    )}

                  </div>
                </div>

                {/* MONTHLY CALENDAR */}

                <div className="panel">

                  <div className="panel-header">
                    Monthly calendar
                    <span className="panel-header-num">
                      Click a date to add or edit a holiday
                    </span>
                  </div>

                  <div className="panel-body">

                    <div className="month-nav">

                      <Button
                        type="text"
                        icon={<LeftOutlined />}
                        onClick={() => changeMonth(-1)}
                      />

                      <span className="month-title">
                        {month.format('MMMM YYYY')}
                      </span>

                      <Button
                        type="text"
                        icon={<RightOutlined />}
                        onClick={() => changeMonth(1)}
                      />

                    </div>

                    <div className="business-calendar">

                      <Calendar
                        fullscreen={false}
                        value={month}
                        onPanelChange={setMonth}
                        onSelect={(date, info) => {
                          setMonth(date);

                          if (info.source !== 'date') {
                            return;
                          }

                          openHoliday(date);
                        }}
                        cellRender={(date, info) => {

                          if (info.type !== 'date') {
                            return null;
                          }

                          const h = events.find((r) =>
                            dayjs(
                              String(r.holidayDate)
                            ).isSame(date, 'day')
                          );

                          return (
                            <div
                              className={`business-calendar-cell ${
                                h ? 'holiday' : ''
                              }`}
                            >
                              {h && (
                                <span className="business-calendar-marker">
                                  {String(h.name)}
                                </span>
                              )}
                            </div>
                          );
                        }}
                      />

                    </div>

                    <div className="calendar-legend">
                      <span className="legend-dot" />
                      Holiday
                    </div>

                  </div>
                </div>

                {/* INFORMATION NOTE */}

                <div className="note-box">
                  SLA clocks count only working time on this
                  calendar. Changes to holidays can affect due
                  date calculations in linked projects.
                </div>

              </>
            ) : (

              <Panel title="Calendar details">
                <Empty description="Select or create a calendar">
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() =>
                      setEditing({
                        id: 0,
                        ...calendars.defaults,
                      })
                    }
                  >
                    Create calendar
                  </Button>
                </Empty>
              </Panel>

            )}

          </div>
        </div>
      </div>

      {/* CREATE / EDIT CALENDAR MODAL */}

      {editing && (
        <FormModal
          title={
            editing.id
              ? 'Edit business calendar'
              : 'Create business calendar'
          }
          fields={calendars.fields!}
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={async (v) => {

            const payload: Values = {
              id: v.id ?? 0,
              userId,
            };

            for (const f of calendars.fields!) {
              payload[f.name] = v[f.name];
            }

            await request(
              'POST',
              endpoints.calendars.save,
              payload
            );

            await data.reload();
          }}
        />
      )}

      {/* ADD / EDIT HOLIDAY MODAL */}

      {holiday && (
        <Modal
          open
          title={
            holiday.id
              ? 'Edit holiday'
              : 'Add holiday'
          }
          okText="Save holiday"
          confirmLoading={busy}
          onCancel={() => !busy && setHoliday(null)}
          onOk={async () => {

            if (!holiday.name.trim()) {
              message.error('Enter holiday name');
              return;
            }

            setBusy(true);

            try {

              await request(
                'POST',
                endpoints.calendars.saveHoliday,
                {
                  id: holiday.id,
                  calendarId: holiday.calendarId,
                  userId,
                  name: holiday.name,
                  holidayDate:
                    holiday.date.format('YYYY-MM-DD') +
                    'T00:00:00',
                }
              );

              setHoliday(null);

              await holidays.reload();

              message.success('Holiday saved');

            } catch (e) {
              message.error(errorText(e));
            } finally {
              setBusy(false);
            }
          }}
        >

          <Form layout="vertical">

            <Form.Item
              label="Holiday name"
              required
            >
              <Input
                placeholder="Enter holiday name"
                value={holiday.name}
                onChange={(e) =>
                  setHoliday({
                    ...holiday,
                    name: e.target.value,
                  })
                }
              />
            </Form.Item>

            <Form.Item
              label="Holiday date"
              required
            >
              <DatePicker
                style={{ width: '100%' }}
                value={holiday.date}
                allowClear={false}
                onChange={(v) =>
                  v &&
                  setHoliday({
                    ...holiday,
                    date: v,
                  })
                }
              />
            </Form.Item>

          </Form>

        </Modal>
      )}

    </div>
  );
}














import { endpoints } from '../../api/endpoints';
import { request } from '../../api/httpClient';
import type { Row, Values } from '../../api/httpClient';

// ============================================
// ERROR HANDLING
// ============================================

export function apiErrorText(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return 'Unexpected error.';
}

// ============================================
// CALENDARS
// ============================================

// GET ALL CALENDARS
export async function getCalendars(): Promise<Row[]> {
  return request<Row[]>(
    'GET',
    endpoints.calendars.list
  );
}

// GET CALENDAR BY ID
export async function getCalendar(id: number): Promise<Row> {
  return request<Row>(
    'GET',
    endpoints.calendars.detail,
    { id }
  );
}

// SAVE / UPDATE CALENDAR
export async function saveBusinessCalendar(
  data: Values
): Promise<unknown> {
  return request<unknown>(
    'POST',
    endpoints.calendars.save,
    data
  );
}

// DELETE CALENDAR
export async function removeBusinessCalendar(
  id: number,
  userId: number
): Promise<unknown> {
  return request<unknown>(
    'POST',
    endpoints.calendars.remove,
    {
      id,
      userId,
    }
  );
}

// ============================================
// HOLIDAYS
// ============================================

// GET ALL HOLIDAYS
export async function getHolidays(): Promise<Row[]> {
  return request<Row[]>(
    'GET',
    endpoints.calendars.holidays
  );
}

// SAVE / UPDATE HOLIDAY
export async function saveHoliday(
  data: Values
): Promise<unknown> {
  return request<unknown>(
    'POST',
    endpoints.calendars.saveHoliday,
    data
  );
}

// DELETE HOLIDAY
export async function removeHoliday(
  id: number,
  calendarId: number
): Promise<unknown> {
  return request<unknown>(
    'POST',
    endpoints.calendars.removeHoliday,
    {
      id,
      calendarId,
    }
  );
}
























api/httpClient.ts
export async function request<T>(...): Promise<T> {
  // ... validation ...
  
  try {
    const response = await client.request<ApiResponse<T>>({ ... });
    
    if (!response.data || typeof response.data.isSuccess !== 'boolean') {
      throw new Error('Unexpected API response format.');
    }
    if (!response.data.isSuccess) {
      throw new Error(response.data.message || 'Request failed.');
    }
    return response.data.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message = error.response?.data?.message || error.message;
      throw new Error(message);
    }
    throw error;
  }
}



CalendarsPage.tsx
// ADD THIS FUNCTION
async function saveHoliday() {
  if (!holiday) return;
  
  if (!holiday.name.trim()) {
    message.error('Enter holiday name');
    return;
  }

  setBusy(true);
  try {
    await request('POST', endpoints.calendars.saveHoliday, {
      id: holiday.id,
      calendarId: holiday.calendarId,
      userId,
      name: holiday.name,
      holidayDate: holiday.date.format('YYYY-MM-DD') + 'T00:00:00',
    });

    setHoliday(null);
    await holidays.reload();
    message.success('Holiday saved');
  } catch (e) {
    message.error(errorText(e));  // Shows "A holiday already exists..."
  } finally {
    setBusy(false);
  }
}





// BEFORE: onOk={async () => { ... }}  (inline)
// AFTER:
<Modal
  open={!!holiday}
  onOk={saveHoliday}  // Use the extracted function
  // ... rest same
>
>

















import { useState } from 'react';
import {
  Alert, App, Button, Empty, Form, Input, InputNumber, Modal, Popconfirm,
  Select, Space, Switch, Table, Tag, Drawer, Descriptions
} from 'antd';
import {
  DeleteOutlined, EditOutlined, PlusOutlined, SaveOutlined,
  PlayCircleOutlined, ApiOutlined, CloseOutlined
} from '@ant-design/icons';
import { PageHeader, Panel, FormModal } from '../../components/UI';
import { RecordList } from '../../components/RecordList';
import { useRows } from '../../api/useRows';
import { request, errorText } from '../../api/httpClient';
import type { Row, Values } from '../../api/httpClient';
import { sources, num, text, bool } from '../config';
import { FieldTypeSelect } from '../field-types/FieldTypeSelect';
import { ConfiguredMaskedValue } from '../field-types/ConfiguredMaskedValue';

type Option = { label: string; value: number; };

function options(rows: Row[], code: string, items: Row[], listId: number): Option[] {
  return rows.some(r => String(r.code).toLowerCase() === code && r.id === listId)
    ? items.map(r => ({ label: String(r.name), value: r.id }))
    : [];
}

export default function SourcesPage({ userId }: { userId: number; }) {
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
  const [operation, setOperation] = useState<Row | null>(null); // For Add new
  const [viewingOperation, setViewingOperation] = useState<Row | null>(null); // For View/Edit existing
  const [logsSource, setLogsSource] = useState<Row | null>(null);
  
  const { message } = App.useApp();
  
  const sourceOptions = options(lists.rows, 'sourcetype', types.rows, typeId);
  const authOptions = [
    { label: 'None', value: 0 },
    ...options(lists.rows, 'auth-type', auth.rows, authId).filter(x => x.value !== 0)
  ];

  async function edit() {
    if (!current) return;
    try {
      const detail = await request<Row>('GET', endpoints.sources.detail, { id: current.id });
      setEditing({ ...detail });
    } catch (e) {
      message.error(errorText(e));
    }
  }

  // Mock operations data - replace with actual API call when available
  // For now, using empty array. When you have the API, fetch operations for current source
  const sourceOperations: Row[] = []; // TODO: Replace with actual fetch

  const operationsColumns = [
    { 
      title: 'Operation', 
      dataIndex: 'name', 
      key: 'name',
      render: (name: string, record: Row) => (
        <a onClick={() => setViewingOperation(record)}>{name}</a>
      )
    },
    { 
      title: 'Call', 
      dataIndex: 'call', 
      key: 'call', 
      render: (_: unknown, r: Row) => (
        <code>{String(r.httpMethod)} {String(r.pathTemplate)}</code>
      )
    },
    { 
      title: 'Inputs', 
      dataIndex: 'inputs', 
      key: 'inputs', 
      render: (inputs: string[]) => (
        <Space wrap>{inputs?.map((i, idx) => <Tag key={idx}>{i}</Tag>)}</Space>
      )
    },
    { title: 'Used by', dataIndex: 'usedBy', key: 'usedBy' },
    { 
      title: 'Actions', 
      key: 'actions',
      render: (_: unknown, record: Row) => (
        <Space>
          <Button 
            size="small" 
            icon={<EditOutlined />} 
            onClick={() => setViewingOperation(record)}
          />
          <Popconfirm title="Delete operation?">
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      )
    }
  ];

  return <>
    <PageHeader 
      title="Data sources" 
      description="Register external API connections and configure request inputs and response mappings." 
      actions={
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing({ id: 0, ...sources.defaults })}>
          New data source
        </Button>
      } 
    />

    <div className="case-type-layout management-split">
      <RecordList 
        title="DATA SOURCES" 
        {...data} 
        selected={current?.id} 
        onSelect={setPicked} 
        onNew={() => setEditing({ id: 0, ...sources.defaults })} 
        subtitle={r => `${r.sourceTypeName || 'Source type ' + r.sourceType} · ${r.authTypeName || 'Auth ' + r.authType}`} 
      />

      <div className="case-type-main">
        {current ? <>
          {/* Header */}
          <div className="case-type-toolbar" style={{ marginBottom: 24 }}>
            <div>
              <h2>{String(current.name)}</h2>
              <Space>
                <Tag color={current.healthStatusName === 'Connected' ? 'success' : 'default'}>
                  {String(current.healthStatusName ?? 'Unknown')}
                </Tag>
                <span className="helper-text">Last call {String(current.lastCallAt ?? 'No calls recorded')}</span>
              </Space>
            </div>
            <Space wrap>
              <Button icon={<EditOutlined />} onClick={() => void edit()}>Edit source</Button>
              <Popconfirm 
                title="Delete this data source?" 
                onConfirm={async () => {
                  try {
                    await request('POST', endpoints.sources.remove, { id: current.id, userId });
                    await data.reload();
                    message.success('Data source deleted');
                  } catch (e) {
                    message.error(errorText(e));
                  }
                }}
              >
                <Button danger icon={<DeleteOutlined />} />
              </Popconfirm>
            </Space>
          </div>

          {/* Connection Info - Section 1 */}
          <section className="case-type-section" style={{ marginBottom: 24 }}>
            <div style={{ 
              background: '#fff', 
              padding: 24, 
              borderRadius: 8,
              border: '1px solid #f0f0f0'
            }}>
              <div style={{ 
                display: 'inline-block', 
                background: '#ff4d4f', 
                color: '#fff', 
                width: 24, 
                height: 24, 
                borderRadius: '50%',
                textAlign: 'center',
                lineHeight: '24px',
                marginBottom: 16,
                fontWeight: 'bold'
              }}>1</div>
              <h3 style={{ marginTop: 0, marginBottom: 16 }}>CONNECTION</h3>
              
              <div className="two-column" style={{ gap: 32 }}>
                <div>
                  <span className="small-title">TYPE</span>
                  <div>REST API</div>
                </div>
                <div>
                  <span className="small-title">BASE ADDRESS</span>
                  <div style={{ overflowWrap: 'anywhere' }}>{String(current.baseUrl ?? 'Not configured')}</div>
                </div>
                <div>
                  <span className="small-title">SIGN-IN</span>
                  <div>{String(current.authTypeName ?? current.authType ?? '—')}</div>
                </div>
                <div>
                  <span className="small-title">SECRET</span>
                  <div>Stored in key vault</div>
                </div>
              </div>
            </div>
          </section>

          {/* Operations - Section 2 */}
          <section className="case-type-section" style={{ marginBottom: 24 }}>
            <div style={{ 
              background: '#fff', 
              padding: 24, 
              borderRadius: 8,
              border: '1px solid #f0f0f0'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <div>
                  <div style={{ 
                    display: 'inline-block', 
                    background: '#ff4d4f', 
                    color: '#fff', 
                    width: 24, 
                    height: 24, 
                    borderRadius: '50%',
                    textAlign: 'center',
                    lineHeight: '24px',
                    marginRight: 8,
                    fontWeight: 'bold'
                  }}>2</div>
                  <span style={{ fontWeight: 600 }}>OPERATIONS</span>
                </div>
                <Button 
                  type="primary" 
                  icon={<PlusOutlined />} 
                  onClick={() => setOperation(current)}
                >
                  Add operation
                </Button>
              </div>

              <Table<Row> 
                rowKey="id" 
                dataSource={sourceOperations}
                columns={operationsColumns}
                pagination={false}
                locale={{ emptyText: 'No operations configured' }}
              />
            </div>
          </section>

          {/* Test - Section 3 */}
          <section className="case-type-section">
            <div style={{ 
              background: '#fff', 
              padding: 24, 
              borderRadius: 8,
              border: '1px solid #f0f0f0'
            }}>
              <div style={{ 
                display: 'inline-block', 
                background: '#ff4d4f', 
                color: '#fff', 
                width: 24, 
                height: 24, 
                borderRadius: '50%',
                textAlign: 'center',
                lineHeight: '24px',
                marginBottom: 16,
                fontWeight: 'bold'
              }}>3</div>
              <h3 style={{ marginTop: 0, marginBottom: 16 }}>TEST</h3>
              
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', marginBottom: 8 }}>Try with sample input</label>
                <Input placeholder="Enter test value (e.g., CNIC number)" style={{ maxWidth: 400 }} />
              </div>
              
              <Button type="primary" danger icon={<PlayCircleOutlined />}>
                Run test
              </Button>
            </div>
          </section>

        </> : (
          <Panel>
            <Empty description="Select or create a data source" />
          </Panel>
        )}
      </div>
    </div>

    {/* Edit Source Modal */}
    {editing && (
      <FormModal 
        title={editing.id ? 'Edit data source' : 'New data source'} 
        initial={editing} 
        fields={sources.fields!.map(f => 
          f.name === 'sourceType' && sourceOptions.length 
            ? { ...f, kind: 'select' as const, options: sourceOptions } 
            : f.name === 'authType' && authOptions.length > 1 
              ? { ...f, kind: 'select' as const, options: authOptions } 
              : f
        )} 
        onClose={() => setEditing(null)} 
        onSave={async (v) => {
          const payload: Values = { id: v.id ?? 0, userId };
          for (const f of sources.fields!) payload[f.name] = v[f.name];
          try {
            await request('POST', endpoints.sources.save, payload);
            await data.reload();
            message.success('Data source saved');
            setEditing(null);
          } catch (e) {
            message.error(errorText(e));
          }
        }} 
      />
    )}

    {/* Add New Operation Modal */}
    {operation && (
      <OperationModal 
        source={operation} 
        userId={userId} 
        methods={methods.rows.map(r => ({ label: String(r.name), value: r.id }))} 
        onClose={() => setOperation(null)} 
        onSaved={data.reload} 
      />
    )}

    {/* View/Edit Existing Operation Modal - This opens when clicking an operation name */}
    {viewingOperation && (
      <OperationDetailModal
        operation={viewingOperation}
        source={current}
        onClose={() => setViewingOperation(null)}
        onSaved={data.reload}
      />
    )}

    {/* Call Logs Drawer */}
    {logsSource && (
      <CallLogs 
        source={logsSource} 
        userId={userId} 
        onClose={() => setLogsSource(null)} 
      />
    )}
  </>;
}

// Modal for Adding New Operation
function OperationModal({ source, userId, methods, onClose, onSaved }: {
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
      const outputs = ((v.outputs ?? []) as Values[]).map(row => ({
        ...row,
        maskedPatternId: row.isMasked ? row.maskedPatternId : 0
      }));
      await request('POST', endpoints.sources.saveOperation, {
        ...v, outputs, id: 0, dataSourceId: source.id, userId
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
    <Modal
      open
      width="min(790px, 100vw)"
      title={
        <Space>
          <ApiOutlined />
          <span>Add operation · {source.name}</span>
        </Space>
      }
      onCancel={() => !busy && onClose()}
      footer={
        <Space>
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="primary" icon={<SaveOutlined />} loading={busy} onClick={() => form.submit()}>
            Save operation
          </Button>
        </Space>
      }
    >
      <Form form={form} layout="vertical" initialValues={{ timeoutMs: 30000, cacheSeconds: 0, inputs: [], outputs: [] }} onFinish={save}>
        <div className="management-fields">
          <Form.Item name="name" label="Operation name" rules={[{ required: true }]}>
            <Input placeholder="e.g., Customer by CNIC" />
          </Form.Item>
          <Form.Item name="code" label="Code" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="httpMethod" label="HTTP method" rules={[{ required: true }]}>
            {methods.length ? <Select options={methods} placeholder="GET" /> : <InputNumber style={{ width: '100%' }} placeholder="Method ID" />}
          </Form.Item>
          <Form.Item name="pathTemplate" label="Path" rules={[{ required: true }]}>
            <Input placeholder="/customers?cnic={cnic}" />
          </Form.Item>
          <Form.Item name="timeoutMs" label="Timeout (ms)" rules={[{ required: true }]}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="cacheSeconds" label="Cache (seconds)" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
        </div>

        <section style={{ marginTop: 24 }}>
          <Form.List name="inputs">
            {(fields, { add, remove }) => <>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                <span className="small-title">INPUTS</span>
                <Button size="small" icon={<PlusOutlined />} onClick={() => add({ id: 0, isRequired: true, sortOrder: fields.length + 1, defaultValue: '' })}>
                  Add input
                </Button>
              </div>
              {!fields.length && <p className="helper-text">No inputs. Add {`{placeholders}`} to the path, or add one here.</p>}
              {fields.map(f => (
                <div key={f.key} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'flex-start' }}>
                  <Form.Item name={[f.name, 'id']} hidden><InputNumber /></Form.Item>
                  <Form.Item name={[f.name, 'name']} label="Name" rules={[{ required: true }]} style={{ flex: 1 }}>
                    <Input placeholder="cnic" />
                  </Form.Item>
                  <Form.Item name={[f.name, 'fieldTypeId']} label="Field type" rules={[{ required: true }]} style={{ flex: 1 }}>
                    <FieldTypeSelect />
                  </Form.Item>
                  <Form.Item name={[f.name, 'parameterLocation']} label="Location" rules={[{ required: true }]} style={{ flex: 1 }}>
                    <Select placeholder="Query" options={[{label: 'Query', value: 1}, {label: 'Path', value: 2}, {label: 'Body', value: 3}]} />
                  </Form.Item>
                  <Form.Item name={[f.name, 'isRequired']} label="Required" valuePropName="checked">
                    <Switch />
                  </Form.Item>
                  <Button danger type="text" icon={<DeleteOutlined />} onClick={() => remove(f.name)} style={{ marginTop: 30 }} />
                </div>
              ))}
            </>}
          </Form.List>
        </section>

        <section style={{ marginTop: 24 }}>
          <Form.List name="outputs">
            {(fields, { add, remove }) => <>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                <span className="small-title">RESPONSE MAPPING</span>
                <Button size="small" icon={<PlusOutlined />} onClick={() => add({ id: 0, isMasked: false, maskedPatternId: 0, sortOrder: fields.length + 1 })}>
                  Add mapping
                </Button>
              </div>
              {!fields.length && <p className="helper-text">Nothing mapped yet. Forms only see the values mapped here.</p>}
              {fields.map(f => (
                <div key={f.key} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <Form.Item name={[f.name, 'id']} hidden><InputNumber /></Form.Item>
                  <Form.Item name={[f.name, 'responsePath']} label="Response path" rules={[{ required: true }]} style={{ flex: 2, minWidth: 150 }}>
                    <Input placeholder="data.name" />
                  </Form.Item>
                  <Form.Item name={[f.name, 'outputName']} label="Output name" rules={[{ required: true }]} style={{ flex: 1, minWidth: 120 }}>
                    <Input />
                  </Form.Item>
                  <Form.Item name={[f.name, 'dataTypeId']} label="Data type" rules={[{ required: true }]} style={{ flex: 1, minWidth: 100 }}>
                    <InputNumber style={{ width: '100%' }} />
                  </Form.Item>
                  <Form.Item noStyle shouldUpdate>
                    {({ getFieldValue }) => getFieldValue(['outputs', f.name, 'isMasked']) ? (
                      <Form.Item 
                        name={[f.name, 'maskedPatternId']} 
                        label="Mask" 
                        rules={[{ required: true, validator: (_, v) => v > 0 ? Promise.resolve() : Promise.reject(new Error('Choose mask')) }]}
                        style={{ flex: 1, minWidth: 120 }}
                      >
                        <FieldTypeSelect />
                      </Form.Item>
                    ) : null}
                  </Form.Item>
                  <Form.Item name={[f.name, 'isMasked']} label="Masked" valuePropName="checked">
                    <Switch />
                  </Form.Item>
                  <Button danger type="text" icon={<DeleteOutlined />} onClick={() => remove(f.name)} style={{ marginTop: 30 }} />
                </div>
              ))}
            </>}
          </Form.List>
        </section>

        {error && <Alert type="error" message={error} styl
