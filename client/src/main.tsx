import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import AppSplash from './components/AppSplash';
import CompatGate from './components/CompatGate';
import ErrorBoundary from './components/ErrorBoundary';
import './theme.css';
import './glass.css';
import './layout.css';
import './components.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary title="积微启动失败">
      <BrowserRouter>
        {/* 启动页放在 CompatGate 里面：兼容性闸门报错时不能让启动页盖住错误页 */}
        <CompatGate>
          <App />
          <AppSplash />
        </CompatGate>
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>
);
