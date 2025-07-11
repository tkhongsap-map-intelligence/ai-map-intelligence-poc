# AI Map Intelligence - Bangkok

## Overview

AI Map Intelligence is a modern React-based intelligent mapping application for Bangkok, Thailand. The application combines AI-powered location search with interactive mapping capabilities, featuring dual map providers (OpenStreetMap and Longdo Map) and RAG (Retrieval-Augmented Generation) technology for intelligent geographical queries and location analysis.

## Features

- **AI-Powered Search**: Azure OpenAI integration with multi-model support (GPT-4o, GPT-4, GPT-3.5)
- **Dual Map Providers**: Switch between OpenStreetMap and Longdo Map
- **RAG Technology**: Retrieval-Augmented Generation for intelligent location analysis
- **Interactive Mapping**: Leaflet.js-powered mapping with custom markers
- **Thai Language Support**: Optimized for Thai language users
- **Property Management**: Comprehensive location data with 592 Bangkok POI records
- **Real-time Updates**: Live data synchronization with React Query

## Tech Stack

### Frontend
- React 18 with TypeScript
- Radix UI components with shadcn/ui
- Tailwind CSS for styling
- Vite for build tool
- Wouter for routing
- React Query for state management

### Backend
- Node.js with Express.js
- TypeScript throughout
- PostgreSQL with Drizzle ORM
- Azure OpenAI API integration
- RESTful API design

### Database
- PostgreSQL (Neon Database)
- Drizzle ORM for type-safe queries
- 592 Bangkok POI records
- Land deed data integration

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL database
- Azure OpenAI API key
- Longdo Map API key (optional)

### Environment Variables

Create a `.env` file with the following variables:

```env
# Database
DATABASE_URL=your_postgresql_connection_string

# Azure OpenAI
AZURE_OPENAI_API_KEY=your_azure_openai_api_key
AZURE_OPENAI_ENDPOINT=your_azure_openai_endpoint

# Map Services
LONGDO_API_KEY=your_longdo_api_key

# Weather APIs (optional)
AQICN_KEY=your_aqicn_key
TMD_API_KEY=your_tmd_api_key
IQAIR_KEY=your_iqair_key
```

### Installation

1. Clone the repository:
```bash
git clone https://github.com/tkhongsap-map-intelligence/ai-map-intelligence-poc.git
cd ai-map-intelligence-poc
```

2. Install dependencies:
```bash
npm install
```

3. Set up the database:
```bash
npm run db:push
```

4. Start the development server:
```bash
npm run dev
```

The application will be available at `http://localhost:5000`

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run db:push` - Push database schema changes
- `npm run check` - TypeScript type checking

## Project Structure

```
├── client/                 # React frontend
│   └── src/
│       ├── components/     # UI components
│       ├── pages/          # Page components
│       └── lib/            # Utilities
├── server/                 # Express backend
│   ├── routes.ts          # API routes
│   ├── storage.ts         # Database operations
│   └── chatService.ts     # AI chat service
├── shared/                 # Shared types and schemas
│   └── schema.ts          # Database schema
├── backend/               # Python backend services
├── database/              # Database files
└── scripts/               # Utility scripts
```

## Key Features

### AI-Powered Search
- Natural language queries in Thai and English
- Context-aware location recommendations
- Spatial analysis within 2km radius
- Multi-model fallback system

### Interactive Mapping
- Dual map provider support
- Custom property markers
- Real-time coordinate navigation
- Zoom and pan controls

### Property Management
- 592 Bangkok POI records
- Land deed data integration
- Comprehensive location details
- Advanced filtering capabilities

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support and questions, please create an issue in the GitHub repository.