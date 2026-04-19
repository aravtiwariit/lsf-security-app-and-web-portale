#!/bin/bash
echo "===================================="
echo " LVSF Security Management System"
echo "===================================="
echo ""

# Start backend
echo "[1/2] Starting Backend..."
cd backend
npm install
npm run dev &
BACKEND_PID=$!
cd ..

sleep 3

# Start frontend
echo "[2/2] Starting Frontend..."
cd frontend
npm install
npm start &
FRONTEND_PID=$!
cd ..

echo ""
echo "===================================="
echo " Both servers starting..."
echo " Backend:  http://localhost:5001"
echo " Frontend: http://localhost:3000"
echo ""
echo " First time? Run this in browser:"
echo " POST http://localhost:5001/api/auth/seed-admin"
echo "===================================="
echo ""
echo " Press Ctrl+C to stop all servers"

# Wait for Ctrl+C
trap "kill $BACKEND_PID $FRONTEND_PID; exit" INT
wait
