import { useEffect } from 'react';
import { Button, Form, Input, Select } from 'antd';
// import { Button, Form, Input, Select, Switch, Row, Col, DatePicker } from 'antd'; // [RAMADAN FEATURE - COMMENTED OUT]
import type { FormInstance } from 'antd';
// import dayjs from 'dayjs'; // [RAMADAN FEATURE - COMMENTED OUT]
import { WORKING_DAYS_OPTIONS, type CalendarView } from './calendarHelpers';

interface Props {
  calendar: CalendarView;
  isDirty: boolean;
  onSave: () => void;
  onCancel: () => void;
  form: FormInstance;
}

export default function WorkingHoursPanel({ calendar, isDirty, onSave, onCancel, form }: Props) {
  // const isRamadan = Form.useWatch('isRamadan', form); // [RAMADAN FEATURE - COMMENTED OUT]

  useEffect(() => {
    form.setFieldsValue({
      workStart: calendar.workStart,
      workEnd: calendar.workEnd,
      daysId: calendar.daysId,
      timeZone: calendar.timeZone,
      
      // [RAMADAN FEATURE - COMMENTED OUT]
      // isRamadan: calendar.isRamadan,
      // ramadanStart: calendar.ramadanStart,
      // ramadanEnd: calendar.ramadanEnd,
      // ramadanStartDate: calendar.ramadanStartDate ? dayjs(calendar.ramadanStartDate) : null,
      // ramadanEndDate: calendar.ramadanEndDate ? dayjs(calendar.ramadanEndDate) : null,
    });
  }, [calendar.id, form]);

  return (
    <div className="panel">
      <div className="panel-header">
        Working hours <span className="panel-header-num">1</span>
      </div>
      <div className="panel-body">
        <Form form={form} layout="vertical" requiredMark={false}>
          <div className="columns-grid">
            <Form.Item name="workStart" label="Day starts">
              <Input style={{ fontFamily: 'var(--font-mono)' }} maxLength={8} placeholder="09:00:00" />
            </Form.Item>
            <Form.Item name="workEnd" label="Day ends">
              <Input style={{ fontFamily: 'var(--font-mono)' }} maxLength={8} placeholder="17:00:00" />
            </Form.Item>
            <Form.Item name="daysId" label="Working days">
              <Select options={WORKING_DAYS_OPTIONS.map((o) => ({ value: o.code, label: o.label }))} />
            </Form.Item>
            <Form.Item name="timeZone" label="Time zone">
              <Input placeholder="e.g. Asia/Karachi" />
            </Form.Item>
          </div>

          {/* [RAMADAN FEATURE - COMMENTED OUT]
          <Form.Item name="isRamadan" label="Enable Ramadan (reduced) hours" valuePropName="checked" style={{ marginTop: 8 }}>
            <Switch />
          </Form.Item>

          {isRamadan && (
            <>
              <div style={{ marginTop: 4, marginBottom: 8, fontSize: 12, fontWeight: 600, color: '#8c8c8c', textTransform: 'uppercase' }}>
                Ramadan hours &amp; dates
              </div>
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item name="ramadanStart" label="Ramadan starts">
                    <Input style={{ fontFamily: 'var(--font-mono)' }} maxLength={8} placeholder="09:00:00" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item name="ramadanEnd" label="Ramadan ends">
                    <Input style={{ fontFamily: 'var(--font-mono)' }} maxLength={8} placeholder="14:00:00" />
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={16}>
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

          {isDirty && (
            <div className="form-actions">
              <Button onClick={onCancel}>Cancel</Button>
              <Button type="primary" onClick={onSave}>Save</Button>
            </div>
          )}
        </Form>
      </div>
    </div>
  );
}