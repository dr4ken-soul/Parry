import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Docs', description: 'Build, run and integrate the Parry QNX motion-safety guard.' };

function Code({ children }: { children: string }) {
  return <pre className="scrollbar-hidden mt-4 overflow-x-auto rounded-[2px] border border-[var(--line)] bg-[var(--bg)] p-4 font-[family-name:var(--font-mono)] text-[12px] leading-6 text-[var(--ink-soft)]"><code>{children}</code></pre>;
}

function Section({ id, eyebrow, title, children }: { id: string; eyebrow: string; title: string; children: React.ReactNode }) {
  return <section id={id} className="scroll-mt-24 border-t border-[var(--line)] py-10"><p className="meta-label">{eyebrow}</p><h2 className="mt-3 text-[20px] font-semibold md:text-[24px]">{title}</h2><div className="prose-measure mt-5 text-[15px] leading-7 text-[var(--ink-soft)]">{children}</div></section>;
}

export default function DocsPage() {
  return (
    <main id="main" className="page-enter min-h-dvh pt-14">
      <div className="shell pb-20 pt-16 md:pt-20">
        <p className="meta-label">Documentation</p>
        <h1 className="mt-3 font-[family-name:var(--font-sans)] text-[32px] font-semibold leading-[1.08] tracking-[-0.02em] md:text-[44px]">Build a guard you can inspect.</h1>
        <p className="prose-measure mt-5 text-[16px] leading-[1.6] text-[var(--ink-soft)]">The browser console and the QNX target are separate processes. Use the hosted site for labelled replay; use a local checkout, bridge and QEMU target for live control and measurement.</p>

        <Section id="build" eyebrow="01" title="Build and run">
          <p>Install QNX SDP 8.0 through QNX Everywhere, QEMU x86_64, Node.js 20+, Python 3.10+ with NumPy, and Blender. No runtime API keys are used. QNX SDP itself requires the appropriate QNX registration and installation. The optional <code>npm run qnx:setup</code> path automates the licensed headless install after the four installer fields in <code>.env</code> are supplied.</p>
          <Code>{`git clone https://github.com/dr4ken-soul/Parry.git
cd Parry
npm install
cp .env.example .env
# Set QNX_SDP_ROOT and QNX_QEMU_IMAGE for your installation.
source "$QNX_SDP_ROOT/qnxsdp-env.sh"
make -C qnx qnx
npm run bridge
# In another terminal:
npm run dev`}</Code>
          <p>Boot the QNX image with ports 9700 and 9701 forwarded. The exact image path is machine-specific and is never committed as a credential.</p>
          <Code>{`qemu-system-x86_64 \\
  -m 1024 -nographic \\
  -drive file="$QNX_QEMU_IMAGE",format=raw \\
  -netdev user,id=n1,hostfwd=tcp::9700-:9700,hostfwd=tcp::9701-:9701 \\
  -device e1000,netdev=n1`}</Code>
          <p>Open <code>http://localhost:3000/console</code>. <strong>Live</strong> means the browser is receiving target telemetry. <strong>REPLAY</strong> means the bridge or target is unavailable and the dated fixture is being shown.</p>
        </Section>

        <Section id="api" eyebrow="02" title="The /dev/parry API">
          <p>Parry uses the QNX resource-manager framework. A controller opens <code>/dev/parry</code> instead of the actuator endpoint. The guard uses the resmgr/iofunc/devctl path to evaluate commands before forwarding them.</p>
          <div className="mt-5 overflow-x-auto border border-[var(--line)]">
            <table className="w-full min-w-[620px] border-collapse font-[family-name:var(--font-mono)] text-[12px]"><thead><tr className="border-b border-[var(--line)] text-left text-[var(--ink-muted)]"><th className="p-3 font-normal">Command</th><th className="p-3 font-normal">Input</th><th className="p-3 font-normal">Result</th></tr></thead><tbody>
              <tr className="border-b border-[var(--line)]"><td className="p-3">write / command message</td><td className="p-3">Joint state, velocities, setpoints</td><td className="p-3">Byte-identical passthrough in the golden path</td></tr>
              <tr className="border-b border-[var(--line)]"><td className="p-3">PARRY_DEVCTL_GUARD</td><td className="p-3">Current command packet</td><td className="p-3">pass, limit or veto + reason + measured latency</td></tr>
              <tr className="border-b border-[var(--line)]"><td className="p-3">PARRY_DEVCTL_GET_STATS</td><td className="p-3">None</td><td className="p-3">Guard verdict counters and last decision</td></tr>
              <tr><td className="p-3">scenario control</td><td className="p-3">baseline_safe, joint_limit, collision, cpu_stress</td><td className="p-3">Local simulation only</td></tr>
            </tbody></table>
          </div>
          <p className="mt-5">Reason codes are <code>joint_limit</code>, <code>velocity</code>, <code>collision</code>, <code>workspace</code>, and <code>payload</code>. A veto does not alter and forward the blocked command; the plant receives nothing. A limit returns the exact clamped command.</p>
        </Section>

        <Section id="integration" eyebrow="03" title="Integration">
          <p>The plug-and-play contract is the file-descriptor swap. Existing controller logic keeps its command format; the actuator descriptor is replaced with Parry’s guard node.</p>
          <Code>{`// Before: actuator_fd = open("/dev/actuator", O_WRONLY);
// After: evaluate each command at the guard node.
int guard_fd = open("/dev/parry", O_WRONLY);
if (guard_fd < 0) {
  // Fail closed or follow the controller's explicit safety policy.
}`}</Code>
          <p>The 100 µs value is a design budget. Production evidence uses measured <code>ClockCycles()</code> values from the QNX harness, not the budget figure.</p>
        </Section>

        <Section id="bench" eyebrow="04" title="Benchmarks">
          <p>The QNX harness measures the guard path with <code>ClockCycles()</code>. The Linux baseline uses <code>clock_gettime</code>. Both compute p50, p99, p99.9 and maximum from raw samples.</p>
          <Code>{`# Build for QNX, then run on the QNX target:
make -C qnx qnx
qnx/build/qnx-x86_64/parry_latency --output /tmp/qnx-results.json
qnx/build/qnx-x86_64/parry_sched_stress --output /tmp/qnx-sched.json

# Host baselines only; these are never labelled as QNX results:
npm run bench:host
npm run bench:sched`}</Code>
          <p><code>bench/results.json</code> is the only source for the main benchmark page. The separate scheduling artifact uses <code>priority-scheduling-not-aps</code>. If a target has not run, its result remains pending.</p>
        </Section>

        <Section id="codelab" eyebrow="05" title="Codelab">
          <p>The complete tutorial, <strong>Build a device-class safety guard on QNX 8.0</strong>, walks through the resource manager, model export, simulation, telemetry, timing and stress evidence.</p>
          <p><a className="btn-secondary mt-2" href="https://github.com/dr4ken-soul/Parry/tree/main/codelab">Open the codelab source</a></p>
        </Section>

        <Section id="licence" eyebrow="06" title="Licence and evidence">
          <p>Parry is released under the MIT licence. The target source uses resmgr_attach, iofunc/devctl, microkernel message passing, sporadic/priority scheduling, ClockCycles, slog2, BSD sockets, QEMU x86_64 and qcc. QNX SDP 8.0 networking uses io-sock. QNX OS 8.0 does not support adaptive partitioning, so this repository does not claim APS evidence.</p>
          <p>Fixture data is labelled REPLAY with its run date. No illustration is presented as product proof.</p>
        </Section>
      </div>
    </main>
  );
}
