export const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3333').replace(
  /\/$/,
  '',
);

export const SEED_IDS = {
  farmEucaliptoId: '33000000-0000-4000-8000-000000000001',
  farmSerraAltaId: '33000000-0000-4000-8000-000000000002',
  farmNovaId: '33000000-0000-4000-8000-000000000003',
  plotT01ClonalId: '34000000-0000-4000-8000-000000000001',
  plotT02PendenteId: '34000000-0000-4000-8000-000000000002',
  plotSerraT01Id: '34000000-0000-4000-8000-000000000003',
  plotNovaT01Id: '34000000-0000-4000-8000-000000000004',
  carbSchumacherId: '32000000-0000-4000-8000-000000000001',
  carbChaveId: '32000000-0000-4000-8000-000000000002',
};

export const CREDENTIALS_3VA = {
  superAdmin: {
    email: process.env.TEST_3VA_SUPERADMIN_EMAIL ?? 'superadmin.3va@glupta.local',
    password: process.env.TEST_3VA_SUPERADMIN_PASSWORD ?? 'Glupta3VA@2026',
  },
  admin: {
    email: process.env.TEST_3VA_ADMIN_EMAIL ?? 'admin.3va@glupta.local',
    password: process.env.TEST_3VA_ADMIN_PASSWORD ?? 'Glupta3VA@2026',
  },
  user: {
    email: process.env.TEST_3VA_USER_EMAIL ?? 'coletor.3va@glupta.local',
    password: process.env.TEST_3VA_USER_PASSWORD ?? 'Glupta3VA@2026',
  },
};

export async function getTokenFor(email: string, password: string): Promise<string> {
  const res = await fetch(`${API_URL}/auth/signin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(`Falha ao autenticar (${email}): ${res.status}`);
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

export async function getAdminToken(): Promise<string> {
  return getTokenFor(CREDENTIALS_3VA.admin.email, CREDENTIALS_3VA.admin.password);
}

export async function resetFarmCarbonConfigViaApi(farmId: string) {
  const token = await getAdminToken();
  await fetch(`${API_URL}/carbon/farms/${farmId}/config/reset`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function clearScenariosViaApi(farmId: string, plotId: string) {
  const token = await getAdminToken();
  const listRes = await fetch(`${API_URL}/carbon/farms/${farmId}/plots/${plotId}/scenarios`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!listRes.ok) return;
  const items = (await listRes.json()) as Array<{ id: string }>;
  for (const item of items) {
    await fetch(`${API_URL}/carbon/scenarios/${item.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  }
}

export async function deleteCarbonEquationByNameViaApi(name: string) {
  const token = await getAdminToken();
  const res = await fetch(`${API_URL}/carbon/equations`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return;
  const items = (await res.json()) as Array<{ id: string; name: string }>;
  for (const eq of items) {
    if (eq.name === name) {
      await fetch(`${API_URL}/carbon/equations/${eq.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  }
}
