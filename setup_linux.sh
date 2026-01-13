#!/bin/bash
# Chess Solver Setup Script for Linux

echo ">>> Updating System..."
sudo apt update

echo ">>> Installing Python3 and Stockfish..."
sudo apt install -y python3 python3-pip stockfish

echo ">>> Installing Python Dependencies..."
pip3 install -r requirements.txt

echo ">>> Setup Complete!"
echo "To start the server, run: python3 server.py"
echo "Make sure Port 5000 is open in your firewall."
