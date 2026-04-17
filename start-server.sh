#!/bin/bash
cd /home/z/my-project
while true; do
  echo "Starting Next.js dev server..."
  npx next dev -p 3000 2>&1
  echo "Server exited, restarting in 2s..."
  sleep 2
done
