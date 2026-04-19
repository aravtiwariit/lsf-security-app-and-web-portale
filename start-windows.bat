@echo off
echo ====================================
echo  LVSF Security Management System
echo ====================================
echo.

echo [1/2] Starting Backend...
cd backend
start cmd /k "npm install && npm run dev"
cd ..

timeout /t 3 /nobreak > nul

echo [2/2] Starting Frontend...
cd frontend
start cmd /k "npm install && npm start"
cd ..

echo.
echo ====================================
echo  Both servers starting...
echo  Backend:  http://localhost:5001
echo  Frontend: http://localhost:3000
echo.
echo  First time? Run this in browser:
echo  POST http://localhost:5001/api/auth/seed-admin
echo ====================================
pause
