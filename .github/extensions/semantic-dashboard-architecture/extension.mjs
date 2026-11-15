import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { CanvasError, createCanvas, joinSession } from "@github/copilot-sdk/extension";
import { architectureSummary } from "./architecture-data.mjs";

const diagramHtml = await readFile(new URL("./diagram.html", import.meta.url), "utf8");
const servers = new Map();

function isValidInstanceId(instanceId) {
    return typeof instanceId === "string" && instanceId.trim().length > 0 && instanceId.length <= 256;
}

function getInstanceKey(context) {
    if (!isValidInstanceId(context.sessionId) || !isValidInstanceId(context.instanceId)) {
        throw new CanvasError("invalid_input", "Valid session and canvas instance IDs are required.");
    }
    return JSON.stringify([context.sessionId, context.instanceId]);
}

async function startServer() {
    const server = createServer((request, response) => {
        if (request.method !== "GET" || request.url !== "/") {
            response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
            response.end("Not found");
            return;
        }

        response.writeHead(200, {
            "Cache-Control": "no-store",
            "Content-Security-Policy": "default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'",
            "Content-Type": "text/html; charset=utf-8",
            "X-Content-Type-Options": "nosniff",
        });
        response.end(diagramHtml);
    });

    await new Promise((resolve, reject) => {
        const onError = (error) => {
            server.off("listening", onListening);
            reject(error);
        };
        const onListening = () => {
            server.off("error", onError);
            resolve();
        };
        server.once("error", onError);
        server.once("listening", onListening);
        server.listen(0, "127.0.0.1");
    });

    const address = server.address();
    if (!address || typeof address === "string") {
        await new Promise((resolve) => server.close(resolve));
        throw new CanvasError("server_start_failed", "The architecture diagram server did not receive a local port.");
    }

    return { server, url: `http://127.0.0.1:${address.port}/` };
}

const canvas = createCanvas({
    id: "semantic-dashboard-azure-deployment-architecture",
    displayName: "Semantic Dashboard Azure Architecture",
    description: "Shows the deployed Azure resources, request flow, identity boundary, and monitoring for the Semantic Model Dashboard.",
    actions: [
        {
            name: "get_architecture_summary",
            description: "Return the deployed Azure architecture, request paths, identity usage, and authentication posture as structured data.",
            handler: async (context) => {
                if (context.actionName !== "get_architecture_summary") {
                    throw new CanvasError("invalid_action", "Unknown architecture action.");
                }
                getInstanceKey(context);
                if (context.input !== undefined && context.input !== null) {
                    throw new CanvasError("invalid_input", "This architecture action does not accept input.");
                }
                return architectureSummary;
            },
        },
    ],
    open: async (context) => {
        const instanceKey = getInstanceKey(context);

        let entry = servers.get(instanceKey);
        if (!entry) {
            try {
                entry = await startServer();
                servers.set(instanceKey, entry);
            } catch (error) {
                if (error instanceof CanvasError) {
                    throw error;
                }
                const message = error instanceof Error ? error.message : "Unknown server error.";
                throw new CanvasError("server_start_failed", `Could not start the architecture diagram server: ${message}`);
            }
        }

        return {
            title: "Semantic Dashboard Azure Architecture",
            url: entry.url,
            status: "Read-only deployment diagram",
        };
    },
    onClose: async (context) => {
        const instanceKey = getInstanceKey(context);

        const entry = servers.get(instanceKey);
        if (!entry) {
            return;
        }

        servers.delete(instanceKey);
        await new Promise((resolve, reject) => {
            entry.server.close((error) => (error ? reject(error) : resolve()));
        });
    },
});

await joinSession({ canvases: [canvas] });
