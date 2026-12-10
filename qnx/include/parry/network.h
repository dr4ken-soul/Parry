#ifndef PARRY_NETWORK_H
#define PARRY_NETWORK_H

#include <parry/control.h>
#include <parry/jsonl.h>
#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

#define PARRY_TELEMETRY_PORT 9700u
#define PARRY_CONTROL_PORT 9701u
#define PARRY_CONTROL_LINE_MAX 1024u

typedef struct {
    int telemetry_listener;
    int control_listener;
    int telemetry_client;
    int control_client;
    uint16_t telemetry_port;
    uint16_t control_port;
    char control_rx[PARRY_CONTROL_LINE_MAX];
    size_t control_rx_size;
} parry_net_server;

int parry_net_open(parry_net_server *server, const char *bind_address,
                   uint16_t telemetry_port, uint16_t control_port);
int parry_net_poll(parry_net_server *server, int timeout_ms,
                   parry_control_handler handler, void *context);
int parry_net_publish_decision(parry_net_server *server, const parry_decision *event);
void parry_net_close(parry_net_server *server);

#ifdef __cplusplus
}
#endif
#endif
