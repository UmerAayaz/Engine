import { useEffect, useMemo, useState } from 'react';
import { Alert, App, Button, Empty, Form, Popconfirm, Skeleton, Tag, Tooltip } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

import './CalendarsPage.css';
import type { Row } from '../../api/httpClient';
import {
  apiErrorText, getCalendars, getCalendar, saveBusinessCalendar,
  removeBusinessCalendar, getHolidays, saveHoliday, removeHoliday,
} from './calendarsApi';

import SidebarList from './SidebarList';
import WorkingHoursPanel from './WorkingHoursPanel';
import MonthGrid from './MonthGrid';
import { AddHolidayModal, NewCalendarModal } from './CalendarModals';
import { mapCalendar, mapHoliday, type CalendarView, type HolidayView } from './calendarHelpers';

// const toDateStr = (v: unknown): string => { // [RAMADAN FEATURE - COMMENTED OUT]
//   if (!v) return '';
//   if (dayjs.isDayjs(v)) return v.format('YYYY-MM-DD');
//   return String(v).slice(0, 10);
// };

export default function CalendarsPage({ userId }: { userId: number }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const formValues = Form.useWatch([], form);

  const [rows, setRows] = useState<Row[]>([]);
  const [holidayRows, setHolidayRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [picked, setPicked] = useState<number>();
  const [month, setMonth] = useState(dayjs());
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<Row | null>(null);
  const [isHolidayOpen, setIsHolidayOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function reloadCalendars() { setRows(await getCalendars()); }
  async function reloadHolidays() { setHolidayRows(await getHolidays()); }

  useEffect(() => {
    (async () => {
      setLoading(true);
      setLoadError(null);
      try {
        await Promise.all([reloadCalendars(), reloadHolidays()]);
      } catch (e) {
        setLoadError(apiErrorText(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const calendarsView = useMemo(() => rows.map(mapCalendar), [rows]);
  const currentRow = rows.find((r) => Number(r.id) === picked) ?? rows[0];
  const current = calendarsView.find((c) => c.id === Number(currentRow?.id)) ?? calendarsView[0];

  const events: HolidayView[] = useMemo(
    () => holidayRows.filter((r) => Number(r.calendarId) === current?.id).map(mapHoliday),
    [holidayRows, current?.id]
  );

  useEffect(() => {
    if (!current) return;
    form.setFieldsValue({
      workStart: current.workStart,
      workEnd: current.workEnd,
      daysId: current.daysId,
      timeZone: current.timeZone,
      
      // [RAMADAN FEATURE - COMMENTED OUT]
      // isRamadan: current.isRamadan,
      // ramadanStart: current.ramadanStart,
      // ramadanEnd: current.ramadanEnd,
      // ramadanStartDate: current.ramadanStartDate ? dayjs(current.ramadanStartDate) : null,
      // ramadanEndDate: current.ramadanEndDate ? dayjs(current.ramadanEndDate) : null,
    });
  }, [current?.id, form]);

  const isDirty = Boolean(formValues) && current !== undefined && (
    formValues.workStart !== current.workStart ||
    formValues.workEnd !== current.workEnd ||
    formValues.daysId !== current.daysId ||
    formValues.timeZone !== current.timeZone
    
    // [RAMADAN FEATURE - COMMENTED OUT]
    // || formValues.isRamadan !== current.isRamadan
    // || formValues.ramadanStart !== current.ramadanStart
    // || formValues.ramadanEnd !== current.ramadanEnd
    // || toDateStr(formValues.ramadanStartDate) !== current.ramadanStartDate
    // || toDateStr(formValues.ramadanEndDate) !== current.ramadanEndDate
  );

  async function handleAddHoliday(values: { date: dayjs.Dayjs; name: string }) {
    if (!current) return;
    setBusy(true);
    try {
      await saveHoliday({
        id: 0, calendarId: current.id, userId, name: values.name,
        holidayDate: values.date.format('YYYY-MM-DD') + 'T00:00:00',
      });
      await reloadHolidays();
      message.success('Holiday added');
      setIsHolidayOpen(false);
      setMonth(values.date);
    } catch (e) {
      message.error(apiErrorText(e));
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveHoliday(h: HolidayView) {
    if (!current) return;
    try {
      await removeHoliday(h.id, current.id);
      await reloadHolidays();
      message.success('Holiday removed');
    } catch (e) {
      message.error(apiErrorText(e));
    }
  }

  async function handleSaveWorkingHours() {
    if (!current || !currentRow) return;
    const values = form.getFieldsValue();
    const payload = { 
      ...currentRow, 
      ...values, 
      // ramadanStartDate: values.isRamadan ? toDateStr(values.ramadanStartDate) : '', // [RAMADAN FEATURE - COMMENTED OUT]
      // ramadanEndDate: values.isRamadan ? toDateStr(values.ramadanEndDate) : '', // [RAMADAN FEATURE - COMMENTED OUT]
      id: current.id, 
      userId 
    };
    try {
      await saveBusinessCalendar(payload);
      await reloadCalendars();
      message.success('Working hours saved');
    } catch (e) {
      message.error(apiErrorText(e));
    }
  }

  async function handleOpenEdit() {
    if (!current) return;
    try {
      const row = await getCalendar(current.id);
      setEditingRow(row);
      setIsNewOpen(true);
    } catch (e) {
      message.error(apiErrorText(e));
    }
  }

  async function handleSubmitNewOrEdit(values: Record<string, unknown>) {
    try {
      const wasEdit = editingRow !== null;
      const payload = wasEdit
        ? { ...editingRow, ...values, id: editingRow!.id, userId }
        : { id: 0, userId, isDefault: false, ...values };
      await saveBusinessCalendar(payload);
      await reloadCalendars();
      setIsNewOpen(false);
      setEditingRow(null);
      message.success(wasEdit ? 'Calendar updated' : 'Calendar created');
    } catch (e) {
      message.error(apiErrorText(e));
    }
  }

  async function handleDeleteCalendar() {
    if (!current) return;
    try {
      await removeBusinessCalendar(current.id, userId);
      const remaining = rows.filter((r) => Number(r.id) !== current.id);
      setPicked(remaining[0] ? Number(remaining[0].id) : undefined);
      await Promise.all([reloadCalendars(), reloadHolidays()]);
      message.success('Calendar deleted');
    } catch (e) {
      message.error(apiErrorText(e));
    }
  }

  if (loading) {
    return (
      <div className="calendar-page">
        <div className="page-heading">
          <h1 className="page-title">Business calendar</h1>
          <span className="page-desc">Working days, hours and holidays used for every SLA and due date.</span>
        </div>
        <Skeleton active paragraph={{ rows: 10 }} />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="calendar-page">
        <Alert type="error" message={loadError} />
      </div>
    );
  }

  if (!current) {
    return (
      <div className="calendar-page">
        <div className="page-heading">
          <h1 className="page-title">Business calendar</h1>
          <span className="page-desc">Working days, hours and holidays used for every SLA and due date.</span>
        </div>
        <Empty description="No calendars yet">
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingRow(null); setIsNewOpen(true); }}>
            Create calendar
          </Button>
        </Empty>
        <NewCalendarModal open={isNewOpen} onCancel={() => { setIsNewOpen(false); setEditingRow(null); }} onFinish={handleSubmitNewOrEdit} initial={null} />
      </div>
    );
  }

  return (
    <div className="calendar-page">
      <div className="stack">
        <div className="page-heading">
          <h1 className="page-title">Business calendar</h1>
          <span className="page-desc">Working days, hours and holidays used for every SLA and due date.</span>
        </div>

        <div className="split-layout">
          <div className="split-side">
            <SidebarList
              title="Calendars"
              actionText="New"
              onAction={() => { setEditingRow(null); setIsNewOpen(true); }}
              items={calendarsView.map((c) => ({ key: c.id, title: c.name, detail: c.isDefault ? 'Default' : '' }))}
              value={current.id}
              onChange={(key) => setPicked(Number(key))}
            />
          </div>

          <div className="split-main">
            <div className="calendar-header-row">
              <h2 className="calendar-title">{current.name}</h2>
              {current.timeZone && <span className="chip">Time zone: {current.timeZone}</span>}
              {current.isDefault && <Tag color="green">Default</Tag>}

              <div className="calendar-actions">
                <Tooltip title="Edit calendar">
                  <Button icon={<EditOutlined />} onClick={handleOpenEdit} />
                </Tooltip>

                <Popconfirm title={`Delete "${current.name}"?`} description="Its holidays will also be removed." okText="Delete" okButtonProps={{ danger: true }} onConfirm={handleDeleteCalendar}>
                  <Tooltip title="Delete calendar">
                    <Button danger icon={<DeleteOutlined />} />
                  </Tooltip>
                </Popconfirm>

                <Button onClick={() => message.info('Import holidays coming soon')}>Import holidays</Button>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => { setSelectedDate(null); setIsHolidayOpen(true); }}>
                  Add holiday
                </Button>
              </div>
            </div>

            <WorkingHoursPanel
              calendar={current}
              isDirty={isDirty}
              onSave={handleSaveWorkingHours}
              onCancel={() =>
                form.setFieldsValue({
                  workStart: current.workStart,
                  workEnd: current.workEnd,
                  daysId: current.daysId,
                  timeZone: current.timeZone,
                  
                  // [RAMADAN FEATURE - COMMENTED OUT]
                  // isRamadan: current.isRamadan,
                  // ramadanStart: current.ramadanStart,
                  // ramadanEnd: current.ramadanEnd,
                  // ramadanStartDate: current.ramadanStartDate ? dayjs(current.ramadanStartDate) : null,
                  // ramadanEndDate: current.ramadanEndDate ? dayjs(current.ramadanEndDate) : null,
                })
              }
              form={form}
            />

            <div className="panel">
              <div className="panel-header">
                Holidays
                <span className="panel-header-num" style={{ backgroundColor: '#dc2626', color: 'white', padding: '2px 8px', borderRadius: '4px', marginLeft: '8px' }}>
                  {events.length}
                </span>
              </div>
              <div className="panel-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="month-nav">
                    <Button type="link" onClick={() => setMonth(month.subtract(1, 'month'))} style={{ fontWeight: 600 }}>Previous</Button>
                    <span className="month-title">{month.format('MMMM YYYY')}</span>
                    <Button type="link" onClick={() => setMonth(month.add(1, 'month'))} style={{ fontWeight: 600 }}>Next</Button>
                  </div>
                  <MonthGrid
                    month={month}
                    calendar={current}
                    holidays={events}
                    onPick={(date) => { setSelectedDate(date); setIsHolidayOpen(true); }}
                    onRemove={handleRemoveHoliday}
                  />
                </div>
              </div>
            </div>

            <div className="note-box">
              SLA clocks count only working time on this calendar. Due dates move when a holiday is added, and the change is logged.
            </div>
          </div>
        </div>
      </div>

      <AddHolidayModal open={isHolidayOpen} onCancel={() => !busy && setIsHolidayOpen(false)} onFinish={handleAddHoliday} calendarName={current.name} initialDate={selectedDate} busy={busy} />
      <NewCalendarModal open={isNewOpen} onCancel={() => { setIsNewOpen(false); setEditingRow(null); }} onFinish={handleSubmitNewOrEdit} initial={editingRow as unknown as Record<string, unknown> | null} />
    </div>
  );
}