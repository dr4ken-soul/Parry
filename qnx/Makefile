CC ?= cc
CPPFLAGS += -Iinclude -Imodel
CFLAGS ?= -O2 -g
CFLAGS += -std=c11 -Wall -Wextra -Werror -Wpedantic -pthread
LDLIBS += -lm -pthread

BUILD := build/host
CORE_SOURCES := parry/guard.c model/model.c model/weights.c parry/timing.c sim/sim.c telemetry/jsonl.c telemetry/control.c telemetry/network.c
CORE_OBJECTS := $(CORE_SOURCES:%.c=$(BUILD)/%.o)
TESTS := test_guard test_model test_sim test_jsonl test_control test_timing test_network
TEST_BINS := $(TESTS:%=$(BUILD)/tests/%)
SAN_BUILD := build/sanitize
SAN_OBJECTS := $(CORE_SOURCES:%.c=$(SAN_BUILD)/%.o)
SAN_TEST_BINS := $(TESTS:%=$(SAN_BUILD)/tests/%)

.PHONY: all test-host host-test sanitize qnx train clean
all: $(BUILD)/parry_sim $(BUILD)/parry_latency $(BUILD)/parry_sched_stress

qnx:
	$(MAKE) -f build/qnx-x86_64.mk all

train:
	python3 ../model/train.py

test-host host-test: $(TEST_BINS)
	@set -e; for test in $(TEST_BINS); do $$test; done

$(TEST_BINS): $(BUILD)/tests/%: tests/%.c $(CORE_OBJECTS)
	@mkdir -p $(@D)
	$(CC) $(CPPFLAGS) $(CFLAGS) $< $(CORE_OBJECTS) $(LDLIBS) -o $@

$(BUILD)/parry_sim: $(BUILD)/sim/main.o $(BUILD)/sim/stress.o $(BUILD)/parry/aps.o $(CORE_OBJECTS)
	$(CC) $(CFLAGS) $^ $(LDLIBS) -o $@

$(BUILD)/parry_latency: $(BUILD)/bench/latency.o $(BUILD)/sim/stress.o $(BUILD)/parry/aps.o $(CORE_OBJECTS)
	$(CC) $(CFLAGS) $^ $(LDLIBS) -o $@

$(BUILD)/parry_sched_stress: $(BUILD)/bench/sched_stress.o $(CORE_OBJECTS)
	$(CC) $(CFLAGS) $^ $(LDLIBS) -o $@

$(BUILD)/%.o: %.c
	@mkdir -p $(@D)
	$(CC) $(CPPFLAGS) $(CFLAGS) -c $< -o $@

sanitize: CFLAGS += -O1 -fno-omit-frame-pointer -fsanitize=address,undefined
sanitize: LDLIBS += -fsanitize=address,undefined
sanitize: $(SAN_TEST_BINS)
	@set -e; for test in $(SAN_TEST_BINS); do \
		ASAN_OPTIONS=detect_leaks=1 UBSAN_OPTIONS=halt_on_error=1 $$test; \
	done

$(SAN_TEST_BINS): $(SAN_BUILD)/tests/%: tests/%.c $(SAN_OBJECTS)
	@mkdir -p $(@D)
	$(CC) $(CPPFLAGS) $(CFLAGS) $< $(SAN_OBJECTS) $(LDLIBS) -o $@

$(SAN_BUILD)/%.o: %.c
	@mkdir -p $(@D)
	$(CC) $(CPPFLAGS) $(CFLAGS) -c $< -o $@

clean:
	rm -rf build/host build/sanitize build/qnx-x86_64
