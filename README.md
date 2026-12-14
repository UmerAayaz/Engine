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

