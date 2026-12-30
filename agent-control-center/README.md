# Agent Control Center

A small, dependency-free, read-only dashboard for monitoring an OpenClaw gateway on the same device.

## Requirements

- Node.js 18+ (uses the built-in `fetch` API).
- An OpenClaw gateway reachable on the local device.
- No npm dependencies and no credentials are required for the health-only endpoint.

## Run

From the repository root:

```sh
node agent-control-center/server.mjs
```

Open `http://127.0.0.1:8789` on the same device.

Optional environment variables:

- `AGENT_CONTROL_PORT`: dashboard port (default `8789`).
- `OPENCLAW_HEALTH_URL`: gateway health URL (default `http://127.0.0.1:18789/health`). It must resolve to localhost/loopback.

## Current scope

- Proxies a GET-only health request to the configured local gateway.
- Shows reachable/unavailable, HTTP status, timestamp, and the gateway's actual JSON response.
- Uses a short timeout and does not persist health data.
- Does not expose gateway tokens, accept remote connections, or issue agent commands.

## Security boundary

The dashboard binds to `127.0.0.1` only. The upstream URL is restricted to loopback to prevent turning this service into an arbitrary network proxy. Do not expose this dashboard to a LAN or the public internet without adding authentication, origin/CSRF protections, and a reviewed access-control model.

## MCP Apps integration

This first slice is a local monitoring surface, not yet a standards-compliant MCP App. The next integration step is to expose a read-only MCP tool/resource and package this UI using the official MCP Apps extension once the target host's supported SDK and transport are verified. No start/stop/restart controls are included until an authenticated, permission-scoped command path is implemented and tested.
