"""
HOSTELEAZE Desktop Gatepass App — Option A (Edge WebView2) Single-File .exe Builder
Builds dist/HostelEaze-GatePass-Desktop.exe with PyWebView + native Windows Hardware ID reader.
"""

import os
import subprocess
import sys


def build_webview_exe():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    dist_dir = os.path.join(base_dir, "dist")
    icon_path = os.path.join(base_dir, "assets", "icon.ico")

    cmd = [
        sys.executable, "-m", "PyInstaller",
        "--noconfirm",
        "--onefile",
        "--windowed",
        "--name=HostelEaze-GatePass-Desktop",
        f"--add-data={os.path.join(base_dir, 'config.py')};.",
        f"--add-data={os.path.join(base_dir, 'core')};core",
        f"--add-data={os.path.join(base_dir, 'assets')};assets",
        "--collect-all=webview",
        "--collect-all=pythonnet",
        "--collect-all=clr_loader",
        "--hidden-import=webview",
        "--hidden-import=clr",
        "--hidden-import=core.hardware",
        os.path.join(base_dir, "main.py"),
    ]

    if os.path.exists(icon_path):
        cmd.insert(4, f"--icon={icon_path}")

    print("=" * 60)
    print("Building HostelEaze-GatePass-Desktop.exe (Option A WebView2)...")
    print("=" * 60)
    res = subprocess.run(cmd, cwd=base_dir)
    if res.returncode == 0:
        exe_path = os.path.join(dist_dir, "HostelEaze-GatePass-Desktop.exe")
        size_mb = os.path.getsize(exe_path) / (1024 * 1024) if os.path.exists(exe_path) else 0
        print(f"BUILD SUCCESSFUL: {exe_path} ({size_mb:.2f} MB)")
        return exe_path
    print("BUILD FAILED!")
    return None


if __name__ == "__main__":
    build_webview_exe()
