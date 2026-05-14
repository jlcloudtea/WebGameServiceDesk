#!/bin/bash
cd /home/z/my-project
export NODE_OPTIONS='--max-old-space-size=2048'
# Write PID file so we can track the process
echo $$ > /tmp/nextjs.pid
exec npx next dev -p 3000 --webpack
