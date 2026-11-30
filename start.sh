#!/usr/bin/env bash

# Carrega o NVM para garantir que o Node 22 seja usado
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"

# Garante que ao apertar Ctrl+C, tanto o backend quanto o frontend sejam encerrados
trap 'kill 0' SIGINT

echo "🚀 Iniciando Backend (Spring Boot + Kotlin)..."
cd ~/projetos/kanban-rotina/backend
./gradlew bootRun &

echo "🎨 Iniciando Frontend (React + Vite)..."
cd ~/projetos/kanban-rotina/frontend
npm run dev &

# Aguarda alguns segundos e abre o navegador automaticamente
sleep 6
xdg-open http://localhost:5173 >/dev/null 2>&1 &

wait
