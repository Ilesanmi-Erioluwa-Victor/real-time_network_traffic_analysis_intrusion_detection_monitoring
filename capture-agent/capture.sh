#!/usr/bin/env bash
# ======================================================================
# NetSentry Capture Agent — tcpdump with file rotation
# Lawful Use: Only run on a network you own or have explicit written
# authorization to monitor.
#
# Usage:
#   ./capture.sh -i <interface> [-d <capture_dir>] [-t <rotation_secs>]
#                [-f <file_count>]
#
# Defaults:
#   interface   = eth0
#   capture_dir = ./captures
#   rotation    = 30 seconds
#   files       = 20 (rotating ring)
#
# The -G flag sets rotation interval in seconds.
# The -W flag sets number of files to keep (ring buffer).
# Output filename pattern: capture_YYYYMMDD_HHMMSS.pcap
# ======================================================================

set -euo pipefail

CAPTURE_DIR="${CAPTURE_DIR:-./captures}"
INTERFACE="${INTERFACE:-eth0}"
ROTATION_SECS="${ROTATION:-30}"
FILE_COUNT="${FILES:-20}"

while getopts "i:d:t:f:h" opt; do
  case $opt in
    i) INTERFACE="$OPTARG" ;;
    d) CAPTURE_DIR="$OPTARG" ;;
    t) ROTATION_SECS="$OPTARG" ;;
    f) FILE_COUNT="$OPTARG" ;;
    h)
      echo "Usage: $0 [-i interface] [-d capture_dir] [-t rotation_secs] [-f file_count]"
      exit 0
      ;;
    *) echo "Invalid option"; exit 1 ;;
  esac
done

mkdir -p "$CAPTURE_DIR"

echo "============================================"
echo " NetSentry Capture Agent"
echo "============================================"
echo " Interface:    $INTERFACE"
echo " Capture dir:  $CAPTURE_DIR"
echo " Rotation:     ${ROTATION_SECS}s"
echo " Files to keep:$FILE_COUNT"
echo "============================================"
echo "Starting tcpdump... Press Ctrl+C to stop."
echo ""

exec tcpdump -i "$INTERFACE" \
  -G "$ROTATION_SECS" \
  -W "$FILE_COUNT" \
  -w "$CAPTURE_DIR/capture_%Y%m%d_%H%M%S.pcap" \
  -Z root \
  -n \
  not port 22
