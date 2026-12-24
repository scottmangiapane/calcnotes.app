import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import App from './App';
import { macApp } from './desktop-app';
import SettingsWindow from './SettingsWindow';

const Root = (macApp && location.search === '?settings') ? SettingsWindow : App;

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Root />
  </StrictMode>
);
