import type { ReactNode } from 'react';
import { Table, Input, Modal, Form, InputNumber, Select, Switch, Button } from 'antd';
import type { TableColumnsType } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { useEffect, useState } from 'react';
import type { Values, Row } from '../api/httpClient';
export function PageHeader({ title, description, actions }: {
    title: string;
    description?: string;
    actions?: ReactNode;
}) {
    return <div className="page-heading">
        <div>
            <h1>
                {title}
            </h1>
            {description && <p>
                {description}
            </p>}
        </div>
        {actions && <div className="heading-actions">
            {actions}
        </div>}
    </div>;
}
export function Panel({ title, children, actions, padding = true }: {
    title?: string;
    children: ReactNode;
    actions?: ReactNode;
    padding?: boolean;
}) {
    return <section className="panel">
        {(title || actions) && <div className="panel-heading">
            <strong>
                {title}
            </strong>
            {actions}
        </div>}
        {padding ? <div className="panel-content">
            {children}
        </div> : children}
    </section>;
}
export function StatusTag({ value }: {
    value: string;
}) {
    return <span className={'pill pill-' + (value.toLowerCase() === 'drafts' ? 'draft' : value.toLowerCase().replace(/\s/g, ''))}>
        {value}
    </span>;
}
export function SummaryCard({ label, value, detail, icon }: {
    label: string;
    value: number;
    detail?: string;
    icon?: ReactNode;
}) {
    return <div className="stat-card">
        <span className="stat-label">
            {label}
        </span>
        <div className="stat-value-line">
            <b>
                {value}
            </b>
            <span className="stat-icon">
                {icon}
            </span>
        </div>
        <span className="stat-detail">
            {detail}
        </span>
    </div>;
}
export function DataTable<T extends Row>({ rows, columns, loading = false }: {
    rows: T[];
    columns: TableColumnsType<T>;
    loading?: boolean;
}) {
    const [search, setSearch] = useState(''); 
    const filtered = rows.filter(row => Object.values(row).some(v => typeof v === 'string' && v.toLowerCase().includes(search.toLowerCase()))); 
    return <>
        <div className="toolbar">
            <Input prefix={<SearchOutlined />} value={search} onChange={e => setSearch(e.target.value)} placeholder="Search records..." allowClear style={{ maxWidth: 300 }} />
        </div>
        <Table<T> rowKey="id" columns={columns} dataSource={filtered} loading={loading} pagination={{ pageSize: 10 }} scroll={{ x: 'max-content' }} />
    </>;
}
export interface Field {
    name: string;
    label: string;
    kind?: 'number' | 'boolean' | 'textarea' | 'json' | 'select' | 'password';
    required?: boolean;
    options?: {
        label: string;
        value: string | number;
    }[];
}
export function FormModal({ title, fields, initial, onClose, onSave }: {
    title: string;
    fields: Field[];
    initial: Values;
    onClose: () => void;
    onSave: (values: Values) => Promise<void>;
}) {
    const [form] = Form.useForm<Values>();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    useEffect(() => { 
        form.setFieldsValue(initial as any); }, [form, initial]);
    async function submit(values: Values) {
        setBusy(true);
        setError('');
        try {
            const result = { ...initial, ...values };
            for (const field of fields)
                if (field.kind === 'json' && typeof result[field.name] === 'string')
                    result[field.name] = JSON.parse(result[field.name] as string);
            await onSave(result);
            onClose();
        }
        catch (e) {
            setError(e instanceof Error ? e.message : 'Save failed');
        }
        finally {
            setBusy(false);
        }
    }
    return <Modal title={title} open onCancel={() => {
        if (!busy)
            onClose();
    }} onOk={() => form.submit()} confirmLoading={busy} width={680} okText="Save">
        <Form form={form} layout="vertical" onFinish={submit}>
            {fields.map(f => <Form.Item key={f.name} name={f.name} label={f.label} valuePropName={f.kind === 'boolean' ? 'checked' : 'value'} rules={f.required ? [{ required: true, message: `Enter ${f.label}` }] : []}>
                {f.kind === 'number' ? <InputNumber style={{ width: '100%' }} /> : f.kind === 'boolean' ? <Switch /> : f.kind === 'select' ? <Select options={f.options} /> : f.kind === 'textarea' || f.kind === 'json' ? <Input.TextArea rows={f.kind === 'json' ? 5 : 3} /> : f.kind === 'password' ? <Input.Password /> : <Input />}
            </Form.Item>)}
        </Form>
        {error && <div role="alert" style={{ color: '#b91c1c' }}>
            {error}
        </div>}
        <Button type="link" onClick={() => form.resetFields()}>Reset fields</Button>
    </Modal>;
}
