import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Examples from './Examples';
import Home from './Home';
import Layout from './Layout';
import { examples } from './catalog';
import ToastCustom from './ToastCustom';

export default function App() {
  return (
    // Opt in to React Router v7 behavior now, which also silences its upgrade warnings.
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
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
      </Routes>
    </BrowserRouter>
  );
}
