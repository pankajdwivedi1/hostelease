"""
HOSTELEAZE Desktop Gatepass App
core/hardware.py — Native Windows Hardware Identity Reader
Reads real Windows Computer Name, Motherboard SMBIOS UUID, and Windows MachineGuid in <1ms
with zero slow subprocess hangs on Windows 7, 8, 10, and 11.
"""

import ctypes
import os
import platform
import socket
import uuid
from typing import Dict

try:
    import winreg
except ImportError:
    winreg = None

_PLACEHOLDER_UUIDS = {
    "",
    "00000000-0000-0000-0000-000000000000",
    "FFFFFFFF-FFFF-FFFF-FFFF-FFFFFFFFFFFF",
    "03000200-0400-0500-0006-000700080009",
}


def get_windows_computer_name() -> str:
    """Return the real Windows Computer Name (NetBIOS / Hostname)."""
    for candidate in (
        os.environ.get("COMPUTERNAME"),
        platform.node(),
        socket.gethostname(),
    ):
        clean = (candidate or "").strip()
        if clean:
            return clean
    return "WINDOWS-PC"


def get_machine_guid() -> str:
    """Read immutable Windows installation MachineGuid from Registry."""
    if winreg is None:
        return ""
    try:
        access = winreg.KEY_READ | getattr(winreg, "KEY_WOW64_64KEY", 0)
        with winreg.OpenKey(
            winreg.HKEY_LOCAL_MACHINE,
            r"SOFTWARE\Microsoft\Cryptography",
            0,
            access,
        ) as key:
            val, _ = winreg.QueryValueEx(key, "MachineGuid")
            return str(val).strip().upper()
    except Exception:
        return ""


def get_smbios_motherboard_uuid() -> str:
    """Read physical Motherboard / System Product UUID directly from Windows SMBIOS firmware table (RSMB)."""
    try:
        kernel32 = ctypes.windll.kernel32
        rsmb_sig = int.from_bytes(b"RSMB", "big")
        size = kernel32.GetSystemFirmwareTable(rsmb_sig, 0, None, 0)
        if not size or size < 16:
            return ""

        buf = (ctypes.c_ubyte * size)()
        written = kernel32.GetSystemFirmwareTable(rsmb_sig, 0, buf, size)
        if not written:
            return ""

        raw = bytes(buf[:written])
        pos = 8  # RawSMBIOSData header size
        while pos + 4 <= len(raw):
            struct_type = raw[pos]
            struct_len = raw[pos + 1]
            if struct_len < 4:
                break
            # SMBIOS Type 1 (System Information): offset 0x08..0x17 holds the 16-byte hardware UUID
            if struct_type == 1 and struct_len >= 0x18 and pos + 0x18 <= len(raw):
                uuid_bytes = raw[pos + 8 : pos + 24]
                parsed = str(uuid.UUID(bytes_le=uuid_bytes)).upper()
                if parsed not in _PLACEHOLDER_UUIDS:
                    return parsed
                break
            pos += struct_len
            while pos + 1 < len(raw) and not (raw[pos] == 0 and raw[pos + 1] == 0):
                pos += 1
            pos += 2
    except Exception:
        return ""
    return ""


def get_windows_hardware_identity() -> Dict[str, str]:
    """Return real Windows Computer Name and physical Hardware/Motherboard UUID."""
    computer_name = get_windows_computer_name()
    motherboard_uuid = get_smbios_motherboard_uuid()
    machine_guid = get_machine_guid()

    if motherboard_uuid:
        hardware_id = motherboard_uuid
        source = "windows-smbios"
    elif machine_guid:
        hardware_id = machine_guid
        source = "windows-machine-guid"
    else:
        hardware_id = computer_name
        source = "windows-hostname"

    return {
        "computerName": computer_name,
        "motherboardUuid": motherboard_uuid,
        "machineGuid": machine_guid,
        "hardwareId": hardware_id,
        "source": source,
    }
