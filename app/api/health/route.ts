export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({
    service: 'parry-web',
    bridgeConfigured: Boolean(process.env.BRIDGE_URL),
    qnxTargetConfigured: Boolean(process.env.QNX_TARGET_HOST),
    fixtureMode: 'labelled-replay-available',
  }, { headers: { 'cache-control': 'no-store' } });
}
