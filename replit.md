# AI Map Intelligent

## Overview

This is a modern React-based intelligent mapping application for Bangkok, Thailand. The application combines AI-powered location search with interactive mapping capabilities, featuring dual map providers (OpenStreetMap and Longdo Map) and RAG (Retrieval-Augmented Generation) technology for intelligent geographical queries and location analysis.

## Recent Changes (July 2025)

✓ **Azure OpenAI Integration**: Successfully migrated from OpenAI to Azure OpenAI service with automatic model detection
✓ **Multi-Model Support**: Implemented fallback system supporting gpt-4o, gpt-4o-mini, gpt-4, gpt-35-turbo, and gpt-3.5-turbo models
✓ **Enhanced AI Chat**: Upgraded conversation system with proper Azure OpenAI integration and Thai language support
✓ **Improved AI Search**: Enhanced property search with JSON response format and accurate Thai language responses
✓ **Robust Error Handling**: Added comprehensive error handling for Azure OpenAI API calls with model fallbacks
✓ **API Optimization**: Streamlined API calls with efficient model selection and proper response parsing
✓ **Thai Language Integration**: All UI elements and AI responses optimized for Thai language users
✓ **Property Filters Removal**: Simplified interface by removing complex property filtering system from sidebar
✓ **RAG Process Implementation**: Implemented Retrieval-Augmented Generation process with PostgreSQL search feeding Azure OpenAI
✓ **Map Provider Switch**: Added capability to switch between OpenStreetMap and Longdo Map providers
✓ **Coordinate Navigation**: Enhanced map navigation with precise coordinate-based search and location targeting
✓ **Enhanced Fallback System**: Improved fallback search system for reliable operation during AI API rate limits
✓ **Longdo Map Integration**: Successfully integrated Longdo Map with iframe approach using secure API key handling
✓ **Complete Database Update**: Imported 592 new POI records from CSV data covering Bangkok locations with detailed descriptions
✓ **Batch Import System**: Implemented efficient batch import system for large-scale database updates

## User Preferences

Preferred communication style: Simple, everyday language.
Language: Thai language support for UI elements and AI responses.
Project Focus: Intelligent map application with AI-powered location search and dual map provider support.
Architecture: RAG Process implemented for intelligent geographical queries.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **UI Library**: Radix UI components with shadcn/ui styling system
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **Build Tool**: Vite for development and production builds
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: React Query (@tanstack/react-query) for server state management

### Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Language**: TypeScript throughout the entire stack
- **API Pattern**: RESTful API with JSON responses
- **AI Integration**: Azure OpenAI API for intelligent property search and analysis with Thai language support
- **Development**: Hot reload with Vite middleware integration

### Data Storage Solutions
- **Database**: PostgreSQL with Drizzle ORM
- **Database Provider**: Neon Database (serverless PostgreSQL)
- **Session Storage**: PostgreSQL with connect-pg-simple
- **Development Storage**: In-memory storage fallback for development
- **Data Sources**: CSV import with 592 Bangkok POI records including restaurants, coffee shops, buildings, transportation, and landmarks

## Key Components

### Interactive Map System
- **Dual Map Providers**: Switchable between OpenStreetMap and Longdo Map providers
- **Map Library**: Leaflet.js for OpenStreetMap integration
- **Longdo Map Integration**: Thailand-focused mapping with iframe-based embedding
- **Custom Markers**: Property type-specific markers with highlighting
- **Geolocation**: Coordinate-based property positioning with precise navigation
- **Navigation**: Programmatic map navigation and zoom controls with coordinate targeting
- **Map Provider Switch**: User-friendly interface for switching between map providers

### AI-Powered Search with RAG Process
- **Azure OpenAI Integration**: Production-ready Azure OpenAI service with automatic model detection
- **Multi-Model Fallback**: Support for gpt-4o, gpt-4o-mini, gpt-4, gpt-35-turbo, and gpt-3.5-turbo models
- **RAG Implementation**: Retrieval-Augmented Generation process where PostgreSQL search results are fed to Azure OpenAI LLM
- **Database-First Search**: PostgreSQL text search and spatial filtering before AI processing
- **Intelligent Data Retrieval**: Context-aware filtering of relevant properties and POIs before AI analysis
- **Spatial Analysis**: Advanced coordinate-based analysis and property relationships within 2km radius
- **Factual Responses**: Emphasis on accurate, database-driven information with JSON response format
- **Thai Language Support**: Native Thai language processing for local market with proper response formatting
- **Fallback System**: Robust fallback search system for reliable operation during AI API rate limits

### Property Management
- **Location Types**: Support for various location types including offices, residential, restaurants, and land data
- **Simple Interface**: Clean, focused sidebar for location search and AI responses
- **Location Details**: Comprehensive location information with geographical data
- **Location Deep Insights**: Comprehensive location analysis with AI-powered recommendations

### User Interface Components
- **Responsive Design**: Mobile-first approach with adaptive layouts
- **Interactive Sidebar**: Collapsible property filters and search controls
- **Modal System**: Property detail modals with rich information display
- **Location Insights Interface**: Multi-tab interface showing property analysis, transportation, and comparative data

## Data Flow

1. **Location Data Loading**: JSON geographical data files are parsed and loaded into PostgreSQL
2. **User Interaction**: Users interact with map markers or use AI search
3. **RAG Processing**: Natural language queries trigger database search followed by Azure OpenAI processing
4. **Database Queries**: Filtered location data is retrieved using Drizzle ORM
5. **Real-time Updates**: React Query manages caching and real-time data updates
6. **Map Rendering**: Dual map providers (OpenStreetMap/Longdo) render location markers with dynamic highlighting

## External Dependencies

### Core Dependencies
- **@neondatabase/serverless**: Serverless PostgreSQL connection
- **drizzle-orm**: Type-safe database ORM
- **leaflet**: Interactive mapping library
- **openai**: Official Azure OpenAI API client
- **@tanstack/react-query**: Server state management
- **react-hook-form**: Form validation and management

### UI and Styling
- **@radix-ui/***: Accessible UI primitives
- **tailwindcss**: Utility-first CSS framework
- **chart.js**: Data visualization library
- **class-variance-authority**: Conditional styling utility

### Development Tools
- **vite**: Build tool and development server
- **typescript**: Type checking and compilation
- **tsx**: TypeScript execution for server development

## Deployment Strategy

### Development Environment
- **Local Development**: Vite dev server with hot reload
- **Database**: Neon Database with environment-based configuration
- **Environment Variables**: DATABASE_URL and OPENAI_API_KEY required
- **Development Mode**: Replit-optimized with custom error overlays

### Production Build
- **Frontend**: Vite production build to `dist/public`
- **Backend**: esbuild compilation of Express server to `dist/`
- **Asset Handling**: Static file serving with Express
- **Database Migrations**: Drizzle Kit for schema management

### Key Configuration Files
- **drizzle.config.ts**: Database configuration and migration settings
- **vite.config.ts**: Build configuration with path aliases
- **tsconfig.json**: TypeScript configuration for monorepo structure
- **tailwind.config.ts**: Styling configuration with custom theme

The application follows a modern full-stack architecture with emphasis on type safety, developer experience, and real-time user interactions. The AI integration acts as an intelligent map interface that provides database-driven location information using RAG technology, maintaining precise, factual responses for spatial geographical analysis with dual map provider support.