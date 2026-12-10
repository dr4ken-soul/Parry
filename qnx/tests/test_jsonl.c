#include <parry/jsonl.h>

#include <errno.h>
#include <stdio.h>
#include <string.h>
#include <sys/socket.h>
#include <unistd.h>

#define CHECK(condition) do { \
    if (!(condition)) { \
        fprintf(stderr, "%s:%d: check failed: %s\n", __FILE__, __LINE__, #condition); \
        return 1; \
    } \
} while (0)

int main(void)
{
    parry_decision event;
    char json[PARRY_JSONL_MAX];
    char received[PARRY_JSONL_MAX + 2];
    int sockets[2];
    ssize_t count;
    const char *expected = "{\"v\":1,\"t\":100,\"seq\":7,\"joints\":[0.1,0.2,0.3],"
        "\"vels\":[0,0,0],\"cmd\":[0.1,0.2,0.3],\"decision\":\"veto\",\"risk\":0.96,"
        "\"predicted\":{\"overshoot\":[0,0.4,0],\"collision\":0.91},\"applied\":null,"
        "\"reason\":\"collision\",\"latency_ns\":42000,\"partition\":{\"cpu_pct\":18,"
        "\"budget_ns\":100000}}";

    memset(&event, 0, sizeof(event));
    event.v = 1;
    event.t_ns = 100;
    event.seq = 7;
    event.joints[0] = 0.1; event.joints[1] = 0.2; event.joints[2] = 0.3;
    event.cmd[0] = 0.1; event.cmd[1] = 0.2; event.cmd[2] = 0.3;
    event.decision = PARRY_VETO;
    event.risk = 0.96;
    event.predicted.overshoot[1] = 0.4;
    event.predicted.collision = 0.91;
    event.reason = PARRY_REASON_COLLISION;
    event.latency_ns = 42000;
    event.partition_cpu_pct = 18;
    event.partition_budget_ns = 100000;

    CHECK(parry_decision_to_json(&event, json, sizeof(json)) == 0);
    CHECK(strcmp(json, expected) == 0);
    CHECK(socketpair(AF_UNIX, SOCK_STREAM, 0, sockets) == 0);
    CHECK(parry_jsonl_write_fd(sockets[0], json) == 0);
    count = read(sockets[1], received, sizeof(received));
    CHECK(count == (ssize_t)(strlen(expected) + 1));
    received[count] = '\0';
    CHECK(strcmp(received, "{\"v\":1") != 0);
    CHECK(memcmp(received, expected, strlen(expected)) == 0);
    CHECK(received[strlen(expected)] == '\n');
    close(sockets[0]);
    close(sockets[1]);

    event.decision = PARRY_LIMIT;
    event.reason = PARRY_REASON_JOINT_LIMIT;
    event.has_applied = 1;
    event.applied[0] = 0.1; event.applied[1] = 2.8; event.applied[2] = 0.3;
    CHECK(parry_decision_to_json(&event, json, sizeof(json)) == 0);
    CHECK(strstr(json, "\"decision\":\"limit\"") != NULL);
    CHECK(strstr(json, "\"applied\":[0.1,2.8,0.3]") != NULL);

    CHECK(parry_decision_to_json(&event, json, 8) == -ENOSPC);
    event.risk = 2.0;
    CHECK(parry_decision_to_json(&event, json, sizeof(json)) == -EINVAL);

    puts("test_jsonl: 5 tests passed");
    return 0;
}
