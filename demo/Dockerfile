# Public live demo target for Parry.
#
# Builds the native host simulator and runs it beside the Node bridge, so the
# deployed website can show real LIVE telemetry and accept judge scenario
# controls. This is a HOST simulator target, not QNX; the UI labels it as such.
#
#   docker build -f demo/Dockerfile -t parry-demo-target .
#   docker run -p 8787:8787 parry-demo-target

FROM debian:bookworm AS native
RUN apt-get update && apt-get install -y --no-install-recommends build-essential make && rm -rf /var/lib/apt/lists/*
WORKDIR /src
COPY qnx ./qnx
RUN make -C qnx all

FROM node:22-bookworm-slim
WORKDIR /app
COPY --from=native /src/qnx/build/host/parry_sim /app/qnx/build/host/parry_sim
COPY bridge ./bridge
COPY fixtures ./fixtures
COPY package.json ./
ENV BRIDGE_HOST=0.0.0.0 \
    BRIDGE_PORT=8787 \
    QNX_TARGET_HOST=127.0.0.1 \
    QNX_TELEMETRY_PORT=9700 \
    QNX_CONTROL_PORT=9701 \
    BRIDGE_TARGET_LABEL=host-simulator
EXPOSE 8787
# One supervisor process starts the simulator, waits for its ports, then runs the bridge.
COPY demo/entrypoint.sh /app/demo/entrypoint.sh
RUN chmod +x /app/demo/entrypoint.sh
CMD ["/app/demo/entrypoint.sh"]
