"""
NetTalk — Python TCP Message Broker
====================================
Pure Python TCP socket server that acts as a message broker.
Listens on port 9000, receives JSON messages from the Node.js server
over a persistent TCP connection, enriches them with timestamps,
and echoes them back.

Uses ONLY built-in Python libraries: socket, json, datetime, threading.
Zero pip installs required.

Protocol: Length-prefixed JSON messages
  - 4 bytes big-endian uint32 = message length
  - N bytes UTF-8 JSON payload
"""

import socket
import json
import struct
import datetime
import threading
import time

# ANSI color codes for terminal output
class Colors:
    RESET = "\033[0m"
    BOLD = "\033[1m"
    RED = "\033[91m"
    GREEN = "\033[92m"
    YELLOW = "\033[93m"
    BLUE = "\033[94m"
    MAGENTA = "\033[95m"
    CYAN = "\033[96m"
    ORANGE = "\033[38;5;208m"
    DIM = "\033[2m"
    BG_DARK = "\033[48;5;234m"

HOST = "0.0.0.0"
PORT = 9000
BUFFER_SIZE = 4096

# Stats
stats = {
    "messages_processed": 0,
    "connections": 0,
    "start_time": None
}


def print_banner():
    """Print startup banner."""
    banner = f"""
{Colors.ORANGE}{Colors.BOLD}
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   ███╗   ██╗███████╗████████╗████████╗ █████╗ ██╗     ██╗ ║
║   ████╗  ██║██╔════╝╚══██╔══╝╚══██╔══╝██╔══██╗██║     ██║ ║
║   ██╔██╗ ██║█████╗     ██║      ██║   ███████║██║     █████║
║   ██║╚██╗██║██╔══╝     ██║      ██║   ██╔══██║██║     ██╔═╝║
║   ██║ ╚████║███████╗   ██║      ██║   ██║  ██║███████╗██║  ║
║   ╚═╝  ╚═══╝╚══════╝   ╚═╝      ╚═╝   ╚═╝  ╚═╝╚══════╝╚═╝  ║
║                                                           ║
║           TCP Message Broker — Port {PORT}                 ║
║           Protocol: Raw TCP (RFC 793)                     ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
{Colors.RESET}"""
    print(banner)


def log(tag, message, color=Colors.CYAN):
    """Print a formatted log line with timestamp."""
    now = datetime.datetime.now().strftime("%H:%M:%S.%f")[:-3]
    print(f"  {Colors.DIM}{now}{Colors.RESET}  {color}{Colors.BOLD}[{tag}]{Colors.RESET} {message}")


def print_message_box(username, room, text, timestamp):
    """Print a nicely formatted message box."""
    width = 50
    print(f"\n  {Colors.ORANGE}╔{'═' * width}╗{Colors.RESET}")
    print(f"  {Colors.ORANGE}║{Colors.RESET}  {Colors.BOLD}{Colors.ORANGE}[BROKER] Message Received{Colors.RESET}{' ' * (width - 27)}{Colors.ORANGE}║{Colors.RESET}")
    print(f"  {Colors.ORANGE}║{Colors.RESET}  From: {Colors.CYAN}{username}{Colors.RESET} | Room: {Colors.MAGENTA}{room}{Colors.RESET}{' ' * max(0, width - 16 - len(username) - len(room))}{Colors.ORANGE}║{Colors.RESET}")
    
    # Truncate text if too long
    display_text = text if len(text) <= 35 else text[:32] + "..."
    padding = max(0, width - 8 - len(display_text))
    print(f"  {Colors.ORANGE}║{Colors.RESET}  Text: {Colors.GREEN}{display_text}{Colors.RESET}{' ' * padding}{Colors.ORANGE}║{Colors.RESET}")
    
    time_str = timestamp if timestamp else datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    time_padding = max(0, width - 8 - len(time_str))
    print(f"  {Colors.ORANGE}║{Colors.RESET}  Time: {Colors.YELLOW}{time_str}{Colors.RESET}{' ' * time_padding}{Colors.ORANGE}║{Colors.RESET}")
    print(f"  {Colors.ORANGE}╚{'═' * width}╝{Colors.RESET}\n")


def recv_exact(conn, n):
    """Receive exactly n bytes from socket."""
    data = b""
    while len(data) < n:
        chunk = conn.recv(n - len(data))
        if not chunk:
            raise ConnectionError("Connection closed")
        data += chunk
    return data


def send_message(conn, msg_dict):
    """Send a length-prefixed JSON message."""
    payload = json.dumps(msg_dict).encode("utf-8")
    length_prefix = struct.pack("!I", len(payload))
    conn.sendall(length_prefix + payload)


def recv_message(conn):
    """Receive a length-prefixed JSON message."""
    length_bytes = recv_exact(conn, 4)
    length = struct.unpack("!I", length_bytes)[0]
    payload = recv_exact(conn, length)
    return json.loads(payload.decode("utf-8"))


def handle_client(conn, addr):
    """Handle a connected Node.js server."""
    stats["connections"] += 1
    log("BROKER", f"Node.js server connected from {addr[0]}:{addr[1]}", Colors.GREEN)
    log("BROKER", f"Persistent TCP connection established", Colors.GREEN)
    
    try:
        while True:
            try:
                msg = recv_message(conn)
            except (json.JSONDecodeError, struct.error) as e:
                log("ERROR", f"Malformed message: {e}", Colors.RED)
                continue

            stats["messages_processed"] += 1

            # Extract fields
            username = msg.get("username", "Unknown")
            room = msg.get("room", "Unknown")
            text = msg.get("text", "")
            client_ts = msg.get("client_timestamp", "")

            # Print formatted message box
            print_message_box(username, room, text, client_ts)

            # Enrich message
            msg["broker_timestamp"] = datetime.datetime.now().isoformat()
            msg["broker_processed"] = True
            msg["broker_port"] = PORT

            # Send back enriched message
            send_message(conn, msg)

            log("BROKER", f"Echoed back to Node.js server  ⟶  msg #{stats['messages_processed']}", Colors.ORANGE)

    except ConnectionError:
        log("BROKER", f"Node.js disconnected. Waiting for reconnect...", Colors.YELLOW)
    except Exception as e:
        log("ERROR", f"Unexpected error: {e}", Colors.RED)
    finally:
        conn.close()
        stats["connections"] -= 1


def start_broker():
    """Start the TCP broker server."""
    stats["start_time"] = datetime.datetime.now().isoformat()
    
    print_banner()
    
    server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    
    try:
        server.bind((HOST, PORT))
    except OSError as e:
        log("ERROR", f"Cannot bind to port {PORT}: {e}", Colors.RED)
        log("ERROR", f"Make sure no other process is using port {PORT}", Colors.RED)
        return

    server.listen(1)
    
    log("BROKER", f"TCP Broker listening on {HOST}:{PORT}", Colors.GREEN)
    log("BROKER", f"Protocol: Raw TCP (RFC 793)", Colors.CYAN)
    log("BROKER", f"Waiting for Node.js server connection...", Colors.YELLOW)
    print()

    while True:
        try:
            conn, addr = server.accept()
            log("BROKER", f"Incoming connection from {addr[0]}:{addr[1]}", Colors.GREEN)
            # Handle client in a thread so we can accept reconnections
            client_thread = threading.Thread(target=handle_client, args=(conn, addr), daemon=True)
            client_thread.start()
        except KeyboardInterrupt:
            log("BROKER", "Shutting down...", Colors.YELLOW)
            server.close()
            break


if __name__ == "__main__":
    start_broker()
