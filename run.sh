#!/bin/bash

# Navigate to the app directory (uncomment and edit if necessary)
# cd /path/to/your/app

# Handle cleanup if the systemd service is stopped (SIGINT/SIGTERM)
cleanup() {
    echo "[$(date)] Stop signal received. Cleaning up..."
    if [ -n "$APP_PID" ]; then
        kill -15 "$APP_PID" 2>/dev/null
        sleep 2
        kill -9 "$APP_PID" 2>/dev/null
    fi
    exit 0
}

# Trap termination signals to run the cleanup function
trap cleanup SIGINT SIGTERM

echo "[$(date)] Starting PenguinAI monitoring loop..."

while true; do
    echo "[$(date)] Starting PenguinAI bot..."
    
    # Start the Node.js application in the background
    pnpm dev &
    APP_PID=$!
    
    echo "[$(date)] Bot started with PID $APP_PID. Next restart in 1 hour..."
    
    # Sleep for 1 hour (3600 seconds) in the background so the script 
    # remains responsive to systemd termination signals
    sleep 3600 &
    SLEEP_PID=$!
    
    # Wait for either the sleep to finish or a signal to interrupt
    wait $SLEEP_PID 2>/dev/null
    
    # Clean up the current Node process before restarting
    echo "[$(date)] Restart interval reached. Stopping PenguinAI (PID $APP_PID)..."
    kill -15 "$APP_PID" 2>/dev/null
    sleep 5
    kill -9 "$APP_PID" 2>/dev/null || true
    
    echo "[$(date)] Bot stopped. Restarting in 5 seconds..."
    sleep 5
done
