import { endpoints } from '../../api/endpoints';
import { useState } from 'react';
import { Alert, App, Button, Calendar, DatePicker, Empty, Form, Input, Modal, Popconfirm, Space, Tag } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';
import { PageHeader, Panel, FormModal } from '../../components/UI';
import { RecordList } from '../../components/RecordList';
import { useRows } from '../../api/useRows';
import { request, errorText } from '../../api/httpClient';
import type { Row, Values } from '../../api/httpClient';
import { calendars } from '../config';
export default function CalendarsPage({ userId }: {
    userId: number;
}) {
    const data = useRows(endpoints.calendars.list);
    const holidays = useRows(endpoints.calendars.holidays);
    const [picked, setPicked] = useState<number>();
    const current = data.rows.find(r => r.id === picked) ?? data.rows[0];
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
    const events = holidays.rows.filter(r => Number(r.calendarId) === current?.id);
    function add(date = dayjs()) {
        if (current)
            setHoliday({ id: 0, calendarId: current.id, name: '', date });
    }
    async function edit() {
        if (!current)
            return; 
        try {
                const r = await request<Row>('GET', endpoints.calendars.detail, { id: current.id });
                setEditing({ ...r });
            }
        catch (e) {
            message.error(errorText(e));
        }
    }
    async function remove(path: string, values: Values) {
        try {
            await request('POST', path, { ...values, userId });
            await data.reload();
            await holidays.reload();
            message.success('Removed');
        }
        catch (e) {
            message.error(errorText(e));
        }
    }
    return <>
        <PageHeader title="Business calendars" description="Working days, hours and holidays used by projects for SLA and due date calculations." actions={<Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing({ id: 0, ...calendars.defaults })}>New calendar</Button>} />
        <div className="two-column management-split">
            <RecordList title="CALENDARS" {...data} selected={current?.id} onSelect={setPicked} onNew={() => setEditing({ id: 0, ...calendars.defaults })} subtitle={r => `${r.timeZone ?? '—'}${r.isDefault ? ' · Default' : ''}`} />

            <Panel title={current ? String(current.name) : 'Calendar details'} actions={current && <Space wrap>
                <Button icon={<EditOutlined />} onClick={() => void edit()}>Edit</Button>
                <Popconfirm title="Delete this calendar?" onConfirm={() => remove(endpoints.calendars.remove, { id: current.id })}>
                    <Button danger icon={<DeleteOutlined />} />
                </Popconfirm>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => add()}>Add holiday</Button>
            </Space>}>

                {current ? <>
                    <div className="three-column" style={{ marginBottom: 18 }}>
                        <div>
                            <span className="small-title">Timezone</span>
                            <strong>
                                {String(current.timeZone ?? '—')}
                            </strong>
                        </div>
                        <div>
                            <span className="small-title">Working hours</span>
                            <strong>{String(current.workStart ?? '—')} – {String(current.workEnd ?? '—')}</strong>
                        </div>
                        <div>
                            <span className="small-title">Holiday days</span>
                            <strong>{events.length} days</strong>
                        </div>
                    </div>
                    <span className="small-title">Working days</span>
                    <Tag>Working days ID: {String(current.daysId ?? '—')}</Tag>
                    {Boolean(current.isDefault) && <Tag color="green">Default</Tag>}
                    <p className="helper-text">Weekday mapping is not documented; non-working dates are not inferred.</p>
                    <span className="small-title">HOLIDAYS</span>
                    {holidays.error && <Alert type="error" message={holidays.error} />}
                    {!events.length && <p className="muted">
                        {holidays.loading ? 'Loading holidays…' : 'No holidays for this calendar.'}
                    </p>}
                    {events.map(h => <div className="holiday-row" key={h.id}>
                        <span>
                            <strong>
                                {String(h.name)}
                            </strong>
                            <div className="helper-text">
                                {dayjs(String(h.holidayDate)).format('DD MMM YYYY')}
                            </div>
                        </span>
                        <Space>
                            <Button size="small" icon={<EditOutlined />} onClick={() => setHoliday({ id: h.id, calendarId: current.id, name: String(h.name), date: dayjs(String(h.holidayDate)) })} />
                            <Popconfirm title="Remove this holiday?" onConfirm={() => remove(endpoints.calendars.removeHoliday, { id: h.id, calendarId: current.id })}>
                                <Button size="small" danger icon={<DeleteOutlined />} />
                            </Popconfirm>
                        </Space>
                    </div>)}
                    <div className="small-title" style={{ marginTop: 22 }}>MONTHLY CALENDAR · CLICK A DATE</div>
                    <div className="business-calendar">
                        <Calendar fullscreen={false} value={month} onPanelChange={setMonth} onSelect={(date, info) => {
                            setMonth(date); 
                            if (info.source !== 'date')
                                return; 
                            const h = events.find(r => dayjs(String(r.holidayDate)).isSame(date, 'day')); 
                            if (h)
                                setHoliday({ id: h.id, calendarId: current.id, name: String(h.name), date });
                            else
                                add(date);
                        }} cellRender={(date, info) => {
                            if (info.type !== 'date')
                                return null; 
                            const h = events.find(r => dayjs(String(r.holidayDate)).isSame(date, 'day')); 
                            return <div className={`business-calendar-cell ${h ? 'holiday' : ''}`}>
                                    {h && <span className="business-calendar-marker">
                                        {String(h.name)}
                                    </span>}
                                </div>;
                        }} />
                    </div>
                    <p className="helper-text">Red dates are holidays. Click a date to add or edit a holiday.</p>
                    <div className="note-strip">Changes to a shared business calendar can affect SLA configuration in linked projects.</div>
                </> : <Empty description="Select or create a calendar" />}
            </Panel>
        </div>

        {editing && <FormModal title={editing.id ? 'Edit business calendar' : 'Create business calendar'} fields={calendars.fields!} initial={editing} onClose={() => setEditing(null)} onSave={async (v) => {
            const payload: Values = { id: v.id ?? 0, userId }; 
            for (const f of calendars.fields!)
                payload[f.name] = v[f.name]; 
            await request('POST', endpoints.calendars.save, payload); 
            await data.reload();
        }} />}

        {holiday && <Modal open title={holiday.id ? 'Edit holiday' : 'Add holiday'} okText="Save holiday" confirmLoading={busy} onCancel={() => !busy && setHoliday(null)} onOk={async () => {
            if (!holiday.name.trim()) {
                message.error('Enter holiday name');
                return;
            } 
            setBusy(true); 
            try {
                await request('POST', endpoints.calendars.saveHoliday, { id: holiday.id, calendarId: holiday.calendarId, userId, name: holiday.name, holidayDate: holiday.date.format('YYYY-MM-DD') + 'T00:00:00' });
                setHoliday(null);
                await holidays.reload();
                message.success('Holiday saved');
            }
            catch (e) {
                message.error(errorText(e));
            }
            finally {
                setBusy(false);
            }
        }}>
            <Form layout="vertical">
                <Form.Item label="Holiday name" required>
                    <Input value={holiday.name} onChange={e => setHoliday({ ...holiday, name: e.target.value })} />
                </Form.Item>
                <Form.Item label="Holiday date" required>
                    <DatePicker style={{ width: '100%' }} value={holiday.date} allowClear={false} onChange={v => v && setHoliday({ ...holiday, date: v })} />
                </Form.Item>
            </Form>
        </Modal>}

    </>;
}
