import { Routes, Route, Navigate } from 'react-router-dom';
import { Alert } from 'antd';
import { useSession } from '../features/auth/SessionProvider';
import LoginPage from '../features/auth/LoginPage';
import ProjectWorkspace from '../features/auth/ProjectWorkspace';
import AppLayout from '../layouts/AppLayout';
import ProjectsPage from '../features/projects/ProjectsPage';
import OnboardingPage from '../features/projects/OnboardingPage';
import ModulePage from '../features/users/ModulePage';
import { users } from '../features/config';
import RolesPage from '../features/roles/RolesPage';
import LookupsPage from '../features/lookups/LookupsPage';
import SourcesPage from '../features/data-sources/SourcesPage';
import CalendarsPage from '../features/calendars/CalendarsPage_old';
import FieldTypesPage from '../features/field-types/FieldTypesPage';
export function AppRouter() {
    const { session, setSession, logout } = useSession();
    // Username-only lookup is not real authentication. Never deploy this to production.
    if (!import.meta.env.DEV) {
        return <Alert type="warning" message="Real authentication required for production API access." />;
    }
    if (!session) {
        return (<Routes>

            <Route path="/login" element={<LoginPage onLogin={setSession} />} />

            <Route path="*" element={<Navigate to="/login" replace />} />

        </Routes>);
    }
    const userId = session.user.id;
    const platformAccess = session.isPlatformAdmin && session.projectId === null;
    const landing = platformAccess ? '/platform/projects' : '/platform/workspace';
    return (<Routes>

        <Route path="/login" element={<Navigate to={landing} replace />} />

        <Route path="/" element={<Navigate to={landing} replace />} />

        <Route path="/platform" element={<AppLayout session={session} onSessionChange={setSession} onLogout={logout} />}>

            <Route index element={<Navigate to={landing} replace />} />

            <Route path="workspace" element={session.projectId !== null ? <ProjectWorkspace session={session} /> : <Navigate to={landing} replace />} />

            {platformAccess && <>

                <Route path="projects" element={<ProjectsPage userId={userId} />} />

                <Route path="projects/new" element={<OnboardingPage userId={userId} />} />

                <Route path="users" element={<ModulePage config={users} userId={userId} />} />

                <Route path="roles" element={<RolesPage userId={userId} initialProjectId={0} />} />

                <Route path="lookups" element={<LookupsPage userId={userId} />} />

                <Route path="data-sources" element={<SourcesPage userId={userId} />} />

                <Route path="calendars" element={<CalendarsPage userId={userId} />} />

                <Route path="field-types" element={<FieldTypesPage userId={userId} />} />

            </>}

            <Route path="*" element={<Navigate to={landing} replace />} />

        </Route>

        <Route path="*" element={<Navigate to={landing} replace />} />

    </Routes>);
}
