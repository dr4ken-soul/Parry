QCC ?= qcc
QNX_VARIANT ?= gcc_ntox86_64
BUILD := build/qnx-x86_64
CPPFLAGS += -Iinclude -Imodel
# gnu11 (not c11): QNX's public headers expose POSIX and QNX extensions — open(), write(),
# getopt(), SETIOV(), SCHED_SPORADIC and the sched_ss_* members — only outside strict ISO C.
# Under -std=c11 those declarations are hidden and the target build fails.
QCCFLAGS += -V$(QNX_VARIANT) -std=gnu11 -O2 -g -Wall -Wextra -Werror -Wpedantic -pthread
LDLIBS += -lm -lsocket -lslog2 -pthread

CORE_SOURCES := parry/guard.c model/model.c model/weights.c parry/timing.c sim/sim.c \
	telemetry/jsonl.c telemetry/control.c telemetry/network.c parry/aps.c
CORE_OBJECTS := $(CORE_SOURCES:%.c=$(BUILD)/%.o)
COMMON_OBJECTS := $(CORE_OBJECTS) $(BUILD)/sim/stress.o
BINARIES := $(BUILD)/parry_resmgr $(BUILD)/parry_sim $(BUILD)/parry_latency \
	$(BUILD)/parry_aps_stress $(BUILD)/parry_sched_stress $(BUILD)/parry_qnx_devctl_test

.PHONY: all check-environment clean
all: check-environment $(BINARIES)

check-environment:
	@command -v $(QCC) >/dev/null 2>&1 || { \
		echo "QNX build blocked: qcc not found. Install QNX SDP 8.0 and source qnxsdp-env.sh." >&2; \
		exit 2; \
	}
	@test -n "$(QNX_TARGET)" || { \
		echo "QNX build blocked: QNX_TARGET is unset. Source the SDP 8.0 qnxsdp-env.sh." >&2; \
		exit 2; \
	}

$(BUILD)/parry_resmgr: $(BUILD)/parry/resmgr.o $(COMMON_OBJECTS)
	$(QCC) $(QCCFLAGS) $^ $(LDLIBS) -o $@

$(BUILD)/parry_sim: $(BUILD)/sim/main.o $(COMMON_OBJECTS)
	$(QCC) $(QCCFLAGS) $^ $(LDLIBS) -o $@

$(BUILD)/parry_latency: $(BUILD)/bench/latency.o $(COMMON_OBJECTS)
	$(QCC) $(QCCFLAGS) $^ $(LDLIBS) -o $@

$(BUILD)/parry_aps_stress: $(BUILD)/bench/aps_stress.o $(COMMON_OBJECTS)
	$(QCC) $(QCCFLAGS) $^ $(LDLIBS) -o $@

$(BUILD)/parry_sched_stress: $(BUILD)/bench/sched_stress.o $(COMMON_OBJECTS)
	$(QCC) $(QCCFLAGS) $^ $(LDLIBS) -o $@

$(BUILD)/parry_qnx_devctl_test: $(BUILD)/tests/qnx_devctl_client.o $(COMMON_OBJECTS)
	$(QCC) $(QCCFLAGS) $^ $(LDLIBS) -o $@

$(BUILD)/%.o: %.c
	@mkdir -p $(@D)
	$(QCC) $(CPPFLAGS) $(QCCFLAGS) -c $< -o $@

clean:
	rm -rf $(BUILD)
