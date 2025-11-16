#!/bin/bash

# Setup script for Python Intelligence Service

echo "🚀 Setting up Intelligent File Processing Service..."
echo ""

# Check Python version
echo "Checking Python version..."
python3 --version

# Create virtual environment
echo ""
echo "📦 Creating virtual environment..."
python3 -m venv venv

# Activate virtual environment
echo "Activating virtual environment..."
source venv/bin/activate

# Upgrade pip
echo ""
echo "⬆️  Upgrading pip..."
pip install --upgrade pip

# Install dependencies
echo ""
echo "📥 Installing Python dependencies..."
pip install -r requirements.txt

# Download spaCy model
echo ""
echo "📚 Downloading spaCy English model..."
python -m spacy download en_core_web_sm

# Install Tesseract OCR (for macOS)
echo ""
echo "🔍 Checking for Tesseract OCR..."
if ! command -v tesseract &> /dev/null; then
    echo "Tesseract not found. Installing via Homebrew..."
    if command -v brew &> /dev/null; then
        brew install tesseract
    else
        echo "⚠️  Homebrew not found. Please install Tesseract manually:"
        echo "   brew install tesseract"
    fi
else
    echo "✅ Tesseract is already installed"
fi

echo ""
echo "✅ Setup complete!"
echo ""
echo "To start the service:"
echo "  1. Activate virtual environment: source venv/bin/activate"
echo "  2. Run the service: python main.py"
echo "  3. Or use uvicorn: uvicorn main:app --reload --port 8000"
echo ""
echo "Service will be available at: http://localhost:8000"
echo "API documentation at: http://localhost:8000/docs"
