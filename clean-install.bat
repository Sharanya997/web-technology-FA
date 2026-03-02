@echo off
echo Cleaning up old installation...
rmdir /s /q node_modules 2>nul
del package-lock.json 2>nul

echo Creating fresh package.json...
copy nul package.json
echo {
echo   "name": "campus-lost-found",
echo   "version": "1.0.0",
echo   "description": "Campus Lost & Found Management System",
echo   "main": "server.js",
echo   "scripts": {
echo     "start": "node server.js",
echo     "dev": "nodemon server.js"
echo   },
echo   "dependencies": {
echo     "express": "^4.18.2",
echo     "better-sqlite3": "^9.4.3",
echo     "dotenv": "^16.3.1",
echo     "express-validator": "^7.0.1",
echo     "helmet": "^7.1.0",
echo     "cors": "^2.8.5",
echo     "compression": "^1.7.4",
echo     "xss": "^1.0.14"
echo   },
echo   "devDependencies": {
echo     "nodemon": "^3.0.1"
echo   },
echo   "engines": {
echo     "node": ">=18.0.0"
echo   }
echo } > package.json

echo Installing dependencies...
npm install --no-audit --no-fund

echo Creating database directory...
if not exist database mkdir database

echo Creating .env file...
echo PORT=3000 > .env
echo NODE_ENV=development >> .env
echo DB_PATH=./database/lostfound.db >> .env

echo.
echo Installation complete! Run 'npm start' to start the server.
pause