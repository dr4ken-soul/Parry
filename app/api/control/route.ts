export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const scenarios = new Set(['baseline_safe', 'joint_limit', 'collision', 'cpu_stress']);

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch {
    return Response.json({ error: 'invalid_json', message: 'Request body must be JSON.' }, { status: 400 });
  }
  if (!body || typeof body !== 'object') {
    return Response.json({ error: 'invalid_action', message: 'A control action is required.' }, { status: 400 });
  }
  const action = body as Record<string, unknown>;
  const validScenario = action.action === 'scenario' && typeof action.name === 'string' && scenarios.has(action.name);
  const validStop = action.action === 'stop';
  const validStress = action.action === 'stress' && typeof action.on === 'boolean';
  if (!validScenario && !validStop && !validStress) {
    return Response.json({ error: 'unknown_action', message: 'Use a named scenario, stop, or a boolean stress action.' }, { status: 400 });
  }

  const bridge = process.env.BRIDGE_URL || 'http://127.0.0.1:8787';
  try {
    const response = await fetch(`${bridge}/control`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(action),
      cache: 'no-store',
      signal: AbortSignal.timeout(2500),
    });
    const text = await response.text();
    return new Response(text, { status: response.status, headers: { 'content-type': response.headers.get('content-type') || 'application/json', 'cache-control': 'no-store' } });
  } catch {
    return Response.json({ error: 'bridge_unavailable', message: 'Scenario controls require the local Parry bridge and QNX target. REPLAY remains view-only.' }, { status: 503 });
  }
}
