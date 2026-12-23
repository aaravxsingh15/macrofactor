#!/usr/bin/env bash
# Installs the published APK on a running emulator, opens it and walks past the first screen.
set -eu
adb install public/downloads/macroform.apk
adb logcat -c
adb shell am start -W -n com.macroform.app/.MainActivity
see() { for _ in $(seq 1 20); do adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1 || true; adb shell cat /sdcard/u.xml > u.xml 2>/dev/null || true; grep -q "$1" u.xml && return 0; sleep 3; done; echo "never saw: $1"; adb exec-out screencap -p > smoke.png; adb logcat -d | tail -200; return 1; }
see "Get started"
adb exec-out screencap -p > smoke.png
read -r X Y < <(python3 - <<'P'
import re
b = re.search(r'text="Get started"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', open('u.xml').read())
a = list(map(int, b.groups())); print((a[0] + a[2]) // 2, (a[1] + a[3]) // 2)
P
)
adb shell input tap "$X" "$Y"
see "About you"
adb shell pidof com.macroform.app
