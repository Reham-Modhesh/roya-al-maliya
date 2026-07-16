#!/bin/bash
# post-merge.sh — runs automatically after every task merge.
# Must be idempotent and non-interactive (stdin is /dev/null).
set -e

echo "==> [1/3] Installing Python dependencies..."
pip install -r requirements.txt --quiet --disable-pip-version-check

echo "==> [2/3] Installing frontend dependencies..."
cd frontend && npm install --silent
cd ..

echo "==> [3/3] Upgrading ML model files to current scikit-learn version..."
python scripts/upgrade_models.py

echo ""
echo "Post-merge setup complete."
