const rawBaseUrl =
  (
    (import.meta.env.VITE_API_BASE_URL as string | undefined) ??
    (import.meta.env.VITE_API_URL as string | undefined) ??
    'http://localhost:5000/api'
  ).trim();
const rawMockFlag = (import.meta.env.VITE_USE_MOCK_API as string | undefined)?.trim().toLowerCase();

export const ENV = {
  apiBaseUrl: rawBaseUrl.replace(/\/+$/, ''),
  useMockApi: rawBaseUrl === '' || rawMockFlag === 'true',
  sessionStorageKey: 'slotgrid_auth_session_v1',
  mockDbStorageKey: 'slotgrid_mock_db_v1',
  requestTimeoutMs: 12000,
} as const;
