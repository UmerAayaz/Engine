import { SessionProvider } from './features/auth/SessionProvider';
import { AppRouter } from './app/router';
export default function App() {
    return (<SessionProvider>

        <AppRouter />

    </SessionProvider>);
}
