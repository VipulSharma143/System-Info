
#!/usr/bin/env bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
BUILD_DIR="$SCRIPT_DIR/build"
BACKEND_DIR="$PROJECT_ROOT/backend/SystemMonitor.Api"

echo "=================================================="
echo " Building SystemMonitor Native C++ Engine"
echo "=================================================="

mkdir -p "$BUILD_DIR"

# Detect operating system
case "$(uname -s)" in
    MINGW*|MSYS*|CYGWIN*)
        PLATFORM="windows"
        LIBRARY_NAME="systemmonitor_native.dll"
        ;;
    Linux*)
        PLATFORM="linux"
        LIBRARY_NAME="libsystemmonitor_native.so"
        ;;
    Darwin*)
        PLATFORM="macos"
        LIBRARY_NAME="libsystemmonitor_native.dylib"
        ;;
    *)
        echo "[ERROR] Unsupported operating system: $(uname -s)"
        exit 1
        ;;
esac

echo "[INFO] Platform: $PLATFORM"

# Configure CMake
cmake -S "$SCRIPT_DIR" -B "$BUILD_DIR"

# Build native engine
cmake --build "$BUILD_DIR" --config Release --parallel

# Locate generated library
if [[ "$PLATFORM" == "windows" ]]; then
    NATIVE_LIBRARY="$BUILD_DIR/Release/$LIBRARY_NAME"
    if [[ ! -f "$NATIVE_LIBRARY" ]]; then
        NATIVE_LIBRARY="$BUILD_DIR/$LIBRARY_NAME"
    fi
else
    NATIVE_LIBRARY="$BUILD_DIR/$LIBRARY_NAME"
fi

# Verify output
if [[ ! -f "$NATIVE_LIBRARY" ]]; then
    echo "[ERROR] Native library not found: $LIBRARY_NAME"
    echo "[INFO] Searching build directory..."
    find "$BUILD_DIR" -type f
    exit 1
fi

# Copy to backend
mkdir -p "$BACKEND_DIR"
cp "$NATIVE_LIBRARY" "$BACKEND_DIR/$LIBRARY_NAME"

echo ""
echo "[OK] Native engine built successfully."
echo "[OK] Library: $BACKEND_DIR/$LIBRARY_NAME"
