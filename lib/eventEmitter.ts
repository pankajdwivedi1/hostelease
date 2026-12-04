import { EventEmitter } from "events";

// Use a global singleton to survive hot-module reloading in Next.js
declare global {
    var __gateEventEmitter: EventEmitter | undefined;
}

export const gateEventEmitter: EventEmitter = global.__gateEventEmitter || new EventEmitter();
gateEventEmitter.setMaxListeners(200);

global.__gateEventEmitter = gateEventEmitter;

export interface GateStatusEvent {
    tenantId?: string;
    studentId: string;
    studentStatus: "in" | "out";
    outingType?: "outing" | "leave" | "short_leave" | null;
    action?: "checkin" | "checkout" | "manual_in" | "manual_out";
    studentName?: string;
    hostelName?: string;
    roomNumber?: string;
    registrationId?: string;
    phoneNumber?: string;
    profilePicture?: string;
    year?: string | null;
    semester?: string | null;
    istTime?: string;
    checkOutISTTime?: string;
    checkOutTime?: string;
    checkInISTTime?: string;
    checkInTime?: string;
    timestamp: number;
}

export interface HostelActivityEvent {
    tenantId?: string;
    hostelName: string;
    actionType: "ADD" | "DELETE" | "UPDATE" | "ONBOARD";
    studentName: string;
    erpId: string;
    operator: string;
    changeSummary?: string;
    timestamp: number;
}

export function broadcastGateEvent(eventData: Omit<GateStatusEvent, "timestamp"> & { timestamp?: number }) {
    try {
        const payload: GateStatusEvent = {
            ...eventData,
            timestamp: eventData.timestamp || Date.now()
        };
        gateEventEmitter.emit("gate_status_change", payload);
    } catch (err) {
        console.warn("⚠️ Failed to broadcast gate event:", err);
    }
}

export function broadcastHostelActivity(eventData: Omit<HostelActivityEvent, "timestamp"> & { timestamp?: number }) {
    try {
        const payload: HostelActivityEvent = {
            ...eventData,
            timestamp: eventData.timestamp || Date.now()
        };
        gateEventEmitter.emit("hostel_activity", payload);
    } catch (err) {
        console.warn("⚠️ Failed to broadcast hostel activity event:", err);
    }
}

export function broadcastGateSettingsUpdate(settingsData?: Record<string, any> & { tenantId?: string }) {
    try {
        gateEventEmitter.emit("gate_settings_update", settingsData || {});
    } catch (err) {
        console.warn("⚠️ Failed to broadcast gate settings update:", err);
    }
}

export interface PermissionUpdateEvent {
    tenantId?: string;
    permissionId: string;
    studentId: string;
    status: string;
    wardenStatus?: string;
    deanStatus?: string;
    parentStatus?: string;
    timestamp: number;
}

export function broadcastPermissionUpdate(eventData: Omit<PermissionUpdateEvent, "timestamp"> & { timestamp?: number }) {
    try {
        const payload: PermissionUpdateEvent = {
            ...eventData,
            timestamp: eventData.timestamp || Date.now()
        };
        gateEventEmitter.emit("permission_update", payload);
    } catch (err) {
        console.warn("⚠️ Failed to broadcast permission update event:", err);
    }
}
