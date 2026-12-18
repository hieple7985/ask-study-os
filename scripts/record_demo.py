#!/usr/bin/env python3
"""Scripted demo take on an Android emulator: taps buttons by visible text (no fixed coordinates).
Usage: python3 scripts/record_demo.py out.mp4   (app already installed, backend + Metro running)"""
import re, subprocess, sys, time, xml.etree.ElementTree as ET
PKG = "com.anonymous.reactnativeopenui"
def adb(*a, out=False):
    r = subprocess.run(["adb", *a], capture_output=True)
    return r.stdout if out else None
def nodes():
    adb("shell", "uiautomator", "dump", "/sdcard/ui.xml")
    xml = adb("exec-out", "cat", "/sdcard/ui.xml", out=True).decode("utf8", "ignore")
    root = ET.fromstring(xml[xml.index("<"):])
    for n in root.iter("node"):
        m = re.match(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", n.get("bounds", ""))
        if m: yield n.get("text", ""), tuple(map(int, m.groups()))
def tap(text, last=True):
    hits = [(t, b) for t, b in nodes() if t == text and b[3] - b[1] > 20]
    if not hits: print("not found:", text); return False
    t, (x1, y1, x2, y2) = max(hits, key=lambda h: h[1][1]) if last else hits[0]
    adb("shell", "input", "tap", str((x1 + x2) // 2), str((y1 + y2) // 2)); print("tap", text); return True
adb("shell", "am", "force-stop", PKG); adb("shell", "am", "start", "-n", f"{PKG}/.MainActivity"); time.sleep(10)
rec = subprocess.Popen(["adb", "shell", "screenrecord", "--time-limit", "58", "--size", "540x1212", "--bit-rate", "4000000", "/sdcard/demo.mp4"])
time.sleep(3)
def ask(text):
    tap("Message…"); time.sleep(0.8)
    adb("shell", "input", "text", text.replace(" ", "%s")); adb("shell", "input", "keyevent", "66")
for step in ["Clashes", "What is due this week?", "Show my grades"]:
    tap(step); time.sleep(6)
ask("Find study resources for physics"); time.sleep(13)  # live Monid call
tap("Any exams coming up?", last=False) or None; time.sleep(5)
rec.wait(); time.sleep(2)
adb("pull", "-q", "/sdcard/demo.mp4", sys.argv[1] if len(sys.argv) > 1 else "demo.mp4")
