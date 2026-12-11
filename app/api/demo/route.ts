// Health probe for the hosted demo target: reports which guard engine is available and
// runs one decision so a deployment can be verified without opening the console.
import { NATIVE_TARGET_LABEL, PORT_TARGET_LABEL, nativeBinaryAvailable, spawnNativeSimulator, nativeDecisionToMessage } from '@/lib/server-live';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function GET() {
  const engine = nativeBinaryAvailable() ? 'native' : 'port';
  const label = engine === 'native' ? NATIVE_TARGET_LABEL : PORT_TARGET_LABEL;
  if (engine === 'port') {
    return Response.json({ ok: true, engine, target: label, note: 'TypeScript port; run the parity test to confirm it matches the native C guard.' });
  }
  return new Promise<Response>((resolve) => {
    const sim = spawnNativeSimulator('collision', 3, 0);
    let out = '';
    sim.stdout.on('data', (chunk: Buffer) => { out += chunk.toString('utf8'); });
    sim.on('error', (error) => resolve(Response.json({ ok: false, engine, error: String(error) }, { status: 500 })));
    sim.on('close', () => {
      const decisions = out.split('\n').filter((line) => line.startsWith('{')).map((line) => JSON.parse(line) as Record<string, unknown>);
      const first = decisions.map(nativeDecisionToMessage).find((entry) => entry !== null);
      resolve(Response.json({ ok: true, engine, target: label, first_decision: first }));
    });
  });
}
