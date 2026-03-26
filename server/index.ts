import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { generateRealProposal } from "./model-client";
import { getProviderConfigPath, loadProviderConfig } from "./provider-config";
import {
  getWorkspaceRoot,
  getWorkspaceSnapshot,
  persistWorkspaceState,
} from "./workspace";
import type { MockupProjectState, SelectedElementContext } from "../src/types/ai";

const serverPort = Number(process.env.HTML_DEMO_SERVER_PORT || "3011");

function readJsonBody(request: http.IncomingMessage) {
  return new Promise<Record<string, unknown>>((resolve, reject) => {
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer | string) =>
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)),
    );
    request.on("end", () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch (error) {
        reject(error);
      }
    });
    request.on("error", reject);
  });
}

function sendJson(response: http.ServerResponse, statusCode: number, data: unknown) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
  });
  response.end(JSON.stringify(data));
}

function sendText(
  response: http.ServerResponse,
  statusCode: number,
  contentType: string,
  body: string,
) {
  response.writeHead(statusCode, {
    "Content-Type": contentType,
  });
  response.end(body);
}

function normalizePathname(requestUrl: string | undefined) {
  return new URL(requestUrl || "/", "http://localhost").pathname.replace(/\/+$/, "") || "/";
}

function matchPreviewRoute(pathname: string) {
  const match = pathname.match(/^\/preview\/(.+)$/);
  return match?.[1] || null;
}

function resolvePreviewPath(relativePath: string) {
  const workspaceRoot = getWorkspaceRoot();
  const absolutePath = path.resolve(workspaceRoot, relativePath);
  if (!absolutePath.startsWith(workspaceRoot + path.sep)) {
    return null;
  }
  return absolutePath;
}

const server = http.createServer(async (request, response) => {
  const pathname = normalizePathname(request.url);

  if (request.method === "GET" && pathname === "/api/health") {
    sendJson(response, 200, {
      ok: true,
      port: serverPort,
      providerConfigured: Boolean(loadProviderConfig()),
      providerConfigPath: getProviderConfigPath(),
      workspaceRoot: getWorkspaceRoot(),
      now: new Date().toISOString(),
    });
    return;
  }

  if (request.method === "GET" && pathname === "/api/config") {
    const provider = loadProviderConfig();
    sendJson(response, 200, {
      providerConfigured: Boolean(provider),
      model: provider?.model ?? null,
      baseUrl: provider?.baseUrl ?? null,
      providerConfigPath: getProviderConfigPath(),
      workspaceRoot: getWorkspaceRoot(),
    });
    return;
  }

  if (request.method === "GET" && pathname === "/api/workspace") {
    sendJson(response, 200, getWorkspaceSnapshot());
    return;
  }

  if (request.method === "PUT" && pathname === "/api/workspace") {
    try {
      const body = await readJsonBody(request);
      const state = body.state as MockupProjectState | undefined;
      if (!state) {
        sendJson(response, 400, { error: "Missing workspace state" });
        return;
      }

      sendJson(response, 200, persistWorkspaceState(state));
    } catch (error) {
      sendJson(response, 400, {
        error: error instanceof Error ? error.message : "Failed to update workspace",
      });
    }
    return;
  }

  if (request.method === "POST" && pathname === "/api/proposals") {
    try {
      const body = await readJsonBody(request);
      const instruction = String(body.instruction || "").trim();
      const selection = body.selection as SelectedElementContext | undefined;
      const state = body.state as MockupProjectState | undefined;
      const files = Array.isArray(body.files) ? body.files : [];

      if (!instruction || !selection || !state) {
        sendJson(response, 400, { error: "instruction, selection, and state are required" });
        return;
      }

      const proposal = await generateRealProposal({
        instruction,
        selection,
        state,
        files,
      });

      sendJson(response, 200, { proposal });
    } catch (error) {
      sendJson(response, 502, {
        error: error instanceof Error ? error.message : "Failed to generate proposal",
      });
    }
    return;
  }

  const previewPath = matchPreviewRoute(pathname);
  if (request.method === "GET" && previewPath) {
    const filePath = resolvePreviewPath(previewPath);
    if (!filePath) {
      sendText(response, 400, "text/plain; charset=utf-8", "Invalid path");
      return;
    }

    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      sendText(response, 404, "text/plain; charset=utf-8", "Not found");
      return;
    }

    const extension = path.extname(filePath).toLowerCase();
    const contentType =
      extension === ".html"
        ? "text/html; charset=utf-8"
        : extension === ".css"
          ? "text/css; charset=utf-8"
          : "application/json; charset=utf-8";

    sendText(response, 200, contentType, fs.readFileSync(filePath, "utf8"));
    return;
  }

  sendJson(response, 404, { error: "Not found" });
});

server.listen(serverPort, () => {
  console.log(`[html-demo-server] listening on http://localhost:${serverPort}`);
});
