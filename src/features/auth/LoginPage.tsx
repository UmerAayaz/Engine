import { useState } from 'react';
import { Alert, Button, Form, Input, Select } from 'antd';
import { ArrowRightOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { errorText } from '../../api/httpClient';
import { endpoints } from '../../api/endpoints';
import { useRows } from '../../api/useRows';
import { login } from './session';
import type { Session } from './session';
interface LoginFields {
    username: string;
    projectId?: number;
}
export default function LoginPage({ onLogin }: {
    onLogin: (session: Session) => void;
}) {
    const projects = useRows(endpoints.projects.list);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    async function handleLogin(values: LoginFields) {
        if (busy)
            return;
        const username = values.username.trim();
        const projectId = values.projectId ?? null;
        const project = projects.rows.find(function findProject(row) { 
            return row.id === projectId; });
        if (!username || (projectId !== null && !project)) {
            setError('Enter a username and choose an available project, or leave it empty for platform sign-in.');
            return;
        }
        setBusy(true);
        setError('');
        try {
            const session = await login(username, projectId, project ? String(project.name) : null);
            onLogin(session);
        }
        catch (error) {
            setError(errorText(error));
        }
        finally {
            setBusy(false);
        }
    }
    return (<div className="login-page">

        <div className="login-decoration">

            <div className="big-logo">Bank xyz Ltd</div>

            <h1>Build every process.<br />Without rebuilding your platform.</h1>

            <p>One workspace for projects, forms, workflows, teams and configurations.</p>

            <div className="login-decoration-foot">Workflow Platform</div>

        </div>

        <div className="login-panel">

            <div className="login-box">

                <div className="login-symbol">
                    <SafetyCertificateOutlined />
                </div>

                <h2>Welcome back</h2>

                <p>Enter your directory username to continue.</p>

                <Form<LoginFields> layout="vertical" onFinish={handleLogin} disabled={busy} requiredMark={false}>

                    <Form.Item name="username" label="Username" rules={[{ required: true, whitespace: true, message: 'Enter your username' }]}>

                        <Input size="large" autoFocus placeholder="Enter username" autoComplete="username" />

                    </Form.Item>

                    <Form.Item name="projectId" label="Project (optional)" extra="Leave blank for Platform Admin sign-in.">

                        <Select size="large" allowClear showSearch optionFilterProp="label" placeholder="Select project" loading={projects.loading} options={projects.rows.map(function toOption(row) { 
                            return { value: row.id, label: String(row.name) }; })} notFoundContent={projects.loading ? 'Loading projects...' : 'No projects available'} />

                    </Form.Item>

                    {projects.error && <Alert type="warning" message="Projects could not load. Platform sign-in is still available." description={projects.error} action={<Button size="small" onClick={projects.reload}>Retry</Button>} style={{ marginBottom: 12 }} />}

                    {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} />}

                    <Button type="primary" size="large" block htmlType="submit" loading={busy}>Sign in <ArrowRightOutlined /></Button>

                </Form>

                <p className="helper-text" style={{ marginTop: 24 }}>Development identity simulation only. No password or token is verified.</p>

            </div>

        </div>

    </div>);
}
