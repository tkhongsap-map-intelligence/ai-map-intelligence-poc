# AI Map Intelligent - Python Backend

Python FastAPI backend replacement for the Node.js server with enhanced Azure OpenAI integration.

## Features

- **FastAPI**: Modern, fast web framework for building APIs
- **Azure OpenAI Integration**: Native async support for GPT-4.1-mini
- **Real Estate Data**: Bangkok property management and search
- **AI Chat**: Conversational AI assistant
- **Property Search**: AI-powered property discovery
- **Analytics**: Real-time property market analytics

## Installation

1. Install Python 3.9+ and pip

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Set environment variables:
```bash
export AZURE_OPENAI_API_KEY="your-api-key"
export AZURE_OPENAI_ENDPOINT="your-endpoint"
```

4. Run the server:
```bash
python main.py
```

The server will run on `http://localhost:8000`

## API Endpoints

### Properties
- `GET /api/properties` - Get all properties
- `GET /api/properties/{id}` - Get property by ID
- `POST /api/properties/filter` - Filter properties

### AI Services
- `POST /api/search` - AI-powered property search
- `POST /api/chat` - Chat with AI assistant

### Analytics
- `GET /api/analytics` - Get property market analytics

## API Documentation

Visit `http://localhost:8000/docs` for interactive API documentation.

## Configuration

The backend uses environment variables:
- `AZURE_OPENAI_API_KEY`: Your Azure OpenAI API key
- `AZURE_OPENAI_ENDPOINT`: Your Azure OpenAI endpoint URL

## Development

The backend is designed to be a drop-in replacement for the Node.js server. It maintains the same API interface while providing:

- Better async performance with Python asyncio
- Native Azure OpenAI integration
- Enhanced error handling
- Built-in API documentation
- Type safety with Pydantic models

## Migration from Node.js

To switch from Node.js to Python backend:

1. Start the Python backend on port 8000
2. Update frontend API calls to use the new port
3. Both backends can run simultaneously for testing

The Python backend provides the same API endpoints and responses as the Node.js version.