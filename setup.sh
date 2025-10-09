#!/bin/bash

# Application Setup Script for Ubuntu 24.04 LTS
# Exit on any error
set -e

echo "========================================="
echo "Starting Application Setup"
echo "========================================="

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
    echo "Please run as root or with sudo"
    exit 1
fi

# STEP 1: Update Package Lists
echo ""
echo "Step 1: Updating package lists..."
apt-get update -y

# STEP 2: Upgrade System Packages
echo ""
echo "Step 2: Upgrading system packages..."
apt-get upgrade -y

# STEP 3: Install PostgreSQL
echo ""
echo "Step 3: Installing PostgreSQL..."
apt-get install -y postgresql postgresql-contrib

# Start and enable PostgreSQL
systemctl start postgresql
systemctl enable postgresql

echo "PostgreSQL installed and running!"

# STEP 4: Create Application Database
echo ""
echo "Step 4: Creating application database..."

sudo -u postgres psql <<EOF
CREATE DATABASE csye6225_db;
CREATE USER csye6225_user WITH PASSWORD 'securePassword123!';
GRANT ALL PRIVILEGES ON DATABASE csye6225_db TO csye6225_user;
\c csye6225_db
GRANT ALL ON SCHEMA public TO csye6225_user;
\q
EOF

echo "Database created successfully!"

# STEP 5: Create Application Group
echo ""
echo "Step 5: Creating application group..."
groupadd -f csye6225
echo "Group 'csye6225' created!"

# STEP 6: Create Application User
echo ""
echo "Step 6: Creating application user..."
useradd -r -g csye6225 -s /usr/sbin/nologin -m csye6225 2>/dev/null || true
echo "User 'csye6225' created!"

# STEP 7: Deploy Application Files
echo ""
echo "Step 7: Setting up application directory..."
mkdir -p /opt/csye6225

# Copy application files
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
rsync -av --exclude='.git' --exclude='setup.sh' --exclude='node_modules' "$SCRIPT_DIR/" /opt/csye6225/

echo "Application files deployed!"

# STEP 8: Set File Permissions
echo ""
echo "Step 8: Setting file permissions..."
chown -R csye6225:csye6225 /opt/csye6225
find /opt/csye6225 -type d -exec chmod 755 {} \;
find /opt/csye6225 -type f -exec chmod 644 {} \;
find /opt/csye6225 -type f -name "*.sh" -exec chmod 755 {} \;

echo "Permissions set successfully!"

# STEP 9: Install Node.js and dependencies
echo ""
echo "Step 9: Installing Node.js..."
apt-get install -y nodejs npm
cd /opt/csye6225
sudo -u csye6225 npm install

echo "Dependencies installed!"

# Setup Complete
echo ""
echo "========================================="
echo "✓ Application setup completed!"
echo "========================================="
echo ""
echo "Database: csye6225_db"
echo "User: csye6225_user"
echo "Password: securePassword123!"
echo "Application: /opt/csye6225/"
echo ""