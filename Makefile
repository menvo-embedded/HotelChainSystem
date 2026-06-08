# ============================================================
#  Makefile — LuxeStay Hotel Chain System
#  Builds: C++ core library + C# API + serves frontend
# ============================================================
.PHONY: all cpp csharp frontend run clean help init-data

# ── Detect OS ────────────────────────────────────────────────
ifeq ($(OS),Windows_NT)
  PLATFORM := windows
  LIB_EXT  := dll
  EXE_EXT  := .exe
  RM       := del /Q
else
  UNAME := $(shell uname -s)
  ifeq ($(UNAME),Darwin)
    PLATFORM := macos
    LIB_EXT  := dylib
  else
    PLATFORM := linux
    LIB_EXT  := so
  endif
  EXE_EXT :=
  RM      := rm -rf
endif

BUILD_DIR   := build
CPP_BUILD   := $(BUILD_DIR)/cpp
DOTNET_PROJ := api_csharp/LuxeStay.Api.csproj

# ── Default target ────────────────────────────────────────────
all: init-data cpp csharp
	@echo ""
	@echo "✅ LuxeStay Hotel System built successfully!"
	@echo "   Run: make run"

# ── Init data directory ───────────────────────────────────────
init-data:
	@echo "📂 Setting up data files..."
	@mkdir -p $(CPP_BUILD)/data
	@cp -n data/*.csv $(CPP_BUILD)/data/ 2>/dev/null || true
	@echo "   Data files ready."

# ── Build C++ shared library ──────────────────────────────────
cpp:
	@echo "🔨 Building C++ business core..."
	@mkdir -p $(CPP_BUILD)
	@cd $(CPP_BUILD) && cmake ../.. \
	    -DCMAKE_BUILD_TYPE=Release \
	    -DCMAKE_VERBOSE_MAKEFILE=OFF \
	    2>&1 | tail -5
	@cd $(CPP_BUILD) && cmake --build . --parallel $(shell nproc 2>/dev/null || echo 4)
	@echo "   ✓ C++ shared library: $(CPP_BUILD)/libhotel_core.$(LIB_EXT)"

# ── Build C# API ──────────────────────────────────────────────
csharp:
	@echo "🔨 Building C# .NET API..."
	@cd api_csharp && dotnet build $(notdir $(DOTNET_PROJ)) \
	    -c Release --nologo -v quiet
	@echo "   ✓ C# API ready."

# ── Run the full system ───────────────────────────────────────
run: init-data
	@echo "🚀 Starting LuxeStay Hotel System..."
	@echo "   Frontend: http://localhost:5000"
	@echo "   API:      http://localhost:5000/api"
	@echo "   Swagger:  http://localhost:5000/swagger"
	@echo "   Login:    admin / admin123"
	@echo ""
	@cd api_csharp && dotnet run --project $(notdir $(DOTNET_PROJ)) \
	    --urls="http://0.0.0.0:5000"

# ── Frontend only (static file server) ───────────────────────
frontend:
	@echo "🌐 Serving frontend on http://localhost:5500"
	@cd frontend && python3 -m http.server 5500 \
	    2>/dev/null || python -m SimpleHTTPServer 5500

# ── Open in browser ──────────────────────────────────────────
open:
	@xdg-open http://localhost:5000 2>/dev/null \
	 || open http://localhost:5000 2>/dev/null \
	 || start http://localhost:5000 2>/dev/null

# ── Clean build artifacts ─────────────────────────────────────
clean:
	@echo "🧹 Cleaning build artifacts..."
	@$(RM) $(BUILD_DIR) 2>/dev/null || true
	@cd api_csharp && dotnet clean --nologo -v quiet 2>/dev/null || true
	@echo "   Clean done."

# ── Help ─────────────────────────────────────────────────────
help:
	@echo ""
	@echo "LuxeStay Hotel Chain System — Build Commands"
	@echo "============================================="
	@echo "  make all       Build everything (C++ + C#)"
	@echo "  make cpp       Build C++ shared library only"
	@echo "  make csharp    Build C# .NET API only"
	@echo "  make run       Run full system (port 5000)"
	@echo "  make frontend  Serve frontend only (port 5500)"
	@echo "  make open      Open browser"
	@echo "  make clean     Clean all build artifacts"
	@echo "  make init-data Copy CSV data files to build"
	@echo ""
	@echo "  Demo accounts: admin/admin123  mai.nv/pass456"
	@echo ""
