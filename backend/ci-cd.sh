#!/bin/bash

# Install/update dependencies
echo "Installing dependencies..."
npm install

#Run Migration
npm i -D sequelize-cli
npx sequelize db:migrate

#Run DB-seed
npx sequelize db:seed:all

# Build the project
echo "Building the project..."
npm run build

# Restart the PM2 process
echo "Restarting PM2 process with ID 21..."
pm2 start 21

# Save the PM2 process list
echo "Saving PM2 process list..."
pm2 save

echo "✅ Deployment completed successfully."
