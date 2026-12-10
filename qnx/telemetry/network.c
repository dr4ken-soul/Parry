#include <parry/network.h>

#include <arpa/inet.h>
#include <errno.h>
#include <fcntl.h>
#include <netinet/in.h>
#include <poll.h>
#include <stdio.h>
#include <string.h>
#include <sys/socket.h>
#include <unistd.h>

static void close_fd(int *fd)
{
    if (*fd >= 0) close(*fd);
    *fd = -1;
}

static int nonblocking(int fd)
{
    int flags = fcntl(fd, F_GETFL, 0);
    if (flags < 0) return -errno;
    if (fcntl(fd, F_SETFL, flags | O_NONBLOCK) < 0) return -errno;
    return 0;
}

static int listen_tcp(const char *bind_address, uint16_t requested_port, uint16_t *actual_port)
{
    int fd = -1;
    int reuse = 1;
    struct sockaddr_in address;
    socklen_t address_size = sizeof(address);
    memset(&address, 0, sizeof(address));
    address.sin_family = AF_INET;
    address.sin_port = htons(requested_port);
    if (bind_address == NULL || inet_pton(AF_INET, bind_address, &address.sin_addr) != 1) {
        return -EINVAL;
    }
    fd = socket(AF_INET, SOCK_STREAM, 0);
    if (fd < 0) return -errno;
    if (setsockopt(fd, SOL_SOCKET, SO_REUSEADDR, &reuse, sizeof(reuse)) != 0 ||
        bind(fd, (struct sockaddr *)&address, sizeof(address)) != 0 ||
        listen(fd, 4) != 0 ||
        getsockname(fd, (struct sockaddr *)&address, &address_size) != 0) {
        int error = -errno;
        close(fd);
        return error;
    }
    *actual_port = ntohs(address.sin_port);
    return fd;
}

int parry_net_open(parry_net_server *server, const char *bind_address,
                   uint16_t telemetry_port, uint16_t control_port)
{
    if (server == NULL) return -EINVAL;
    memset(server, 0, sizeof(*server));
    server->telemetry_listener = -1;
    server->control_listener = -1;
    server->telemetry_client = -1;
    server->control_client = -1;
    server->telemetry_listener = listen_tcp(bind_address, telemetry_port,
                                             &server->telemetry_port);
    if (server->telemetry_listener < 0) return server->telemetry_listener;
    server->control_listener = listen_tcp(bind_address, control_port, &server->control_port);
    if (server->control_listener < 0) {
        int error = server->control_listener;
        parry_net_close(server);
        return error;
    }
    return 0;
}

static void accept_client(int listener, int *client)
{
    int fd = accept(listener, NULL, NULL);
    if (fd < 0) return;
    if (*client >= 0 || nonblocking(fd) != 0) {
        close(fd);
        return;
    }
    *client = fd;
}

static int respond(int fd, int result, const char *error)
{
    char json[256];
    if (result == 0) {
        snprintf(json, sizeof(json), "{\"ok\":true}");
    } else {
        snprintf(json, sizeof(json), "{\"ok\":false,\"error\":\"%s\"}",
                 error != NULL ? error : "control failed");
    }
    return parry_jsonl_write_fd(fd, json);
}

static void process_control(parry_net_server *server, parry_control_handler handler,
                            void *context)
{
    size_t start = 0;
    while (start < server->control_rx_size) {
        void *newline_ptr = memchr(server->control_rx + start, '\n',
                                   server->control_rx_size - start);
        size_t length;
        char line[PARRY_CONTROL_LINE_MAX];
        char error[PARRY_CONTROL_ERROR_MAX] = {0};
        int result;
        if (newline_ptr == NULL) break;
        length = (size_t)((char *)newline_ptr - (server->control_rx + start));
        if (length > 0 && server->control_rx[start + length - 1] == '\r') --length;
        if (length >= sizeof(line)) length = sizeof(line) - 1;
        memcpy(line, server->control_rx + start, length);
        line[length] = '\0';
        result = parry_control_process_line(line, handler, context, error, sizeof(error));
        if (respond(server->control_client, result, error) != 0) {
            close_fd(&server->control_client);
            server->control_rx_size = 0;
            return;
        }
        start += length + 1;
        if (start < server->control_rx_size && server->control_rx[start - 1] != '\n') {
            ++start;
        }
    }
    if (start > 0) {
        memmove(server->control_rx, server->control_rx + start, server->control_rx_size - start);
        server->control_rx_size -= start;
    }
}

int parry_net_poll(parry_net_server *server, int timeout_ms,
                   parry_control_handler handler, void *context)
{
    struct pollfd fds[4];
    int result;
    if (server == NULL || handler == NULL) return -EINVAL;
    fds[0] = (struct pollfd){server->telemetry_listener, POLLIN, 0};
    fds[1] = (struct pollfd){server->control_listener, POLLIN, 0};
    fds[2] = (struct pollfd){server->telemetry_client, POLLIN, 0};
    fds[3] = (struct pollfd){server->control_client, POLLIN, 0};
    do {
        result = poll(fds, 4, timeout_ms);
    } while (result < 0 && errno == EINTR);
    if (result < 0) return -errno;
    if (result == 0) return 0;
    if ((fds[0].revents & POLLIN) != 0) accept_client(server->telemetry_listener,
                                                       &server->telemetry_client);
    if ((fds[1].revents & POLLIN) != 0) accept_client(server->control_listener,
                                                       &server->control_client);
    if (server->telemetry_client >= 0 && (fds[2].revents & (POLLHUP | POLLERR)) != 0) {
        close_fd(&server->telemetry_client);
    }
    if (server->control_client >= 0 && (fds[3].revents & (POLLHUP | POLLERR | POLLNVAL)) != 0) {
        close_fd(&server->control_client);
        server->control_rx_size = 0;
    }
    if (server->control_client >= 0 && (fds[3].revents & POLLIN) != 0) {
        size_t available = sizeof(server->control_rx) - server->control_rx_size;
        ssize_t count = read(server->control_client, server->control_rx + server->control_rx_size,
                             available);
        if (count == 0 || (count < 0 && errno != EAGAIN && errno != EWOULDBLOCK && errno != EINTR)) {
            close_fd(&server->control_client);
            server->control_rx_size = 0;
        } else if (count > 0) {
            server->control_rx_size += (size_t)count;
            process_control(server, handler, context);
            if (server->control_rx_size == sizeof(server->control_rx)) {
                respond(server->control_client, -EINVAL, "control line too long");
                server->control_rx_size = 0;
            }
        }
    }
    return 0;
}

int parry_net_publish_decision(parry_net_server *server, const parry_decision *event)
{
    char json[PARRY_JSONL_MAX];
    int result;
    if (server == NULL || event == NULL) return -EINVAL;
    if (server->telemetry_client < 0) return -ENOTCONN;
    result = parry_decision_to_json(event, json, sizeof(json));
    if (result == 0) result = parry_jsonl_write_fd(server->telemetry_client, json);
    if (result != 0) close_fd(&server->telemetry_client);
    return result;
}

void parry_net_close(parry_net_server *server)
{
    if (server == NULL) return;
    close_fd(&server->telemetry_listener);
    close_fd(&server->control_listener);
    close_fd(&server->telemetry_client);
    close_fd(&server->control_client);
    server->control_rx_size = 0;
}
