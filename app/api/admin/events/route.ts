import { NextRequest } from "next/server";
import { gateEventEmitter, GateStatusEvent, HostelActivityEvent } from "@/lib/eventEmitter";
import { resolveRequestTenantId } from "@/lib/tenant";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

// Evaluated once per Railway server container boot/deployment
function getBuildVersion(): string {
    if (process.env.RAILWAY_DEPLOYMENT_ID) return process.env.RAILWAY_DEPLOYMENT_ID;
    if (process.env.RAILWAY_GIT_COMMIT_SHA) return process.env.RAILWAY_GIT_COMMIT_SHA;
    try {
        const buildIdPath = path.join(process.cwd(), ".next", "BUILD_ID");
        if (fs.existsSync(buildIdPath)) {
            return fs.readFileSync(buildIdPath, "utf8").trim();
        }
    } catch (_) {}
    return process.env.BUILD_ID || `deploy-${Date.now()}`;
}

const SERVER_INSTANCE_ID = getBuildVersion();

function matchesSubscriberTenant(eventTenantId: string | undefined | null, subscriberTenantId: string | null): boolean {
    if (!eventTenantId || !subscriberTenantId) return false;
    return String(eventTenantId) === String(subscriberTenantId);
}

export async function GET(request: NextRequest) {
    const encoder = new TextEncoder();
    const subscriberTenantId = await resolveRequestTenantId(request);

    const stream = new ReadableStream({
        start(controller) {
            // Send initial connected message & server deployment version
            controller.enqueue(encoder.encode(`event: connected\ndata: ${JSON.stringify({ connected: true, tenantId: subscriberTenantId, timestamp: Date.now() })}\n\n`));
            controller.enqueue(encoder.encode(`event: system_version\ndata: ${JSON.stringify({ version: SERVER_INSTANCE_ID })}\n\n`));

            // Handler for real-time gate status changes (strictly scoped to subscriber's tenant)
            const onGateStatusChange = (eventData: GateStatusEvent) => {
                if (!matchesSubscriberTenant(eventData?.tenantId, subscriberTenantId)) return;
                try {
                    const message = `event: gate_status\ndata: ${JSON.stringify(eventData)}\n\n`;
                    controller.enqueue(encoder.encode(message));
                } catch (e) {
                    console.warn("⚠️ Error pushing SSE message:", e);
                }
            };

            // Handler for real-time hostel activity (strictly scoped to subscriber's tenant)
            const onHostelActivity = (eventData: HostelActivityEvent) => {
                if (!matchesSubscriberTenant(eventData?.tenantId, subscriberTenantId)) return;
                try {
                    const message = `event: hostel_activity\ndata: ${JSON.stringify(eventData)}\n\n`;
                    controller.enqueue(encoder.encode(message));
                } catch (e) {
                    console.warn("⚠️ Error pushing SSE hostel_activity message:", e);
                }
            };

            const onGateSettingsUpdate = (data: any) => {
                if (!matchesSubscriberTenant(data?.tenantId, subscriberTenantId)) return;
                try {
                    controller.enqueue(encoder.encode(`event: gate_settings\ndata: ${JSON.stringify(data)}\n\n`));
                } catch (e) {
                    console.warn("⚠️ Error pushing SSE gate_settings message:", e);
                }
            };

            const onPermissionUpdate = (data: any) => {
                if (!matchesSubscriberTenant(data?.tenantId, subscriberTenantId)) return;
                try {
                    controller.enqueue(encoder.encode(`event: permission_update\ndata: ${JSON.stringify(data)}\n\n`));
                } catch (e) {
                    console.warn("⚠️ Error pushing SSE permission_update message:", e);
                }
            };

            gateEventEmitter.on("gate_status_change", onGateStatusChange);
            gateEventEmitter.on("hostel_activity", onHostelActivity);
            gateEventEmitter.on("gate_settings_update", onGateSettingsUpdate);
            gateEventEmitter.on("permission_update", onPermissionUpdate);

            // Heartbeat ping every 45s (keeps connection alive with zero wasted requests)
            const interval = setInterval(() => {
                try {
                    controller.enqueue(encoder.encode(`: ping\n\n`));
                } catch (e) {
                    clearInterval(interval);
                }
            }, 45000);

            // Cleanup when client disconnects
            request.signal.addEventListener("abort", () => {
                clearInterval(interval);
                gateEventEmitter.off("gate_status_change", onGateStatusChange);
                gateEventEmitter.off("hostel_activity", onHostelActivity);
                gateEventEmitter.off("gate_settings_update", onGateSettingsUpdate);
                gateEventEmitter.off("permission_update", onPermissionUpdate);
                try {
                    controller.close();
                } catch (e) {}
            });
        }
    });

    return new Response(stream, {
        headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        }
    });
}
