#include <parry/control.h>
#include <parry/jsonl.h>
#include <parry/network.h>

#include <arpa/inet.h>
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

static int calls;
static parry_control_command received_command;

static int handle(void *context, const parry_control_command *command)
{
    (void)context;
    ++calls;
    received_command = *command;
    return 0;
}

static int connect_tcp(unsigned short port)
{
    int fd = socket(AF_INET, SOCK_STREAM, 0);
    struct sockaddr_in address;
    memset(&address, 0, sizeof(address));
    address.sin_family = AF_INET;
    address.sin_port = htons(port);
    address.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    if (fd < 0 || connect(fd, (struct sockaddr *)&address, sizeof(address)) != 0) {
        return -1;
    }
    return fd;
}

int main(void)
{
    parry_net_server server;
    parry_decision event;
    parry_control_command command;
    int telemetry;
    int control;
    char line[PARRY_JSONL_MAX + 2];
    ssize_t count;
    const char *request = "{\"action\":\"scenario\",\"name\":\"collision\"}\n";

    CHECK(parry_net_open(&server, "127.0.0.1", 0, 0) == 0);
    CHECK(server.telemetry_port > 0 && server.control_port > 0);
    telemetry = connect_tcp(server.telemetry_port);
    control = connect_tcp(server.control_port);
    CHECK(telemetry >= 0 && control >= 0);
    CHECK(parry_net_poll(&server, 100, handle, NULL) == 0);
    CHECK(parry_net_poll(&server, 100, handle, NULL) == 0);

    memset(&event, 0, sizeof(event));
    event.v = 1;
    event.t_ns = 100;
    event.seq = 1;
    event.decision = PARRY_PASS;
    event.reason = PARRY_REASON_NONE;
    event.partition_budget_ns = PARRY_DESIGN_BUDGET_NS;
    CHECK(parry_net_publish_decision(&server, &event) == 0);
    count = read(telemetry, line, sizeof(line));
    CHECK(count > 1 && line[count - 1] == '\n');
    line[count - 1] = '\0';
    CHECK(strstr(line, "\"seq\":1") != NULL);

    CHECK(write(control, request, 12) == 12);
    CHECK(parry_net_poll(&server, 100, handle, NULL) == 0);
    CHECK(calls == 0);
    CHECK(write(control, request + 12, strlen(request) - 12) ==
          (ssize_t)(strlen(request) - 12));
    CHECK(parry_net_poll(&server, 100, handle, NULL) == 0);
    CHECK(calls == 1);
    CHECK(received_command.scenario == PARRY_SCENARIO_COLLISION);
    count = read(control, line, sizeof(line));
    CHECK(count > 0);
    line[count] = '\0';
    CHECK(strcmp(line, "{\"ok\":true}\n") == 0);

    CHECK(parry_control_parse("{\"action\":\"stress\",\"on\":true}", &command, NULL, 0) == 0);
    close(telemetry);
    close(control);
    parry_net_close(&server);
    puts("test_network: 4 tests passed");
    return 0;
}
