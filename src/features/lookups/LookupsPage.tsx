import { endpoints } from '../../api/endpoints';
import { useState } from 'react';
import { Alert, App, Button, Empty, Input, InputNumber, Modal, Select, Space, Table, Tag } from 'antd';
import { EditOutlined, PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { PageHeader, Panel, FormModal } from '../../components/UI';
import { RecordList } from '../../components/RecordList';
import { useRows } from '../../api/useRows';
import { request, errorText } from '../../api/httpClient';
import type { Row, Values } from '../../api/httpClient';
import { lookups } from '../config';
type ItemDraft = {
    id: number;
    label: string;
    code: string;
    parentItemId: number;
    sortOrder: number;
    attributesJson: string;
};
function blankItem(): ItemDraft { 
    return { id: 0, label: '', code: '', parentItemId: 0, sortOrder: 1, attributesJson: '' }; }
export default function LookupsPage({ userId }: {
    userId: number;
}) {
    const lists = useRows(endpoints.lookups.list);
    const projects = useRows(endpoints.projects.list);
    const [picked, setPicked] = useState<number>();
    const current = lists.rows.find(r => r.id === picked) ?? lists.rows[0];
    const [editing, setEditing] = useState<Values | null>(null);
    return <>
        <PageHeader title="Lookup manager" description="Create reusable lists and optionally link child lists to parent lists for cascading dropdowns." actions={<Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing({ id: 0, parentListId: 0 })}>New list</Button>} />

        <div className="two-column management-split">
            <RecordList title="LISTS" {...lists} selected={current?.id} onSelect={setPicked} onNew={() => setEditing({ id: 0, parentListId: 0 })} subtitle={r => `${r.itemsCount ?? 0} items · ${r.code}${r.parentListId ? ' · Child list' : ''}`} />

            {current ? <LookupDetails key={current.id} row={current} userId={userId} onEdit={() => setEditing({ ...current, parentListId: current.parentListId ?? 0 })} onSaved={lists.reload} /> : <Panel>
                <Empty description="Select or create a lookup list" />
            </Panel>}

        </div>

        {editing && <FormModal title={editing.id ? 'Edit lookup list' : 'Create lookup list'} initial={editing} fields={lookups.fields!.map(f => f.name === 'parentListId' ? { ...f, kind: 'select' as const, label: 'Parent lookup list (optional)', options: [{ label: 'No parent list · standalone', value: 0 }, ...lists.rows.filter(r => r.id !== editing.id).map(r => ({ label: String(r.name), value: r.id }))] } : f.name === 'projectId' ? { ...f, kind: 'select' as const, options: projects.rows.map(r => ({ label: String(r.name), value: r.id })) } : f)} onClose={() => setEditing(null)} onSave={async (v) => { 
            await request('POST', endpoints.lookups.save, { id: v.id ?? 0, projectId: v.projectId, code: v.code, name: v.name, parentListId: v.parentListId ?? 0, userId }); 
            await lists.reload(); }} />}

    </>;
}
function LookupDetails({ row, userId, onEdit, onSaved }: {
    row: Row;
    userId: number;
    onEdit: () => void;
    onSaved: () => Promise<void>;
}) {
    const items = useRows(endpoints.lookups.items, { id: row.id });
    const parents = useRows(endpoints.lookups.items, { id: Number(row.parentListId ?? 0) }, 'GET', Boolean(row.parentListId));
    const [drafts, setDrafts] = useState<ItemDraft[] | null>(null);
    const [busy, setBusy] = useState(false);
    const { message } = App.useApp();
    function edit(item: Row) { 
        setDrafts([{ id: item.id, label: String(item.name ?? ''), code: String(item.code ?? ''), parentItemId: Number(item.parentItemId ?? 0), sortOrder: Number(item.sortOrder ?? 1), attributesJson: String(item.attributesJson ?? '') }]); }
    function patch(i: number, values: Partial<ItemDraft>) { 
        setDrafts(old => old?.map((d, n) => n === i ? { ...d, ...values } : d) ?? null); }
    async function save() {
        if (!drafts?.length || drafts.some(d => !d.label.trim() || !d.code.trim())) {
            message.error('Enter a label and verified code for every item.');
            return;
        } 
        setBusy(true); 
        try {
            await request('POST', endpoints.lookups.saveItems, { lookupListId: row.id, userId, items: drafts });
            setDrafts(null);
            await items.reload();
            await onSaved();
            message.success('Items saved');
        }
        catch (e) {
            message.error(errorText(e));
        }
        finally {
            setBusy(false);
        }
    }
    return <div className="case-type-main">
        <div className="case-type-toolbar">
            <div>
                <h2>
                    {String(row.name)}
                </h2>
                <div className="helper-text">
                    {String(row.code)}
                    {row.parentListName ? ` · Parent: ${row.parentListName}` : ''}
                </div>
            </div>
            <Space wrap>
                <Button icon={<EditOutlined />} onClick={onEdit}>Edit list</Button>
                <Button onClick={() => setDrafts([blankItem(), { ...blankItem(), sortOrder: 2 }])}>Add multiple</Button>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => setDrafts([blankItem()])}>Add item</Button>
            </Space>
        </div>

        <Tag style={{ padding: '5px 10px', marginBottom: 12 }}>Total items: <strong>
            {items.rows.length}
        </strong></Tag>

        {Boolean(row.parentListId) && <div className="note-strip" style={{ marginBottom: 12 }}>This list depends on <b>
            {String(row.parentListName)}
        </b>. Choose the matching parent item when adding a child value.</div>}

        <Panel padding={false}>
            {items.error && <Alert type="error" message={items.error} />}
            <Table<Row> rowKey="id" loading={items.loading} pagination={false} scroll={{ x: 500 }} dataSource={[...items.rows].sort((a, b) => Number(a.sortOrder) - Number(b.sortOrder))} columns={[{
                title: 'Item', dataIndex: 'name', render: v => <b>
                    {v}
                </b>
            }, { title: 'Code', dataIndex: 'code', render: v => v ?? '—' }, ...(row.parentListId ? [{ title: 'Parent item', dataIndex: 'parentName' }] : []), { title: 'Sort', dataIndex: 'sortOrder' }, { title: '', render: (_, r) => <Button type="link" icon={<EditOutlined />} onClick={() => edit(r)}>Edit</Button> }]} locale={{ emptyText: 'No items yet. Add the first one.' }} />
        </Panel>

        {drafts && <Modal open width={850} title={`Lookup items · ${row.name}`} okText="Save items" confirmLoading={busy} onOk={() => void save()} onCancel={() => !busy && setDrafts(null)}>
            <p className="helper-text">Existing item codes and attributes may not be returned by ItemsGet. Verify them before saving edits.</p>
            {parents.error && Boolean(row.parentListId) && <Alert type="error" message={parents.error} />}
            <div className="management-editor">
                {drafts.map((d, i) => <div className="management-editor-row" key={i}>
                    <div className="management-fields">
                        <label>Item label<Input value={d.label} onChange={e => patch(i, { label: e.target.value })} /></label>
                        <label>Item code<Input value={d.code} onChange={e => patch(i, { code: e.target.value })} /></label>
                        <label>Sort order<InputNumber min={1} value={d.sortOrder} onChange={v => patch(i, { sortOrder: v ?? 1 })} style={{ width: '100%' }} /></label>
                        {Boolean(row.parentListId) && <label>Parent item<Select value={d.parentItemId} onChange={v => patch(i, { parentItemId: v })} options={[{ label: 'None', value: 0 }, ...parents.rows.map(r => ({ label: String(r.name), value: r.id }))]} style={{ width: '100%' }} /></label>}
                        <label>Attributes JSON<Input value={d.attributesJson} onChange={e => patch(i, { attributesJson: e.target.value })} /></label>
                    </div>
                    <Button danger type="text" icon={<DeleteOutlined />} disabled={drafts.length === 1} onClick={() => setDrafts(old => old!.filter((_, n) => n !== i))} />
                </div>)}
            </div>
            <Button icon={<PlusOutlined />} onClick={() => setDrafts(old => [...old!, { ...blankItem(), sortOrder: old!.length + 1 }])}>Add row</Button>
        </Modal>}

    </div>;
}
