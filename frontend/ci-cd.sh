#!/bin/bash

# Stop the PM2 process with ID 10
#echo "Stopping PM2 process with ID 10..."
#pm2 stop 15

# Pull latest changes from main branch
echo "Pulling latest code from 'develop' branch..."
git pull origin develop

#Remove node_modules and package-lock.json
echo "Deleting node_modules and package-lock.json"
rm -rf node_modules/ package-lock.json

# Install/update dependencies
echo "Installing dependencies..."
npm install

# Build the project
echo "Building the project..."
npm run build

# Restart the PM2 process
echo "Restarting PM2 process with ID 15..."
pm2 restart 15

# Save the PM2 process list
echo "Saving PM2 process list..."
pm2 save

echo "✅ Deployment completed successfully."
