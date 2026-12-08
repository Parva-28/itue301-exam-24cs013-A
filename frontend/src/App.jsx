import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import NavBar from './components/NavBar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import LoginPage from './pages/LoginPage.jsx';
import BookParcelPage from './pages/BookParcelPage.jsx';
import MyParcelsPage from './pages/MyParcelsPage.jsx';

// React.lazy + dynamic import() makes Vite put each of these in its own chunk
const AgentPanel = lazy(() => import('./pages/AgentPanel.jsx'));
const TrackPage = lazy(() => import('./pages/TrackPage.jsx')); // brings the map library

const loading = (text) => <p className="container notice mono">{text}</p>;

export default function App() {
  return (
    <>
      <NavBar />
      <main>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route
            path="/book"
            element={
              <ProtectedRoute role="customer">
                <BookParcelPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-parcels"
            element={
              <ProtectedRoute role="customer">
                <MyParcelsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/agent"
            element={
              <ProtectedRoute role="agent">
                <Suspense fallback={loading('Loading agent tools…')}>
                  <AgentPanel />
                </Suspense>
              </ProtectedRoute>
            }
          />
          {['/track', '/track/:trackingId'].map((path) => (
            <Route
              key={path}
              path={path}
              element={
                <Suspense fallback={loading('Loading map…')}>
                  <TrackPage />
                </Suspense>
              }
            />
          ))}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
