
#!/usr/bin/env bash

set -Eeuo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG_DIR="$PROJECT_ROOT/logs"
BUILD_LOG="$LOG_DIR/build.log"

mkdir -p "$LOG_DIR"
rm -f "$BUILD_LOG"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
NC='\033[0m'

timestamp() {
    date '+%Y-%m-%d %H:%M:%S'
}

log() {
    echo "[$(timestamp)] $*" | tee -a "$BUILD_LOG"
}

ok() {
    echo -e "${GREEN}[OK]${NC} $1" | tee -a "$BUILD_LOG"
}

warn() {
    echo -e "${YELLOW}[WARN]${NC} $1" | tee -a "$BUILD_LOG"
}

fail() {
    echo -e "${RED}[ERROR]${NC} $1" | tee -a "$BUILD_LOG"
}

step() {
    echo "" | tee -a "$BUILD_LOG"
    echo -e "${CYAN}==================================================${NC}" | tee -a "$BUILD_LOG"
    echo -e "${CYAN} $1${NC}" | tee -a "$BUILD_LOG"
    echo -e "${CYAN}==================================================${NC}" | tee -a "$BUILD_LOG"
}

run_command() {
    echo "" | tee -a "$BUILD_LOG"
    echo "+ $*" | tee -a "$BUILD_LOG"

    if "$@" >> "$BUILD_LOG" 2>&1; then
        return 0
    fi

    return 1
}

require_command() {
    if command -v "$1" >/dev/null 2>&1; then
        ok "$1 is available."
    else
        fail "$1 is not installed or not available in PATH."
        return 1
    fi
}

require_directory() {
    if [ -d "$PROJECT_ROOT/$1" ]; then
        ok "Directory exists: $1"
    else
        fail "Required directory missing: $1"
        return 1
    fi
}

require_file() {
    if [ -f "$PROJECT_ROOT/$1" ]; then
        ok "File exists: $1"
    else
        fail "Required file missing: $1"
        return 1
    fi
}

on_error() {
    local code=$?
    local line="${1:-unknown}"

    echo "" | tee -a "$BUILD_LOG"
    fail "BUILD FAILED near line $line"
    echo "Exit code: $code" | tee -a "$BUILD_LOG"
    echo "Full log: $BUILD_LOG" | tee -a "$BUILD_LOG"

    exit "$code"
}

trap 'on_error $LINENO' ERR

# Detect OS
case "$(uname -s)" in
    MINGW*|MSYS*|CYGWIN*)
        PLATFORM="windows"
        NATIVE_LIBRARY="systemmonitor_native.dll"
        ;;
    Linux*)
        PLATFORM="linux"
        NATIVE_LIBRARY="libsystemmonitor_native.so"
        ;;
    Darwin*)
        PLATFORM="macos"
        NATIVE_LIBRARY="libsystemmonitor_native.dylib"
        ;;
    *)
        fail "Unsupported operating system."
        exit 1
        ;;
esac

echo "=================================================="
echo " System Info — Full Build & Validation"
echo " Platform: $PLATFORM"
echo "=================================================="

log "Project root: $PROJECT_ROOT"

# ============================================================
# 1. Project structure
# ============================================================

step "1/8 — Checking project structure"

require_directory "backend"
require_directory "backend/SystemMonitor.Api"
require_directory "frontend"
require_directory "frontend/src"
require_directory "Engine/Cpp"
require_directory "Engine/Assembly"

require_file "start-all.sh"
require_file "setup.sh"
require_file "backend/SystemMonitor.Api/SystemMonitor.Api.csproj"
require_file "backend/SystemMonitor.Api/Program.cs"
require_file "frontend/package.json"
require_file "frontend/tsconfig.json"
require_file "frontend/vite.config.ts"
require_file "Engine/Cpp/build.sh"

ok "Project structure validation passed."

# ============================================================
# 2. Prerequisites
# ============================================================

step "2/8 — Checking build prerequisites"

for cmd in dotnet node npm cmake gcc g++ make nasm; do
    require_command "$cmd"
done

# ============================================================
# 3. Environment
# ============================================================

step "3/8 — Checking environment"

DATA_DIR_CHECK="${SYSTEM_INFO_DATA_DIR:-$HOME/.local/share/SystemInfo/data}"

mkdir -p "$DATA_DIR_CHECK/snapshots"

if [ -w "$DATA_DIR_CHECK" ]; then
    ok "Data directory is writable: $DATA_DIR_CHECK"
else
    fail "Data directory is not writable."
    exit 1
fi

log "Node: $(node --version)"
log "npm: $(npm --version)"
log ".NET: $(dotnet --version)"

ok "Environment validation passed."

# ============================================================
# 4. Native C++ engine
# ============================================================

step "4/8 — Building native C++ engine"

cd "$PROJECT_ROOT/Engine/Cpp"

run_command bash ./build.sh || {
    fail "Native C++ engine build failed."
    exit 1
}

NATIVE_PATH="$PROJECT_ROOT/backend/SystemMonitor.Api/$NATIVE_LIBRARY"

if [ -f "$NATIVE_PATH" ]; then
    ok "Native library generated: $NATIVE_PATH"
else
    fail "Native library not found: $NATIVE_PATH"
    exit 1
fi

# ============================================================
# 5. .NET backend
# ============================================================

step "5/8 — Building .NET backend"

cd "$PROJECT_ROOT/backend/SystemMonitor.Api"

run_command dotnet restore || {
    fail ".NET restore failed."
    exit 1
}

run_command dotnet build --configuration Release --no-restore || {
    fail ".NET backend build failed."
    exit 1
}

if grep -q "MapSpeedTestEndpoints" Program.cs; then
    ok "Speed test endpoint registration found."
else
    warn "MapSpeedTestEndpoints not found."
fi

if grep -q "MapSystemEndpoints" Program.cs; then
    ok "System endpoint registration found."
else
    warn "MapSystemEndpoints not found."
fi

# ============================================================
# 6. Frontend
# ============================================================

step "6/8 — Building frontend"

cd "$PROJECT_ROOT/frontend"

if [ ! -d node_modules ]; then
    run_command npm install || {
        fail "npm install failed."
        exit 1
    }
fi

run_command npm run build || {
    fail "Frontend build failed."
    exit 1
}

require_file "frontend/dist/index.html"

for file in \
    src/types/speedtest.ts \
    src/hooks/useSpeedTest.ts \
    src/components/SpeedTestCard.tsx
do
    require_file "frontend/$file"
done

# ============================================================
# 7. Tests
# ============================================================

step "7/8 — Running tests"

NATIVE_TEST_DIR="$PROJECT_ROOT/Engine/Cpp/build-tests"

run_command cmake \
    -S "$PROJECT_ROOT/Engine/Cpp" \
    -B "$NATIVE_TEST_DIR" \
    -DBUILD_NATIVE_TESTS=ON || {
    fail "Native test configuration failed."
    exit 1
}

run_command cmake --build "$NATIVE_TEST_DIR" --config Release --parallel || {
    fail "Native test compilation failed."
    exit 1
}

(
    cd "$NATIVE_TEST_DIR"
    run_command ctest --output-on-failure -C Release
) || {
    fail "Native tests failed."
    exit 1
}

run_command dotnet run --project "$PROJECT_ROOT/backend/SystemMonitor.Tests" || {
    fail "Analytics tests failed."
    exit 1
}

# ============================================================
# 8. Final validation
# ============================================================

step "8/8 — Final validation"

for script in start-all.sh setup.sh build.sh; do
    if bash -n "$PROJECT_ROOT/$script"; then
        ok "$script syntax is valid."
    else
        fail "$script syntax validation failed."
        exit 1
    fi
done

echo ""
echo "=================================================="
echo " BUILD SUCCESSFUL"
echo "=================================================="

echo "Platform: $PLATFORM"
echo "Native library: $NATIVE_PATH"
echo "Build log: $BUILD_LOG"

echo ""
echo "Starting application..."

exec "$PROJECT_ROOT/start-all.sh"
