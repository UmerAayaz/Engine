import { useEffect } from 'react';
import { Modal, Form, Input, DatePicker, Button, Row, Col, Select } from 'antd';
// import { Switch } from 'antd'; // [RAMADAN FEATURE - COMMENTED OUT]
import dayjs from 'dayjs';
import { WORKING_DAYS_OPTIONS } from './calendarHelpers';

// ─── ADD HOLIDAY MODAL ───────────────────────────────────────────
interface AddHolidayProps {
  open: boolean;
  onCancel: () => void;
  onFinish: (values: { date: dayjs.Dayjs; name: string }) => void;
  calendarName: string;
  initialDate?: string | null;
  busy?: boolean;
}

export function AddHolidayModal({ open, onCancel, onFinish, calendarName, initialDate, busy }: AddHolidayProps) {
  const [form] = Form.useForm();

  useEffect(() => {
    if (open) {
      form.setFieldsValue({ date: initialDate ? dayjs(initialDate) : null, name: '' });
    }
  }, [open, initialDate, form]);

  return (
    <Modal
      title={`Add holiday to ${calendarName}`}
      open={open}
      onCancel={onCancel}
      width={500}
      centered
      confirmLoading={busy}
      footer={[
        <Button key="cancel" onClick={onCancel}>Cancel</Button>,
        <Button
          key="submit"
          type="primary"
          loading={busy}
          onClick={() => form.validateFields().then(onFinish).catch(() => {})}
          style={{ backgroundColor: '#dc2626', borderColor: '#dc2626' }}
        >
          Add holiday
        </Button>,
      ]}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 20 }}>
        <Form.Item name="date" label="Date" rules={[{ required: true, message: 'Please select a date!' }]}>
          <DatePicker style={{ width: '100%', padding: '8px 12px' }} format="DD MMM YYYY" />
        </Form.Item>
        <Form.Item name="name" label="Name" rules={[{ required: true, message: 'Please enter holiday name!' }]}>
          <Input placeholder="e.g. Iqbal Day" style={{ padding: '8px 12px' }} />
        </Form.Item>
      </Form>
    </Modal>
  );
}

// ─── NEW / EDIT CALENDAR MODAL ──────────────────────────────────
const DEFAULT_CALENDAR_VALUES = {
  workStart: '09:00:00',
  workEnd: '17:00:00',
  daysId: 'mon-fri',
  timeZone: 'Asia/Karachi',
  
  // [RAMADAN FEATURE - COMMENTED OUT]
  // isRamadan: false,
  // ramadanStart: '09:00:00',
  // ramadanEnd: '14:00:00',
  // ramadanStartDate: null,
  // ramadanEndDate: null,
};

const TIME_RULE = {
  pattern: /^\d{2}:\d{2}(:\d{2})?$/,
  message: 'Use HH:MM or HH:MM:SS',
};

interface NewCalendarProps {
  open: boolean;
  onCancel: () => void;
  onFinish: (values: Record<string, unknown>) => void;
  initial?: Record<string, unknown> | null;
  busy?: boolean;
}

export function NewCalendarModal({ open, onCancel, onFinish, initial, busy }: NewCalendarProps) {
  const [form] = Form.useForm();
  const isEdit = Boolean(initial);
  // const isRamadan = Form.useWatch('isRamadan', form); // [RAMADAN FEATURE - COMMENTED OUT]

  useEffect(() => {
    if (open) {
      form.resetFields();
      form.setFieldsValue(initial ? { ...DEFAULT_CALENDAR_VALUES, ...initial } : DEFAULT_CALENDAR_VALUES);
    }
  }, [open, initial, form]);

  return (
    <Modal
      title={isEdit ? 'Edit calendar' : 'Create new calendar'}
      open={open}
      onCancel={onCancel}
      width={640}
      centered
      confirmLoading={busy}
      styles={{ body: { maxHeight: '70vh', overflowY: 'auto' } }}
      footer={[
        <Button key="cancel" onClick={onCancel}>Cancel</Button>,
        <Button
          key="submit"
          type="primary"
          loading={busy}
          onClick={() => form.validateFields().then(onFinish).catch(() => {})}
          style={{ backgroundColor: '#dc2626', borderColor: '#dc2626' }}
        >
          {isEdit ? 'Save changes' : 'Create calendar'}
        </Button>,
      ]}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 20 }}>
        <Form.Item name="name" label="Calendar Name" rules={[{ required: true, message: 'Please enter calendar name!' }]}>
          <Input placeholder="e.g. Branch Operations" style={{ padding: '8px 12px' }} />
        </Form.Item>
        
        <Form.Item name="usedBy" label="Used by (Optional)">
          <Input placeholder="e.g. Branch Operations" style={{ padding: '8px 12px' }} />
        </Form.Item>

        <Row gutter={12}>
          <Col span={12}>
            <Form.Item name="workStart" label="Day starts" rules={[{ required: true, ...TIME_RULE }]}>
              <Input placeholder="09:00:00" maxLength={8} style={{ fontFamily: 'var(--font-mono)' }} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="workEnd" label="Day ends" rules={[{ required: true, ...TIME_RULE }]}>
              <Input placeholder="17:00:00" maxLength={8} style={{ fontFamily: 'var(--font-mono)' }} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={12}>
          <Col span={12}>
            <Form.Item name="daysId" label="Working days">
              <Select options={WORKING_DAYS_OPTIONS.map((o) => ({ value: o.code, label: o.label }))} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="timeZone" label="Time zone">
              <Input placeholder="Asia/Karachi" />
            </Form.Item>
          </Col>
        </Row>

        {/* [RAMADAN FEATURE - COMMENTED OUT]
        <Form.Item name="isRamadan" label="Enable Ramadan (reduced) hours" valuePropName="checked" style={{ marginTop: 8 }}>
          <Switch />
        </Form.Item>

        {isRamadan && (
          <>
            <div style={{ marginTop: 4, marginBottom: 8, fontSize: 12, fontWeight: 600, color: '#8c8c8c', textTransform: 'uppercase' }}>
              Ramadan hours &amp; dates
            </div>
            <Row gutter={12}>
              <Col span={12}>
                <Form.Item name="ramadanStart" label="Ramadan starts" rules={[{ ...TIME_RULE }]}>
                  <Input placeholder="09:00:00" maxLength={8} style={{ fontFamily: 'var(--font-mono)' }} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="ramadanEnd" label="Ramadan ends" rules={[{ ...TIME_RULE }]}>
                  <Input placeholder="14:00:00" maxLength={8} style={{ fontFamily: 'var(--font-mono)' }} />
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={12}>
              <Col span={12}>
                <Form.Item name="ramadanStartDate" label="Ramadan start date">
                  <DatePicker style={{ width: '100%' }} format="DD MMM YYYY" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="ramadanEndDate" label="Ramadan end date">
                  <DatePicker style={{ width: '100%' }} format="DD MMM YYYY" />
                </Form.Item>
              </Col>
            </Row>
          </>
        )}
        */}
      </Form>
    </Modal>
  );
}