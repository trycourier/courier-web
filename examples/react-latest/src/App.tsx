import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Examples from './Examples';
import Home from './Home';
import Layout from './Layout';
import { examples } from './catalog';
import ToastCustom from './ToastCustom';
import PhotoShootCustomRender from './PhotoShootCustomRender';
import PhotoShootDelivered from './PhotoShootDelivered';
import PhotoShootInbox from './PhotoShootInbox';
import PhotoShootPopup from './PhotoShootPopup';
import PhotoShootPreferences from './PhotoShootPreferences';
import PhotoShootPreferencesTheme from './PhotoShootPreferencesTheme';
import PhotoShootSplit from './PhotoShootSplit';
import PhotoShootTheme from './PhotoShootTheme';
import PhotoShootToast from './PhotoShootToast';
import PhotoShootToastTheme from './PhotoShootToastTheme';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/examples" element={<Examples />} />
          {examples.map(example => (
            <Route key={example.path} path={example.path} element={example.element} />
          ))}
          {/* Older links point here. */}
          <Route path="/examples/toast" element={<ToastCustom />} />
        </Route>

        {/* 788x444 stages with built-in sample data, used for docs and site screenshots.
            Not in the catalog. */}
        <Route path="/examples/photo-shoot/inbox" element={<PhotoShootInbox />} />
        <Route path="/examples/photo-shoot/popup" element={<PhotoShootPopup />} />
        <Route path="/examples/photo-shoot/split" element={<PhotoShootSplit />} />
        <Route path="/examples/photo-shoot/delivered" element={<PhotoShootDelivered />} />
        <Route path="/examples/photo-shoot/theme" element={<PhotoShootTheme />} />
        <Route path="/examples/photo-shoot/custom-render" element={<PhotoShootCustomRender />} />
        <Route path="/examples/photo-shoot/toast" element={<PhotoShootToast />} />
        <Route path="/examples/photo-shoot/toast-theme" element={<PhotoShootToastTheme />} />
        <Route path="/examples/photo-shoot/preferences" element={<PhotoShootPreferences />} />
        <Route path="/examples/photo-shoot/preferences-theme" element={<PhotoShootPreferencesTheme />} />
      </Routes>
    </BrowserRouter>
  );
}
