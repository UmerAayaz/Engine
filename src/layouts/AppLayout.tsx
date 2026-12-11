import { endpoints } from '../api/endpoints';
import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Button, Tooltip, Input, Avatar, Tag, Dropdown, Select, Alert } from 'antd';
import { MenuFoldOutlined, MenuUnfoldOutlined, SearchOutlined, LogoutOutlined, SwapOutlined } from '@ant-design/icons';
import { platformMenu } from '../app/navigation';
import { useRows } from '../api/useRows';
import { switchWorkspace } from '../features/auth/session';
import { errorText } from '../api/httpClient';
import type { Session } from '../features/auth/session';
export default function AppLayout({ session, onLogout, onSessionChange }: {
    session: Session;
    onLogout: () => void;
    onSessionChange: (session: Session) => void;
}) {
    const [collapsed, setCollapsed] = useState(false); 
    const location = useLocation(); 
    const navigate = useNavigate(); 
    const projects = useRows(endpoints.projects.list, {}, 'GET', session.isPlatformAdmin); 
    const [switching, setSwitching] = useState(false); 
    const [switchError, setSwitchError] = useState(''); 
    const global = session.isPlatformAdmin && session.projectId === null; 
    const menu = global ? platformMenu : [{ label: 'Project workspace', path: '/platform/workspace', icon: <SwapOutlined /> }]; 
    async function changeProject(id: number) {
        if (switching)
            return; 
        setSwitching(true); 
        setSwitchError(''); 
        try {
                const project = projects.rows.find(p => p.id === id);
                const next = await switchWorkspace(session, id === 0 ? null : id, id ? String(project?.name ?? `Project ${id}`) : null);
                onSessionChange(next);
                navigate(id ? '/platform/workspace' : '/platform/projects');
            }
        catch (e) {
            setSwitchError(errorText(e));
        }
        finally {
            setSwitching(false);
        }
    } 
    const active = menu.find(m => m.path === location.pathname); 
    return <div className="app-shell">
        <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
            <Link className="brand-area" to={global ? "/platform/projects" : "/platform/workspace"}>
                <span className="brand-mark" style={{ background: '#111827' }}>W</span>
                {!collapsed && <span className="brand-text">
                    <strong>Workflow Platform</strong>
                    <small>Organization workspace</small>
                </span>}
            </Link>
            <nav className="sidebar-nav">
                <div className="sidebar-section">
                    <div className="sidebar-section-title">
                        {collapsed ? '·' : global ? 'PLATFORM' : 'PROJECT'}
                    </div>
                    {menu.map(item => <Tooltip key={item.path} title={collapsed ? item.label : undefined} placement="right">
                        <NavLink end to={item.path} aria-label={item.label} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                            <span className="nav-icon">
                                {item.icon}
                            </span>
                            {!collapsed && <span>
                                {item.label}
                            </span>}
                        </NavLink>
                    </Tooltip>)}
                </div>
            </nav>
            <div className="sidebar-bottom">
                <Button type="text" size="small" aria-label="Toggle sidebar" onClick={() => setCollapsed(v => !v)} icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />} />
                {!collapsed && <span>Workflow Platform · TSX</span>}
            </div>
        </aside>
        <div className="main-column">
            <header className="top-header">
                <div className="breadcrumb-text">
                    <span>
                        {global ? 'Platform' : session.projectName}
                    </span>
                    <span className="slash">/</span>
                    <span>
                        {active?.label ?? 'Workflow Platform'}
                    </span>
                </div>
                <div className="header-right">
                    <Tag color="purple" className="demo-tag">Simulated sign-in</Tag>
                    {global && <Input className="header-search" prefix={<SearchOutlined />} placeholder="Search projects" onPressEnter={e => navigate('/platform/projects?search=' + encodeURIComponent(e.currentTarget.value))} />}
                    {session.isPlatformAdmin && <Select aria-label="Workspace" style={{ width: 220 }} value={session.projectId ?? 0} loading={switching || projects.loading} disabled={switching} options={[{ value: 0, label: "Platform workspace" }, ...projects.rows.map(p => ({ value: p.id, label: String(p.name) }))]} onDropdownVisibleChange={open => {
                        if (open)
                            void projects.reload();
                    }} onChange={id => void changeProject(id)} />}
                    <Dropdown trigger={['click']} menu={{
                        items: [{ key: 'project', label: session.projectName ?? 'Platform workspace', disabled: true }, { key: 'rights', label: `${session.permissions.filter(p => p.isVisible).length} visible permissions`, disabled: true }, { type: 'divider' }, { key: 'logout', icon: <LogoutOutlined />, label: 'Sign out', disabled: switching }], onClick: ({ key }) => {
                            if (key === 'logout')
                                onLogout();
                        }
                    }}>
                        <Button type="text" style={{ height: 'auto', padding: '4px 8px' }}>
                            <span className="header-user">
                                <Avatar style={{ background: '#FEF2F2', color: '#DC2626' }}>
                                    {session.user.name.split(/[ .]+/).map(v => v[0]).slice(0, 2).join('').toUpperCase()}
                                </Avatar>
                                <span className="header-user-text" style={{ textAlign: 'left' }}>
                                    <strong>
                                        {session.user.name}
                                    </strong>
                                    <span>
                                        {session.roles.join(', ')}
                                    </span>
                                </span>
                            </span>
                        </Button>
                    </Dropdown>
                </div>
            </header>
            <main className="main-content">
                {(switchError || projects.error) && <Alert type="error" message={switchError || projects.error} style={{ marginBottom: 12 }} />}
                <Outlet />
            </main>
        </div>
    </div>;
}
