@echo off
echo Migration ishga tushirilmoqda...
docker exec -i edubot_db psql -U edubot -d edubot < %~dp0..\app\db\migrations\001_initial.sql
echo Migration tugadi.
pause
