#!/bin/bash
# DataVault — Quick Start Script
# Run this from the datavault/ root folder

echo ""
echo "╔════════════════════════════════════╗"
echo "║   DataVault — PRU Life UK          ║"
echo "╚════════════════════════════════════╝"
echo ""

# Check Node
if ! command -v node &> /dev/null; then
  echo "❌ Node.js not found. Install from https://nodejs.org"
  exit 1
fi
echo "✅ Node.js $(node --version)"

# Check PostgreSQL
if ! command -v psql &> /dev/null; then
  echo "⚠️  psql not in PATH — make sure PostgreSQL is running"
else
  echo "✅ PostgreSQL found"
fi

echo ""
echo "📦 Installing backend dependencies..."
cd backend && npm install --silent
echo "✅ Backend packages installed"

echo ""
echo "🗄️  Running database migration..."
npm run db:migrate

echo ""
echo "🌱 Seeding default user..."
npm run db:seed

echo ""
echo "📦 Installing frontend dependencies..."
cd ../frontend && npm install --silent
echo "✅ Frontend packages installed"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ Setup complete!"
echo ""
echo "Now open TWO terminals and run:"
echo ""
echo "  Terminal 1 (backend):"
echo "    cd backend && npm run dev"
echo ""
echo "  Terminal 2 (frontend):"
echo "    cd frontend && npm run dev"
echo ""
echo "  Then open: http://localhost:5173"
echo "  Login: staff@prulifeuk.com / staff123"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
