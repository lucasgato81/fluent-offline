@echo off
title FluentOffline - Servidor Local
echo Iniciando FluentOffline em http://localhost:8080 ...
echo Feche esta janela quando terminar de estudar.
start "" "http://localhost:8080"
python -m http.server 8080
