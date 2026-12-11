import { Alert, Table, Tag } from 'antd';
import { PageHeader, Panel } from '../../components/UI';
import type { Permission, Session } from './session';
// Only the rights returned by the documented API are displayed here.
export default function ProjectWorkspace({ session }: {
    session: Session;
}) {
    return <>
        <PageHeader title={session.projectName || 'Project workspace'} description="Effective project permissions" />
        <Panel>
            <Alert type="info" message="Project business screens require their own API contracts." style={{ marginBottom: 16 }} />
            <Table<Permission> rowKey={p => `${p.permissionId}-${p.roleId}`} dataSource={session.permissions} columns={[{ title: 'Permission', dataIndex: 'permissionName' }, { title: 'Terminology', dataIndex: 'terminologyPlural' }, { title: 'Role', dataIndex: 'roleName' }, {
                title: 'Visibility', render: (_, p) => <Tag color={p.isVisible ? 'green' : 'default'}>
                    {p.isVisible ? 'Visible' : 'Hidden'}
                </Tag>
            }]} />
        </Panel>
    </>;
}
