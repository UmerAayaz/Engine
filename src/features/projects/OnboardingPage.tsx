import { endpoints } from '../../api/endpoints';
import { useState } from 'react';
import { Alert, App, Avatar, Button, Form, Input, InputNumber, Select, Space, Table } from 'antd';
import { ArrowLeftOutlined, ArrowRightOutlined, CheckOutlined, PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { PageHeader, Panel } from '../../components/UI';
import { request, errorText } from '../../api/httpClient';
import { useRows } from '../../api/useRows';
import type { Row } from '../../api/httpClient';
interface TerminologyItem {
    permissionId: number;
    key: string;
    singularLabel: string;
    pluralLabel: string;
}
interface OnboardValues {
    name: string;
    code: string;
    description: string;
    referencePrefix: string;
    defaultLanguage: string;
    owner: string;
    markLetter: string;
    markColor: string;
    templateId: number;
    dataSourceId: number;
    businessCalendarId: number;
    adminIds: number[];
    terminologyItems: TerminologyItem[];
}
const steps = ['Basics', 'Template', 'Words', 'People', 'Data sources', 'Calendar', 'Review and onboard'];
const draftKey = 'workflow-tsx-onboarding-v3';
const defaults: OnboardValues = { name: '', code: '', description: '', referencePrefix: '', defaultLanguage: 'en', owner: '', markLetter: '', markColor: '#DC2626', templateId: 0, dataSourceId: 0, businessCalendarId: 0, adminIds: [], terminologyItems: [] };
const palette = ['#DC2626', '#2563EB', '#16A34A', '#D97706', '#7C3AED', '#111827'];
function readDraft(): OnboardValues {
    try {
        return { ...defaults, ...JSON.parse(localStorage.getItem(draftKey) || '{}') };
    }
    catch {
        return { ...defaults };
    }
}
function options(rows: Row[]) { 
    return rows.map(row => ({ value: row.id, label: String(row.name ?? row.id) })); }
function Info({ label, value }: {
    label: string;
    value: string | number;
}) {
    return <div className="info-row">
        <span className="muted">
            {label}
        </span>
        <strong>
            {value || '—'}
        </strong>
    </div>;
}
function ResourceError({ error, reload }: {
    error: string;
    reload: () => Promise<void>;
}) {
    return error ? <Alert type="error" showIcon message={error} action={<Button size="small" onClick={() => void reload()}>Retry</Button>} /> : null;
}
export default function OnboardingPage({ userId }: {
    userId: number;
}) {
    const [values, setValues] = useState<OnboardValues>(readDraft);
    const [step, setStep] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();
    const { message } = App.useApp();
    const projects = useRows(endpoints.projects.list);
    const users = useRows(endpoints.roles.users);
    const sources = useRows(endpoints.sources.list);
    const calendars = useRows(endpoints.calendars.list);
    function set<K extends keyof OnboardValues>(key: K, value: OnboardValues[K]) { 
        setValues(previous => ({ ...previous, [key]: value })); }
    function setName(name: string) {
        setValues(previous => ({ ...previous, name, code: name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), markLetter: name.trim().split(/\s+/).slice(0, 2).map(word => word[0] || '').join('').toUpperCase() }));
    }
    function updateTerm(index: number, key: keyof TerminologyItem, value: string | number) {
        set('terminologyItems', values.terminologyItems.map((item, i) => i === index ? { ...item, [key]: value } : item));
    }
    function validate(index: number): string {
        if (index === 0) {
            if (![values.name, values.code, values.referencePrefix, values.defaultLanguage, values.owner, values.markLetter].every(v => v.trim()))
                return 'Complete all required project details.';
            if (!/^#[0-9a-f]{6}$/i.test(values.markColor))
                return 'Select a valid project color.';
            if (projects.loading || projects.error)
                return 'Load the project list before checking the project code.';
            if (projects.rows.some(p => String(p.code).toLowerCase() === values.code.trim().toLowerCase()))
                return 'Project code already exists.';
            if (users.loading || users.error || !users.rows.some(u => u.name === values.owner))
                return 'Select an available project owner.';
        }
        if (index === 1 && (!Number.isInteger(values.templateId) || values.templateId < 0))
            return 'Enter a valid template ID.';
        if (index === 2) {
            const terms = values.terminologyItems;
            if (terms.some(t => !Number.isInteger(t.permissionId) || t.permissionId <= 0 || !t.key.trim() || !t.singularLabel.trim() || !t.pluralLabel.trim()))
                return 'Complete all terminology rows with valid permission IDs.';
            if (new Set(terms.map(t => t.permissionId)).size !== terms.length || new Set(terms.map(t => t.key.trim().toLowerCase())).size !== terms.length)
                return 'Terminology permission IDs and keys must be unique.';
        }
        if (index === 3 && (users.loading || users.error || !values.adminIds.length || values.adminIds.some(id => !users.rows.some(u => u.id === id))))
            return 'Select at least one available administrator.';
        if (index === 4 && (sources.loading || sources.error || (values.dataSourceId !== 0 && !sources.rows.some(s => s.id === values.dataSourceId))))
            return 'Load data sources and choose an available source or None.';
        if (index === 5 && (calendars.loading || calendars.error || !calendars.rows.some(c => c.id === values.businessCalendarId)))
            return 'Select an available business calendar.';
        return '';
    }
    function saveDraft() {
        try {
            localStorage.setItem(draftKey, JSON.stringify(values));
            message.success('Draft saved in this browser');
        }
        catch {
            message.error('Could not save the local draft');
        }
    }
    function move(next: number) { 
        setError(''); 
        setStep(next); }
    function advance() {
        const issue = validate(step); 
        if (issue) {
            setError(issue);
            return;
        } 
        move(step + 1);
    }
    async function onboard() {
        if (!endpoints.projects.onboard) {
            setError('Onboarding endpoint is missing in the updated API document. Set VITE_PROJECT_ONBOARD_PATH to the confirmed Swagger route.');
            return;
        }
        for (let i = 0; i < steps.length - 1; i++) {
            const issue = validate(i);
            if (issue) {
                setStep(i);
                setError(issue);
                return;
            }
        }
        setBusy(true);
        setError('');
        try {
            const { adminIds, ...fields } = values;
            await request('POST', endpoints.projects.onboard, { projectId: 0, ...fields, name: fields.name.trim(), code: fields.code.trim(), adminUserIds: adminIds.map(id => ({ id })), userId });
            try {
                localStorage.removeItem(draftKey);
            }
            catch { /* onboarding already succeeded */ }
            message.success('Project onboarded');
            navigate('/platform/projects');
        }
        catch (e) {
            setError(errorText(e));
        }
        finally {
            setBusy(false);
        }
    }
    const sourceName = sources.rows.find(row => row.id === values.dataSourceId)?.name;
    const calendarName = calendars.rows.find(row => row.id === values.businessCalendarId)?.name;
    const templateName = values.templateId === 0 ? 'Default / no template (ID 0)' : `Template ID ${values.templateId}`;
    return <>

        <PageHeader title="Onboard a project" description="Configure project details, shared resources and administrators in a few simple steps." />

        <div className="onboard-layout">

            <div className="stack">

                <Panel>
                    <div className="wizard-steps">
                        <div className="small-title">
                            {values.code || 'NEW PROJECT'}
                        </div>
                        {steps.map((label, i) => <button type="button" key={label} disabled={busy || i >= step} className={`wizard-step onboarding-step ${i === step ? 'active' : i < step ? 'done' : ''}`} onClick={() => move(i)}>
                            <span className="wizard-number">
                                {i < step ? <CheckOutlined /> : i + 1}
                            </span>
                            {label}
                        </button>)}
                    </div>
                </Panel>

                <Panel>
                    <div className="small-title">PROJECT SUMMARY</div>
                    <Info label="Name" value={values.name} />
                    <Info label="Owner" value={values.owner} />
                    <Info label="Admins" value={`${values.adminIds.length} selected`} />
                    <Info label="Template" value={templateName} />
                    <Info label="Calendar" value={String(calendarName ?? '')} />
                </Panel>

            </div>

            <div className="onboarding-main">

                <Panel>

                    <div className="small-title onboarding-heading">
                        <span>
                            <span className="onboarding-number">
                                {step + 1}
                            </span>
                            {steps[step]}
                        </span>
                        <span className="helper-text">Step {step + 1} of {steps.length}</span>
                    </div>

                    <Form layout="vertical" className="wizard-form" disabled={busy}>

                        {step === 0 && <>

                            <ResourceError error={projects.error} reload={projects.reload} />
                            <ResourceError error={users.error} reload={users.reload} />

                            <Form.Item label="Project name" required>
                                <Input value={values.name} onChange={e => setName(e.target.value)} placeholder="e.g. People Services" />
                            </Form.Item>

                            <div className="onboarding-grid">
                                <Form.Item label="Project code" required extra="Generated from the project name; editable.">
                                    <Input value={values.code} onChange={e => set('code', e.target.value)} />
                                </Form.Item>
                                <Form.Item label="Reference prefix" required>
                                    <Input value={values.referencePrefix} onChange={e => set('referencePrefix', e.target.value)} placeholder="e.g. HR" />
                                </Form.Item>
                            </div>

                            <Form.Item label="Description">
                                <Input.TextArea rows={3} value={values.description} onChange={e => set('description', e.target.value)} placeholder="What will your team manage?" />
                            </Form.Item>

                            <div className="onboarding-grid">
                                <Form.Item label="Project owner" required>
                                    <Select showSearch optionFilterProp="label" loading={users.loading} value={values.owner || undefined} options={users.rows.map(u => ({ value: String(u.name), label: String(u.name) }))} onChange={v => set('owner', v)} placeholder="Select a registered user" />
                                </Form.Item>
                                <Form.Item label="Default language" required>
                                    <Select value={values.defaultLanguage} onChange={v => set('defaultLanguage', v)} options={[{ value: 'en', label: 'English' }, { value: 'ur', label: 'Urdu' }]} />
                                </Form.Item>
                            </div>

                            <div className="small-title">PROJECT BRANDING</div>
                            <div className="onboarding-brand">
                                <Avatar shape="square" size={58} style={{ backgroundColor: values.markColor }}>
                                    {values.markLetter || 'P'}
                                </Avatar>
                                <div style={{ flex: 1 }}>
                                    <Form.Item label="Project mark" required>
                                        <Input maxLength={6} value={values.markLetter} onChange={e => set('markLetter', e.target.value)} />
                                    </Form.Item>
                                    <div className="onboarding-colors">
                                        {palette.map(color => <button key={color} type="button" aria-label={`Select ${color}`} aria-pressed={values.markColor === color} style={{ background: color }} onClick={() => set('markColor', color)}>
                                            {values.markColor === color && <CheckOutlined />}
                                        </button>)}
                                        <input type="color" aria-label="Custom project color" value={values.markColor} onChange={e => set('markColor', e.target.value)} />
                                    </div>
                                </div>
                            </div>

                        </>}

                        {step === 1 && <>
                            <p className="muted">Choose a template for your project.</p>
                            <div className="template-grid">
                                <button type="button" className={`template-tile ${values.templateId === 0 ? 'active' : ''}`} onClick={() => set('templateId', 0)}>
                                    <h3>Default / no template</h3>
                                    <p>Send template ID 0.</p>
                                </button>
                                <button type="button" className={`template-tile ${values.templateId > 0 ? 'active' : ''}`} onClick={() => document.getElementById('onboard-template-id')?.focus()}>
                                    <h3>Existing template</h3>
                                    <p>Use a confirmed backend template ID.</p>
                                </button>
                            </div>
                            <Form.Item label="Template ID" style={{ marginTop: 18 }}>
                                <InputNumber id="onboard-template-id" min={0} precision={0} value={values.templateId} onChange={v => set('templateId', v ?? 0)} />
                            </Form.Item>
                            <div className="note-strip">No template-list API was supplied. ID 0 behavior must be confirmed with the backend; enter only a verified ID.</div>
                        </>}

                        {step === 2 && <>
                            <p className="muted">Configure singular and plural display labels for permission keys. Use confirmed permission IDs.</p>
                            <Space wrap style={{ marginBottom: 14 }}>
                                <Button icon={<PlusOutlined />} onClick={() => set('terminologyItems', [...values.terminologyItems, { permissionId: 0, key: '', singularLabel: '', pluralLabel: '' }])}>Add terminology</Button>
                            </Space>
                            <Table<TerminologyItem> size="small" pagination={false} scroll={{ x: 620 }} rowKey={(_row) => values.terminologyItems.indexOf(_row)} dataSource={values.terminologyItems} columns={[{ title: 'Permission ID', render: (_, r, i) => <InputNumber min={1} precision={0} value={r.permissionId || undefined} onChange={v => updateTerm(i, 'permissionId', v ?? 0)} style={{ width: 95 }} /> }, { title: 'Key', render: (_, r, i) => <Input value={r.key} onChange={e => updateTerm(i, 'key', e.target.value)} /> }, { title: 'Singular', render: (_, r, i) => <Input value={r.singularLabel} onChange={e => updateTerm(i, 'singularLabel', e.target.value)} /> }, { title: 'Plural', render: (_, r, i) => <Input value={r.pluralLabel} onChange={e => updateTerm(i, 'pluralLabel', e.target.value)} /> }, { title: '', render: (_, r, i) => <Button type="text" danger aria-label="Remove terminology" icon={<DeleteOutlined />} onClick={() => set('terminologyItems', values.terminologyItems.filter((_, j) => j !== i))} /> }]} />
                            <div className="note-strip" style={{ marginTop: 16 }}>No permission catalogue API is documented. Leave empty if no custom labels are required.</div>
                        </>}

                        {step === 3 && <>
                            <ResourceError error={users.error} reload={users.reload} />
                            <Form.Item label="Project administrators" required>
                                <Select mode="multiple" showSearch optionFilterProp="label" loading={users.loading} options={options(users.rows)} value={values.adminIds} onChange={v => set('adminIds', v)} placeholder="Choose registered users" />
                            </Form.Item>
                            <div className="note-strip">Selected users are submitted as adminUserIds. Initial team creation is not part of the supplied API.</div>
                        </>}

                        {step === 4 && <>
                            <ResourceError error={sources.error} reload={sources.reload} />
                            <Form.Item label="Data source">
                                <Select showSearch optionFilterProp="label" loading={sources.loading} options={[{ value: 0, label: 'None (ID 0)' }, ...options(sources.rows)]} value={values.dataSourceId} onChange={v => set('dataSourceId', v)} />
                            </Form.Item>
                            {sourceName != null && <Info label="Base URL" value={String(sources.rows.find(r => r.id === values.dataSourceId)?.baseUrl ?? '')} />}
                            <div className="note-strip">The API accepts one dataSourceId, not a list. ID 0 is the documented example value; confirm its optional-source behavior.</div>
                        </>}

                        {step === 5 && <>
                            <ResourceError error={calendars.error} reload={calendars.reload} />
                            <Form.Item label="Business calendar" required>
                                <Select showSearch optionFilterProp="label" loading={calendars.loading} options={options(calendars.rows)} value={values.businessCalendarId || undefined} onChange={v => set('businessCalendarId', v)} placeholder="Choose a platform calendar" />
                            </Form.Item>
                            {calendarName != null && <>
                                <Info label="Timezone" value={String(calendars.rows.find(r => r.id === values.businessCalendarId)?.timeZone ?? '')} />
                                <Info label="Working hours" value={`${calendars.rows.find(r => r.id === values.businessCalendarId)?.workStart ?? '—'} – ${calendars.rows.find(r => r.id === values.businessCalendarId)?.workEnd ?? '—'}`} />
                            </>}
                            {!calendars.loading && !calendars.rows.length && !calendars.error && <div className="note-strip">Create a business calendar under Platform → Calendars first. Save your draft before leaving.</div>}
                        </>}

                        {step === 6 && <>
                            <p>Review your settings before submitting the project.</p>
                            <div className="onboarding-grid">
                                <div>
                                    <Info label="Project" value={values.name} />
                                    <Info label="Code" value={values.code} />
                                    <Info label="Reference" value={values.referencePrefix} />
                                    <Info label="Language" value={values.defaultLanguage} />
                                    <Info label="Owner" value={values.owner} />
                                </div>
                                <div>
                                    <Info label="Template" value={templateName} />
                                    <Info label="Admins" value={users.rows.filter(u => values.adminIds.includes(u.id)).map(u => String(u.name)).join(', ')} />
                                    <Info label="Data source" value={String(sourceName ?? 'None')} />
                                    <Info label="Calendar" value={String(calendarName ?? '')} />
                                    <Info label="Custom labels" value={values.terminologyItems.length} />
                                </div>
                            </div>
                            <Info label="Description" value={values.description} />
                            <div className="note-strip" style={{ marginTop: 16 }}>Submits the Onboard API. Project status is controlled separately by the backend.</div>
                        </>}

                    </Form>

                    {error && <Alert showIcon type="error" message={error} style={{ marginTop: 16 }} />}

                </Panel>

                <div className="wizard-controls">
                    <Space wrap>
                        <Button disabled={step === 0 || busy} icon={<ArrowLeftOutlined />} onClick={() => move(step - 1)}>Back</Button>
                        <Button disabled={busy} onClick={saveDraft}>Save draft</Button>
                        <span className="helper-text">Saved locally · not submitted</span>
                    </Space>
                    {step === steps.length - 1 ? <Button type="primary" loading={busy} onClick={() => void onboard()}>Onboard project <CheckOutlined /></Button> : <Button type="primary" onClick={advance}>Continue <ArrowRightOutlined /></Button>}
                </div>

            </div>

        </div>

    </>;
}
