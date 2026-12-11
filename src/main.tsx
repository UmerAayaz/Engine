import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ConfigProvider, App as AntApp } from 'antd';
import { BrowserRouter } from 'react-router-dom';
import { theme } from './app/theme';
import App from './App';
import './index.css';
createRoot(document.getElementById('root')!).render(<StrictMode>
    <ConfigProvider theme={theme}>
        <AntApp>
            <BrowserRouter>
                <App />
            </BrowserRouter>
        </AntApp>
    </ConfigProvider>
</StrictMode>);
